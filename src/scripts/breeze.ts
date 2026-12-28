import { persistThemePreference } from '../utils/themePreference';

const root = document.documentElement;
function syncScene() {
  root.dataset.view = root.classList.contains('dark') ? 'night' : root.dataset.day || 'field';
  document.dispatchEvent(new Event('breeze:change'));
}

window.addEventListener('portal:appearance-change', syncScene);
document.addEventListener('breeze:scene', event => {
  const next = (event as CustomEvent).detail;
  if (!['solar', 'coast', 'field', 'night'].includes(next)) return;
  if (next !== 'night') {
    root.dataset.day = next;
    try { localStorage.setItem('suntburst:landscape', next); } catch {}
  }
  root.classList.toggle('dark', next === 'night');
  persistThemePreference(next === 'night' ? 'dark' : 'light');
  syncScene();
});
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  try {
    const theme = localStorage.getItem('theme');
    if (theme) root.classList.toggle('dark', theme === 'dark');
    const day = localStorage.getItem('suntburst:landscape');
    if (day && ['solar', 'coast', 'field'].includes(day)) root.dataset.day = day;
  } catch {}
  syncScene();
});
