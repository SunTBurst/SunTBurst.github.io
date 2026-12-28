function installReader(panel: HTMLElement) {
  const story = panel.querySelector<HTMLElement>('.reader-story')!;
  const bar = panel.querySelector<HTMLElement>('.reader-bar')!;
  const close = panel.querySelector<HTMLAnchorElement>('.reader-close')!;
  const smaller = panel.querySelector<HTMLButtonElement>('[data-reader-smaller]')!;
  const larger = panel.querySelector<HTMLButtonElement>('[data-reader-larger]')!;
  const percent = panel.querySelector<HTMLElement>('.reader-percent')!;
  const progress = panel.querySelector<HTMLElement>('#reading-progress')!;
  const picker = panel.querySelector<HTMLDetailsElement>('[data-mobile-toc]');
  const links = Array.from(panel.querySelectorAll<HTMLAnchorElement>('[data-desktop-toc] a'));
  const menu = Array.from(panel.querySelectorAll<HTMLAnchorElement>('[data-mobile-toc] a'));
  const headings = links.map(a => document.getElementById(a.getAttribute('href')!.slice(1)));
  const key = 'breeze:read:' + panel.dataset.breezeReader;
  const zoomKey = 'breeze:reader-size';

  // Same-origin entries can return to their previous scroll position. A direct
  // or external visit always has the ordinary /posts/ link as a fallback.
  if (document.referrer && history.length > 1) {
    const previous = new URL(document.referrer);
    if (previous.origin === location.origin && previous.pathname !== location.pathname) {
      close.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.back();
      });
    }
  }
  function hideMenu() {
    if (!picker?.open) return;
    picker.open = false;
    picker.querySelector('summary')?.focus({ preventScroll: true });
  }
  document.addEventListener('click', event => {
    if (picker && !picker.contains(event.target as Node)) picker.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker?.open) hideMenu();
  });

  let pending = 0;
  let zoom = 0;
  try {
    const resume = Number(sessionStorage.getItem(key));
    if (!location.hash && !window.scrollY && resume > 0 && resume < 1) pending = resume;
    const size = Number(sessionStorage.getItem(zoomKey));
    if (Number.isInteger(size) && size >= -2 && size <= 4) zoom = size;
  } catch { /* Reading works with site storage disabled. */ }

  let active = -1;
  let saved: string | undefined;
  function activate(index: number) {
    if (index === active) return;
    for (const items of [links, menu]) {
      items[active]?.removeAttribute('aria-current');
      items[index]?.setAttribute('aria-current', 'location');
      const current = items[index];
      const box = current?.parentElement;
      if (box && box.clientHeight) {
        const top = current.getBoundingClientRect().top - box.getBoundingClientRect().top;
        if (top < 0 || top + current.offsetHeight > box.clientHeight) {
          box.scrollTop += top - box.clientHeight / 3;
        }
      }
    }
    active = index;
  }
  function update() {
    const range = Math.max(0, story.getBoundingClientRect().bottom + scrollY - innerHeight);
    if (pending && range) {
      const top = pending * range;
      pending = 0;
      window.scrollTo({ top, behavior: 'instant' });
    }
    const amount = range ? Math.min(1, Math.max(0, scrollY / range)) : 1;
    const value = Math.round(amount * 100);
    const line = bar.getBoundingClientRect().bottom + 80;
    let current = 0;
    while (headings[current + 1] && headings[current + 1]!.getBoundingClientRect().top <= line) current++;
    if (amount === 1 && range > 0) current = headings.length - 1;
    activate(current);
    progress.style.setProperty('--read', String(amount));
    progress.setAttribute('aria-valuenow', String(value));
    percent.textContent = value + '%';
    if (pending) return;
    const marker = amount > .015 && amount < .985 ? amount.toFixed(3) : '';
    if (marker === saved) return;
    saved = marker;
    try {
      if (marker) sessionStorage.setItem(key, marker);
      else sessionStorage.removeItem(key);
    } catch { /* Session storage is optional. */ }
  }

  function resize(delta: number) {
    zoom = Math.min(4, Math.max(-2, zoom + delta));
    panel.style.setProperty('--reader-zoom', zoom + 'px');
    smaller.disabled = zoom === -2;
    larger.disabled = zoom === 4;
    if (delta) {
      try { sessionStorage.setItem(zoomKey, String(zoom)); } catch {}
    }
  }
  smaller.onclick = () => resize(-1);
  larger.onclick = () => resize(1);
  resize(0);

  for (const list of [links, menu]) {
    list.forEach((link, i) => link.addEventListener('click', event => {
      const target = headings[i];
      if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      hideMenu();
      pending = 0;
      history.replaceState(history.state, '', link.hash);
      if (i === 0) window.scrollTo({ top: 0 });
      else target.scrollIntoView({ block: 'start' });
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }));
  }
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  }
  const layout = new ResizeObserver(schedule);
  layout.observe(story);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('pagehide', () => { if (queued) update(); });
  schedule();
}

const reader = document.querySelector<HTMLElement>('[data-breeze-reader]');
if (reader) installReader(reader);
