// The server renders the first landscape and all links. Load alternate skies only
// after a visitor selects one, or restores a choice from a previous visit.
export function startLandscape(hero) {
  const root = document.documentElement;
  const select = selector => hero.querySelector(selector);
  const panorama = select('.panorama');
  const controls = select('.breeze-controls');
  const choices = select('#scenechoose');
  const toggle = select('#scenelabel');
  const play = select('#still');
  const options = [...choices.querySelectorAll('[data-scene]')];
  const scenes = options.map(option => option.dataset.scene);
  const pictures = new Map([['field',select('[data-plate="field"]')]]);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = select('canvas');
  let selected = 'field';
  let paused = reduced.matches;
  let visible = true;
  let animation = 0;
  let previous = 0;
  let time = 0;
  let pen;

  function fitLandscape() {
    const w = panorama.clientWidth;
    const h = panorama.clientHeight;
    if (!w || !h) return;
    if (window.innerWidth <= 685) {
      const top = select('.breeze-actions').getBoundingClientRect().bottom - panorama.getBoundingClientRect().top + 14;
      const reach = Math.min(.97, Math.max(.58, (559 - top * 770 / h) / (471 * .992)));
      hero.style.setProperty('--reach', reach.toFixed(3));
    } else {
      hero.style.removeProperty('--reach');
    }

    // The desert has moving turbines but does not need a canvas backing store.
    canvas.hidden = hero.dataset.shown === 'field';
    if (canvas.hidden) return;
    pen ??= canvas.getContext('2d');
    if (!pen) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2400 / w);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    pen.setTransform(canvas.width / 2041, 0, 0, canvas.height / 770, 0, 0);
    paint();
  }

  // Stable positions keep the highlights continuous through resizes and pauses.
  let seed = 288;
  const random = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
  const glitter = Array.from({ length:210 }, () => [random(), random(), random() * Math.PI * 2, random() * 3 + .75]);
  const gullShape = new Path2D('M-21-5Q-10-7 0 2Q8-7 21-8Q9-5 2 4L3 6L-1 5Q-8-3-21-5');

  function gull(x, y, size, bank) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(bank);
    pen.scale(size, size);
    pen.fillStyle = '#4688b8';
    pen.globalAlpha = .32;
    pen.fill(gullShape);
    pen.translate(0, -1.7);
    pen.fillStyle = '#fffef8';
    pen.globalAlpha = .96;
    pen.fill(gullShape);
    pen.restore();
  }

  function paint() {
    const view = hero.dataset.shown;
    if (!pen || view === 'field') return;
    const solar = view === 'solar';
    const night = view === 'night';
    pen.clearRect(0, 0, 2041, 770);
    pen.fillStyle = solar ? '#ffe9ad' : '#fff';
    glitter.forEach(([u, v, start, size], i) => {
      if (solar && i > 58) return;
      const star = night && i > 102;
      const x = star ? u * 2010 : solar ? 1480 + (u - .5) * (160 + v * 330)
        : night ? 799 + (u - .5) * 320 : 35 + u * (965 - 210 * v);
      const y = star ? 53 + v * 229 : solar ? 547 + v * 207 : 501 + v * 126;
      const a = Math.pow(Math.max(0, Math.cos(time * (.87 + start * .19) + start)), 6);
      if (a < .02) return;
      const r = (size * a + .3) * (star ? .4 : 1);
      pen.globalAlpha = a * (view === 'coast' ? .89 : .72);
      pen.beginPath();
      pen.ellipse(x, y, r * (star ? .8 : 2.4), r * (star ? .8 : .34), -.04, 0, 2 * Math.PI);
      pen.fill();
      if (i % 8 === 0 && !star) {
        pen.beginPath();
        pen.ellipse(x, y, .34 * r, 1.55 * r, 0, 0, 2 * Math.PI);
        pen.fill();
      }
    });
    if (view === 'coast' && (window.innerWidth > 999 || window.innerWidth <= 685)) {
      const glide = time * .18;
      pen.save();
      if (window.innerWidth <= 685) pen.translate(180, 42);
      gull(929 + 71 * Math.sin(glide), 220 + 20 * Math.cos(glide), .88, .20 * Math.sin(glide + .5));
      gull(872 + 57 * Math.sin(glide - .28), 181 + 16 * Math.cos(glide + .7), .56, -.23 * Math.cos(glide));
      gull(984 + 62 * Math.sin(glide + .35), 182 + 11 * Math.cos(glide), .43, .18 * Math.cos(glide + 2));
      pen.restore();
    }
    pen.globalAlpha = 1;
  }

  function animate(now) {
    if (!previous) previous = now;
    if (now - previous > 32) {
      time += Math.min(90, now - previous) / 1000;
      previous = now;
      paint();
    }
    animation = requestAnimationFrame(animate);
  }

  function centerView() {
    panorama.style.removeProperty('--px');
    panorama.style.removeProperty('--py');
  }

  function motion() {
    const idle = paused || !visible || document.hidden || !!document.querySelector('dialog[open]');
    hero.toggleAttribute('data-idle', idle);
    play.title = paused ? '播放动效' : '暂停动效';
    play.setAttribute('aria-label', play.title);
    play.toggleAttribute('data-paused', paused);
    if (idle) centerView();
    if (idle || !pen || canvas.hidden) {
      cancelAnimationFrame(animation);
      animation = 0;
    } else if (!animation) {
      previous = 0;
      animation = requestAnimationFrame(animate);
    }
  }

  function showPicker(open) {
    choices.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) options[scenes.indexOf(selected)].focus({ preventScroll:true });
  }

  async function syncScene() {
    const scene = scenes.includes(root.dataset.view) ? root.dataset.view : 'field';
    selected = scene;
    options.forEach(option => option.setAttribute('aria-pressed', String(option.dataset.scene === scene)));
    toggle.querySelectorAll('[data-label]').forEach(label => { label.hidden = label.dataset.label !== scene; });
    showPicker(false);

    if (!pictures.has(scene)) {
      const image = new Image();
      image.className = 'plate';
      image.dataset.plate = scene;
      image.alt = '';
      image.src = `/images/breeze/${scene}.webp`;
      pictures.set(scene, image);
      panorama.insertBefore(image, select('.park'));
    }

    // Leave the previous scene in place while the next painting decodes.
    // A slow response must not overwrite a newer selection.
    if (scene !== 'field') {
      const next = pictures.get(scene);
      try {
        await next.decode();
      } catch {
        if (!next.naturalWidth) {
          pictures.delete(scene);
          next.remove();
          if (selected === scene) requestScene(scenes.indexOf('field'));
          return;
        }
      }
    }
    if (selected !== scene) return;
    hero.dataset.shown = scene;
    fitLandscape();
    motion();
  }

  function requestScene(index) {
    const detail = scenes[(index + scenes.length) % scenes.length];
    document.dispatchEvent(new CustomEvent('breeze:scene', { detail }));
  }

  select('#prev').onclick = () => requestScene(scenes.indexOf(selected) - 1);
  select('#next').onclick = () => requestScene(scenes.indexOf(selected) + 1);
  play.onclick = () => { paused = !paused; motion(); };
  toggle.onclick = () => showPicker(choices.hidden);
  options.forEach((option, index) => {
    option.onclick = () => {
      requestScene(index);
      toggle.focus({ preventScroll:true });
    };
  });
  function dismiss(event) {
    if (!choices.hidden && !controls.contains(event.target)) showPicker(false);
  }
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  controls.addEventListener('keydown', event => {
    if (!choices.hidden && event.key === 'Escape') {
      showPicker(false);
      toggle.focus({ preventScroll:true });
    }
  });
  select('#surprise').onclick = event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    const links = [...document.querySelectorAll('.breeze-feed a[data-post-link]')].filter(
      a => a.origin === location.origin && a.pathname.startsWith('/posts/'),
    );
    if (!links.length) return;
    event.preventDefault();
    location.assign(links[Math.floor(Math.random() * links.length)].href);
  };
  hero.onpointermove = event => {
    if (hero.hasAttribute('data-idle') || event.pointerType !== 'mouse' || window.innerWidth <= 685) return;
    const r = hero.getBoundingClientRect();
    panorama.style.setProperty('--px', (.5 - (event.clientX - r.left) / r.width) * .72 + '%');
    panorama.style.setProperty('--py', (.5 - (event.clientY - r.top) / r.height) * 1.1 + '%');
  };
  hero.onpointerleave = centerView;
  reduced.addEventListener('change', event => { paused = event.matches; motion(); });
  document.addEventListener('visibilitychange', motion);
  document.addEventListener('breeze:change', syncScene);
  const resize = new ResizeObserver(fitLandscape);
  [hero, panorama, select('.breeze-signature')].forEach(element => resize.observe(element));
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; motion(); }).observe(hero);
  const modal = new MutationObserver(motion);
  document.querySelectorAll('dialog').forEach(dialog => modal.observe(dialog, { attributes:true, attributeFilter:['open'] }));
  controls.hidden = false;
  syncScene();
}
