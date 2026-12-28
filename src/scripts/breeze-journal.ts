const feed = document.querySelector<HTMLElement>('.breeze-feed')!;
const filters = feed.querySelector<HTMLElement>('.journal-categories')!;
const topics = document.querySelector<HTMLElement>('.journal-topics');
const reset = feed.querySelector<HTMLButtonElement>('[data-clear-topic]')!;
const label = feed.querySelector<HTMLElement>('#recent-posts-title span')!;
const cards = Array.from(feed.querySelectorAll<HTMLElement>('.journal-entry'));
const categories = Array.from(filters.querySelectorAll<HTMLButtonElement>('button'));
const topicButtons = document.querySelectorAll<HTMLButtonElement>('[data-journal-topic]');
filters.hidden = categories.length < 2;
if (topics) topics.hidden = false;
function filter(category:string, topic = '') {
  const grouped = Boolean(topic);
  label.textContent = topic || '最近文章';
  reset.hidden = !grouped;
  filters.hidden = grouped || categories.length < 2;
  feed.classList.toggle('filtered', Boolean(category || grouped));
  for (const button of categories) button.setAttribute('aria-pressed',String(!grouped && button.dataset.filter === category));
  for (const button of topicButtons) button.setAttribute('aria-pressed',String(button.dataset.journalTopic === topic));
  for (const card of cards) {
    const show = topic ? JSON.parse(card.dataset.groups || '[]').includes(topic) :
      card.dataset.kind === 'post' && (!category || card.dataset.group === category);
    card.hidden = !show;
  }
  feed.scrollIntoView({block:'start'});
}
for (const button of categories) button.addEventListener('click',()=>filter(button.dataset.filter!));
topicButtons.forEach(button=>button.addEventListener('click',()=>filter('', button.dataset.journalTopic)));
reset.addEventListener('click',()=>filter(''));
function resume() {
  for (const card of cards) {
    const link = card.querySelector<HTMLAnchorElement>('a[data-post-link]');
    if (!link) continue;
    const hint = card.querySelector<HTMLElement>('.journal-resume')!;
    try {
      const fraction = Number(sessionStorage.getItem('breeze:read:' + link.getAttribute('href')));
      hint.hidden = !(fraction > 0 && fraction < 1);
      hint.textContent = hint.hidden ? '' : '续读 ' + Math.round(fraction*100) + '%';
    } catch { hint.hidden = true; }
  }
}
resume();
window.addEventListener('pageshow',resume);
