// Shared pieces: building elements, covers, icons, fitting giant type, line reveals, toasts.
import { art } from '../data/catalog.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse = () => matchMedia('(pointer: coarse)').matches;
export const phone = () => matchMedia('(max-width: 760px)').matches;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs)
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [p, x] of Object.entries(v)) {
          if (x == null) continue;
          if (p.startsWith('--')) el.style.setProperty(p, x);
          else el.style[p] = x;
        }
      } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return el;
}

// ------------------------------------------------------------------ icons
const P = {
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M7 4.5h3.6v15H7zM13.4 4.5H17v15h-3.6z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>',
  next: '<path d="M5 5v14l10-7zM17 5h2.4v14H17z" fill="currentColor" stroke="none"/>',
  prev: '<path d="M19 5v14L9 12zM4.6 5H7v14H4.6z" fill="currentColor" stroke="none"/>',
  bag: '<path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
  heartf: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z" fill="currentColor"/>',
  menu: '<path d="M4 8h16M4 16h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowl: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  up: '<path d="M7 17 17 7M8 7h9v9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
  shop: '<path d="M5 4h3v16H5zM10 4h3v16h-3zM15.4 5.2l2.9-.8 3.6 14.6-2.9.8z"/>',
  disc: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.4"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  spark: '<path d="M13 3 6 13h5l-1 8 7-10h-5z" fill="currentColor" stroke="none"/>',
  dots: '<circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  spines: '<path d="M5 4v16M9 4v16M13 6v14M17 4v16M21 5v15"/>',
  list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  shuffle: '<path d="M4 7h3.5c4 0 5 10 9 10H20M17 14l3 3-3 3M4 17h3.5c1.4 0 2.4-1.2 3.3-2.7M14 9.6C14.8 8.3 15.6 7 17 7h3M17 4l3 3-3 3"/>',
  ticket: '<path d="M4 7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
};
export function icon(name, cls = '') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('fill', 'none');
  s.setAttribute('stroke', 'currentColor');
  s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round');
  s.setAttribute('stroke-linejoin', 'round');
  s.setAttribute('aria-hidden', 'true');
  if (cls) s.setAttribute('class', cls);
  s.innerHTML = P[name] || '';
  return s;
}

// ------------------------------------------------------------------ the cover, as the shop shows it
// Every cover loads with CORS so the same cached image can be painted onto a record label.
export function cover(album, { size = 600, cls = '', vt = false, eager = false, sizes = null, widths = [300, 600, 1000], wrap = false, alt = null, prio = null } = {}) {
  const el = h('div', { class: `cv ${wrap ? 'cv--wrap' : ''} ${cls}`, style: { '--pc': album.palette.avg } });
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  if (prio) img.fetchPriority = prio;
  if (!eager) img.loading = 'lazy';
  img.alt = alt ?? `${album.title} by ${album.artist}`;
  img.draggable = false;
  if (sizes) {
    img.sizes = sizes;
    img.srcset = widths.map((s) => `${art(album, s)} ${s}w`).join(', ');
  }
  img.src = art(album, size);
  const done = () => el.classList.add('is-in');
  img.onload = done;
  img.onerror = () => {
    el.classList.add('is-in', 'cv--broken');
    el.append(h('span', { class: 'cv__fb' }, h('b', {}, album.title), h('small', {}, album.artist)));
  };
  if (img.complete && img.naturalWidth) done();
  el.append(img);
  if (vt) el.style.viewTransitionName = `cv-${album.id}`;
  return el;
}

// ------------------------------------------------------------------ giant type that fills its box exactly
const fitters = new Set();
export function fit(el, { max = 2000, min = 10, box = null } = {}) {
  const run = () => {
    const parent = box || el.parentElement;
    if (!parent || !el.isConnected) return;
    const w = parent.clientWidth - (parseFloat(getComputedStyle(parent).paddingLeft) || 0) - (parseFloat(getComputedStyle(parent).paddingRight) || 0);
    el.style.fontSize = '100px';
    const natural = el.offsetWidth;
    if (!natural) return;
    el.style.fontSize = `${clamp((100 * w) / natural, min, max)}px`;
  };
  el.refit = run;
  fitters.add(el);
  run();
  // the type may still be on its way: wait for it, or the word is sized for the stand-in font
  document.fonts?.load("100px Anton", el.textContent).then(run, run);
  let was = 0;
  const ro = new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width);
    if (w === was) return;
    was = w;
    run();
  });
  ro.observe(box || el.parentElement || el);
  return el;
}
let fitRaf = 0;
addEventListener('resize', () => {
  cancelAnimationFrame(fitRaf);
  fitRaf = requestAnimationFrame(() => {
    for (const el of fitters) {
      if (!el.isConnected) fitters.delete(el);
      else el.refit();
    }
  });
});
export const refitAll = () => fitters.forEach((el) => el.isConnected && el.refit());

// ------------------------------------------------------------------ text that rises line by line
export function lines(...rows) {
  return rows.map((r) => h('span', { class: 'ln' }, h('span', {}, r)));
}

// ------------------------------------------------------------------ toast
let toastTimer = 0;
export function toast(msg, { album = null, href = null, cta = null } = {}) {
  const t = $('[data-toast]');
  t.replaceChildren(...[album && cover(album, { size: 100, eager: true }), h('span', {}, msg), href && h('a', { href, 'data-link': true }, cta || 'View')].filter(Boolean));
  t.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-on'), 3400);
}

// ------------------------------------------------------------------ magnetic pull on buttons
export function magnetic(el, k = 0.25) {
  if (coarse() || reduce()) return el;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * k}px, ${(e.clientY - r.top - r.height / 2) * k}px)`;
  });
  el.addEventListener('pointerleave', () => (el.style.transform = ''));
  return el;
}

// run f when el first comes near the viewport (for the heavy, interactive pieces)
export function onNear(el, f, margin = '300px') {
  const io = new IntersectionObserver(
    (es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect();
        f();
      }
    },
    { rootMargin: margin }
  );
  io.observe(el);
  return () => io.disconnect();
}
// track whether el is on screen (to pause loops)
export function visible(el, f, margin = '0px') {
  const io = new IntersectionObserver((es) => es.forEach((e) => f(e.isIntersecting)), { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}

export const day = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const time = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase().replace(':00', '').replace(' ', '');
