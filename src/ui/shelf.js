// The shelf: every record on its edge, spine out, filed by bin with tall dividers between them.
// Spines take the sleeve's own colours; a double LP is fatter than a single. Point at one and it
// lifts; pull it and it goes to the deck. Drag the shelf sideways to browse.
import { h, clamp, coarse } from './kit.js';
import { GENRES, money, inkOn, hash, mix } from '../data/catalog.js';

export function shelf(albums, { onPull = null, dividers = true, label = 'The shelf' } = {}) {
  const row = h('div', { class: 'shelf__row', role: 'listbox', 'aria-label': label, tabindex: '-1' });
  const tip = h('div', { class: 'shelf__tip', 'aria-hidden': 'true' });
  const el = h('div', { class: 'shelf' }, row, h('div', { class: 'shelf__plank' }), tip);
  const spines = new Map();
  let group = null;
  const list = dividers ? [...albums].sort((a, b) => GENRES.findIndex((g) => g.key === a.genre) - GENRES.findIndex((g) => g.key === b.genre) || a.artist.localeCompare(b.artist)) : albums;

  for (const a of list) {
    if (dividers && a.genre !== group) {
      group = a.genre;
      const g = GENRES.find((x) => x.key === group);
      row.append(h('div', { class: 'divider', 'data-genre': group, style: { '--c': g.color } }, h('span', {}, g.name)));
    }
    const hsh = hash(a.id);
    const bg = hsh % 7 === 0 ? (a.palette.lum > 0.5 ? '#f3f1ec' : '#121212') : hsh % 5 === 0 ? a.palette.alt : a.palette.dom;
    const fg = inkOn(bg);
    const w = { 1: 15 + (hsh % 5), 2: 25 + (hsh % 4), 3: 34 }[a.discs] || 16;
    const tag = a.tags.includes('New in') ? 'New' : a.tags.includes('Staff pick') ? 'Pick' : a.tags.includes('Rare') ? 'Rare' : null;
    const s = h(
      'button',
      {
        type: 'button',
        class: 'spine',
        role: 'option',
        'data-id': a.id,
        'aria-label': `${a.title} by ${a.artist}, ${a.year}`,
        style: { '--w': `${w}px`, '--c': bg, '--t': fg, '--edge': mix(bg, '#000000', 0.35), '--hgt': `${96 + (hsh % 5)}%` },
      },
      tag && h('i', { class: `spine__tag spine__tag--${tag.toLowerCase()}` }, tag === 'Pick' ? '★' : tag),
      h('span', { class: 'spine__text' }, h('b', {}, a.artist), ' ', a.title),
      h('span', { class: 'spine__cat' }, a.label.split(/[ /]/)[0].slice(0, 5))
    );
    s.album = a;
    spines.set(a.id, s);
    row.append(s);
  }

  // tooltip that names the record under your finger
  const showTip = (s) => {
    const a = s.album;
    tip.replaceChildren(h('b', {}, a.title), h('span', {}, `${a.artist} · ${a.year} · from ${money(a.from)}`));
    const r = s.getBoundingClientRect(), b = el.getBoundingClientRect();
    tip.style.left = `${clamp(r.left - b.left + r.width / 2, 90, b.width - 90)}px`;
    tip.classList.add('is-on');
  };
  row.addEventListener('pointerover', (e) => {
    const s = e.target.closest('.spine');
    if (s && !coarse()) showTip(s);
  });
  row.addEventListener('pointerleave', () => tip.classList.remove('is-on'));
  row.addEventListener('focusin', (e) => {
    const s = e.target.closest('.spine');
    if (s) showTip(s);
  });

  // drag to browse, with a little momentum; a short tap pulls the record
  let drag = null;
  row.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, sl: row.scrollLeft, moved: 0, v: 0, t: performance.now(), lx: e.clientX, spine: e.target.closest('.spine') };
    if (e.pointerType === 'mouse') row.setPointerCapture(e.pointerId);
  });
  row.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 6) {
      row.scrollLeft = drag.sl - dx;
      row.classList.add('is-dragging');
      const now = performance.now();
      drag.v = (e.clientX - drag.lx) / Math.max(8, now - drag.t);
      drag.lx = e.clientX;
      drag.t = now;
    }
  });
  row.addEventListener('pointercancel', () => {
    drag = null;
    row.classList.remove('is-dragging');
  });
  row.addEventListener('pointerup', () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    row.classList.remove('is-dragging');
    if (d.moved > 6) {
      let v = -d.v * 16;
      const glide = () => {
        if (Math.abs(v) < 0.4) return;
        row.scrollLeft += v;
        v *= 0.93;
        requestAnimationFrame(glide);
      };
      requestAnimationFrame(glide);
      return;
    }
    if (d.spine) pull(d.spine);
  });
  row.addEventListener('keydown', (e) => {
    const s = e.target.closest('.spine');
    if (!s) return;
    const all = [...spines.values()];
    const i = all.indexOf(s);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      all[clamp(i + (e.key === 'ArrowRight' ? 1 : -1), 0, all.length - 1)].focus();
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pull(s);
    }
  });

  function pull(s) {
    const rect = s.getBoundingClientRect();
    setActive(s.album.id);
    onPull?.(s.album, rect, s);
  }
  function setActive(id) {
    spines.forEach((s, k) => {
      s.classList.toggle('is-out', k === id);
      s.setAttribute('aria-selected', String(k === id));
    });
  }
  function scrollTo(id, smooth = true) {
    const s = spines.get(id);
    if (!s) return;
    const left = s.offsetLeft - row.clientWidth / 2 + s.offsetWidth / 2;
    row.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  }
  // the genre currently in the middle of the shelf, for the little "on the shelf" pill
  function current() {
    const mid = row.scrollLeft + row.clientWidth / 2;
    let g = null;
    for (const c of row.children) {
      if (c.offsetLeft > mid) break;
      if (c.classList.contains('divider')) g = c.dataset.genre;
    }
    return g;
  }
  return { el, row, spines, setActive, scrollTo, current, order: list };
}
