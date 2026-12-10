// The listening room: the shop's front room as the first thing you see, furnished from the user's own
// pictures. The Deadwax sign on the wall between two lamps, a row of real covers under it with the
// one in front bigger and named, a long rack of records on the floor, a crate behind the chair, a
// plant, shelves, and the cabinet with the turntable. Pick up the headphones (or press play) to listen.
import { gsap } from 'gsap';
import { audio } from '../audio/engine.js';
import { addToBag } from './cart.js';
import { h, icon, cover, clamp, reduce, visible, phone } from './kit.js';
import { money, FORMATS, genreName, art } from '../data/catalog.js';
import { go as navigate } from '../router.js';
import { roomPic, HERO } from '../data/pics.js';

// each piece fades in once it has fully arrived, so nothing is ever seen half-drawn. Pieces a layout
// hides are lazy, and the browser never fetches them.
const pic = (name, cls, alt = '') => {
  const p = roomPic(name);
  const main = HERO.includes(name);
  const img = h('img', { class: cls, fetchpriority: main ? 'high' : 'low', loading: main && !p.media ? null : 'lazy', decoding: 'async', draggable: 'false', alt, sizes: p.sizes, srcset: p.srcset, src: p.src });
  const done = () => img.classList.add('is-in');
  if (img.complete && img.naturalWidth) done();
  else (img.onload = done), (img.onerror = done);
  return img;
};
// upright tablets get their own arrangement of the room (see screens.css)
export const upright = () => matchMedia('(min-width: 761px) and (max-aspect-ratio: 21/20)').matches;

export function room(albums, start) {
  let ai = Math.max(0, albums.findIndex((a) => a.id === start));
  const cur = () => albums[ai];
  const kill = [];

  // ---------------------------------------------------------------- the row of covers on the wall
  const flow = h('div', { class: 'room__flow', role: 'listbox', 'aria-label': 'Records on the wall' });
  const slots = new Map();
  function slot(i) {
    if (slots.has(i)) return slots.get(i);
    const a = albums[i];
    const el = h('button', { type: 'button', class: 'room__cv', role: 'option', 'aria-label': `${a.title} by ${a.artist}` }, cover(a, { size: 600, eager: true, widths: [300, 600], sizes: '(max-width: 760px) 50vw, (max-aspect-ratio: 21/20) 34vw, 14.5vw', prio: i === ai ? 'high' : null }));
    el.addEventListener('click', () => {
      if (moved) return;
      if (i === ai) navigate(`/record/${albums[i].id}`);
      else go(i);
    });
    slots.set(i, el);
    flow.append(el);
    return el;
  }
  let settled = false;
  function layout(instant = false) {
    const P = phone(), U = upright();
    // only the covers on show, and one waiting on either side; more once the page has settled
    const n = (P || U ? 2 : 3) + (settled ? 3 : 0);
    for (let i = Math.max(0, ai - n); i <= Math.min(albums.length - 1, ai + n); i++) slot(i);
    slots.forEach((el, i) => {
      const d = i - ai, ad = Math.abs(d);
      const show = ad <= (P || U ? 2 : 3);
      // desktop: the front record full size, the others hung at 84%, nearly flat to the wall.
      // phone: flipping through a crate, the neighbours turned away on either side
      const x = d === 0 ? 0 : P ? Math.sign(d) * (0.7 + (ad - 1) * 0.3) * 100 : Math.sign(d) * (0.98 + (ad - 1) * 0.9) * 100;
      const s = d === 0 ? 1 : P ? 0.74 - (ad - 1) * 0.08 : 0.84;
      const ry = d === 0 ? 0 : Math.sign(d) * (P ? -42 : -5);
      el.style.transition = instant ? 'none' : '';
      el.style.transform = `translate(-50%, -50%) translateX(${x}%) scale(${s}) rotateY(${ry}deg)`;
      el.style.opacity = show ? '1' : '0';
      el.style.zIndex = String(50 - ad);
      el.style.pointerEvents = show ? '' : 'none';
      el.classList.toggle('is-front', d === 0);
      el.setAttribute('aria-selected', String(d === 0));
      el.tabIndex = d === 0 ? 0 : -1;
    });
  }

  // ---------------------------------------------------------------- the record in front
  const ttl = h('h2', { class: 'room__title' });
  const meta = h('p', { class: 'room__meta' });
  const playBtn = h('button', { type: 'button', class: 'btn btn--sm btn--ink' }, icon('play'), h('span', {}, 'Drop the needle'));
  const bagBtn = h('button', { type: 'button', class: 'btn btn--sm btn--line' }, icon('bag'), h('span', {}, 'Add to bag'));
  const prev = h('button', { type: 'button', class: 'room__arrow', 'aria-label': 'Previous record' }, icon('arrowl'));
  const next = h('button', { type: 'button', class: 'room__arrow', 'aria-label': 'Next record' }, icon('arrow'));
  let ready = false;
  const now = h('div', { class: 'room__now', 'aria-live': 'polite' }, ttl, meta, h('div', { class: 'room__btns' }, prev, playBtn, bagBtn, next));
  function paint() {
    const a = cur();
    ttl.textContent = a.title;
    ttl.classList.toggle('is-long', a.title.length > 20);
    ttl.classList.toggle('is-xlong', a.title.length > 30);
    meta.textContent = `${a.artist} · ${a.year} · ${genreName(a.genre)} · ${FORMATS[a.offers[0].fmt].name} from ${money(a.from)}`;
    if (!(audio.playing || audio.loading) || audio.album?.id === a.id) setDeck(a);
    if (ready) say();
  }
  function go(i) {
    ai = clamp(i, 0, albums.length - 1);
    layout();
    paint();
    hold();
  }
  const play = () => {
    setDeck(cur());
    audio.toggle(cur());
  };
  prev.addEventListener('click', () => go(ai - 1));
  next.addEventListener('click', () => go(ai + 1));
  playBtn.addEventListener('click', play);
  ['pointerenter', 'focus'].forEach((ev) => playBtn.addEventListener(ev, () => audio.prefetch(cur())));
  bagBtn.addEventListener('click', () => addToBag(cur(), cur().offers[0], slots.get(ai)));

  // ---------------------------------------------------------------- the cabinet: turntable, headphones, lamp
  const labelImg = h('img', { alt: '', draggable: 'false', decoding: 'async', crossorigin: 'anonymous' });
  const label = h('div', { class: 'room__label', 'aria-hidden': 'true' }, labelImg);
  let deckAlbum = null;
  function setDeck(a) {
    if (deckAlbum === a) return;
    deckAlbum = a;
    labelImg.src = art(a, 100);
  }
  const phonesTip = h('span', { class: 'room__tip' }, 'Put them on');
  const phones = h('button', { type: 'button', class: 'room__phones', 'aria-label': 'Put the headphones on and play the record in front' }, phonesTip);
  phones.addEventListener('click', play);
  phones.addEventListener('pointerenter', () => audio.prefetch(cur()));
  const cabinet = h('div', { class: 'room__obj room__console' }, pic('console2', 'room__img', 'A white cabinet with a turntable, headphones, a lamp and a diffuser'), h('i', { class: 'room__lampglow' }), label, phones);

  // ---------------------------------------------------------------- the long rack on the floor: point at it to read, click to hang
  const rackTip = h('span', { class: 'room__racktip' });
  const rack = h('button', { type: 'button', class: 'room__obj room__rack', 'aria-label': 'The rack of records on the floor. Click to bring a record up onto the wall.' }, pic('rack', 'room__img'), rackTip);
  const rackPick = (e) => {
    const r = rack.getBoundingClientRect();
    const f = clamp((e.clientX - r.left - r.width * 0.025) / (r.width * 0.95), 0, 0.999);
    return Math.floor(f * albums.length);
  };
  rack.addEventListener('pointermove', (e) => {
    const a = albums[rackPick(e)];
    rackTip.textContent = `${a.title} · ${a.artist}`;
    rackTip.style.left = `${e.clientX - rack.getBoundingClientRect().left}px`;
    rack.classList.add('is-tip');
  });
  rack.addEventListener('pointerleave', () => rack.classList.remove('is-tip'));
  rack.addEventListener('click', (e) => go(rackPick(e)));

  // ---------------------------------------------------------------- the rest of the room
  const sign = h('div', { class: 'room__obj room__sign', 'aria-hidden': 'true' }, pic('logo', 'room__img'));
  // a few specks of dust drifting through each lamp's light
  const dust = (seed) =>
    h(
      'span',
      { class: 'room__dust' },
      Array.from({ length: 9 }, (_, k) => {
        const r = (n) => ((Math.sin(seed * 91 + k * 37 + n * 13) + 1) / 2);
        return h('i', { style: { left: `${10 + r(1) * 80}%`, top: `${r(2) * 60}%`, '--d': `${8 + r(3) * 8}s`, '--dl': `-${r(4) * 12}s`, '--dx': `${(r(5) - 0.5) * 60}px`, '--dy': `${40 + r(6) * 110}px` } });
      })
    );
  const lamps = [0, 1].map((i) => h('div', { class: `room__obj room__lamp room__lamp--${i ? 'r' : 'l'}`, 'aria-hidden': 'true' }, h('i', { class: 'room__cone' }), dust(i + 1), pic('lamp', 'room__img')));
  const plant = h('div', { class: 'room__obj room__plant', 'aria-hidden': 'true' }, pic('plant', 'room__img'));
  const shelves = h('div', { class: 'room__obj room__shelves', 'aria-hidden': 'true' }, pic('shelves', 'room__img'));
  const crate = h('div', { class: 'room__obj room__crate', 'aria-hidden': 'true' }, pic('crate', 'room__img'));
  const chair = h('div', { class: 'room__obj room__chair', 'aria-hidden': 'true' }, h('i', { class: 'room__shadow' }), pic('chair2', 'room__img'));
  // contact shadows exactly where each piece meets the floor (measured on the pictures, as fractions of the box)
  const feet = (el, pts, size) => el.prepend(...pts.map(([x, y, w = size]) => h('i', { class: 'room__foot', 'aria-hidden': 'true', style: { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, aspectRatio: w > 0.2 ? '9' : '' } })));
  feet(cabinet, [[0.044, 0.907], [0.95, 0.932], [0.85, 0.99]], 0.07);
  feet(chair, [[0.13, 0.985], [0.286, 0.865], [0.757, 0.855], [0.914, 0.99], [0.53, 0.88, 0.5]], 0.07);
  feet(plant, [[0.46, 0.995, 0.4]]);
  feet(crate, [[0.035, 0.97], [0.5, 0.985, 0.95], [0.965, 0.97]], 0.06);
  feet(rack, [[0.012, 0.96], [0.5, 0.985, 0.98], [0.988, 0.96]], 0.03);

  const el = h(
    'section',
    { class: 'room', 'data-tone': 'light', 'aria-label': 'The listening room' },
    h('h1', { class: 'sr' }, 'Deadwax. Records, culture, forever. A record shop where every record plays.'),
    h('div', { class: 'room__wall' }),
    h('div', { class: 'room__floor' }),
    sign,
    ...lamps,
    shelves,
    flow,
    now,
    rack,
    plant,
    crate,
    chair,
    cabinet,
    h('div', { class: 'room__dusk', 'aria-hidden': 'true' })
  );

  // ---------------------------------------------------------------- depth: the room shifts a touch with the pointer
  let px = 0, py = 0, tx = 0, ty = 0;
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    if (e.pointerType !== 'mouse') return;
    wake();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  el.addEventListener('pointerleave', () => ((tx = 0), (ty = 0), wake()));

  // ---------------------------------------------------------------- drag or swipe the wall
  let drag = null, moved = false;
  flow.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, ai, w: (slots.get(ai)?.offsetWidth || 200) * 0.85 };
    moved = false;
  });
  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 8) moved = true;
    const n = clamp(drag.ai - Math.round(dx / drag.w), 0, albums.length - 1);
    if (n !== ai) {
      ai = n;
      layout();
      paint();
    }
  };
  const onUp = () => {
    if (drag && moved) hold();
    drag = null;
    setTimeout(() => (moved = false), 0);
  };
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  kill.push(() => (removeEventListener('pointermove', onMove), removeEventListener('pointerup', onUp)));
  el.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') (e.preventDefault(), go(ai + 1));
    if (e.key === 'ArrowLeft') (e.preventDefault(), go(ai - 1));
  });

  // the wall moves on by itself, slowly, while nobody touches it and nothing plays
  let heldUntil = 0, hovering = false, on = true;
  const hold = () => (heldUntil = performance.now() + 20000);
  el.addEventListener('pointerenter', () => (hovering = true));
  el.addEventListener('pointerleave', () => (hovering = false));
  const autoT = setInterval(() => {
    if (reduce() || hovering || !on || audio.playing || audio.loading || performance.now() < heldUntil) return;
    ai = (ai + 1) % albums.length;
    layout();
    paint();
  }, 7000);
  kill.push(() => clearInterval(autoT));

  // the label turns while the record plays; the room dims and the table lamp glows
  let raf = 0, spin = 0, w = 0, last = performance.now();
  const loop = (t) => {
    raf = 0;
    if (!on) return;
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const playing = audio.playing && audio.album?.id === deckAlbum?.id;
    w += ((playing ? 3.49 : 0) - w) * (1 - Math.exp(-dt / 0.7));
    spin += w * dt;
    if (w > 0.001) labelImg.style.transform = `rotate(${spin}rad)`;
    const still = Math.abs(tx - px) < 0.002 && Math.abs(ty - py) < 0.002;
    if (!still) {
      px += (tx - px) * 0.06;
      py += (ty - py) * 0.06;
      el.style.setProperty('--px', px.toFixed(3));
      el.style.setProperty('--py', py.toFixed(3));
    }
    // nothing turning and nothing moving: sleep until the pointer or the music wakes it
    if (still && !playing && w < 0.001) return;
    raf = requestAnimationFrame(loop);
  };
  function wake() {
    if (raf || !on) return;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
  // what the buttons say, changed only when there is something new to say
  function say() {
    const playing = audio.playing && audio.album?.id === deckAlbum?.id;
    el.classList.toggle('is-playing', playing || (audio.loading && audio.album?.id === deckAlbum?.id));
    phonesTip.textContent = playing ? 'Listening · take them off' : audio.loading ? 'Cueing…' : 'Put them on';
    const mine = audio.album?.id === cur().id;
    playBtn.lastChild.textContent = mine && audio.playing ? 'Lift the needle' : mine && audio.loading ? 'Cueing…' : 'Drop the needle';
    playBtn.firstChild.replaceWith(icon(mine && (audio.playing || audio.loading) ? 'pause' : 'play'));
  }
  kill.push(audio.subscribe(() => (say(), wake())));
  // off screen, the lamps, dust and leaves stop moving too
  kill.push(visible(el, (v) => ((on = v), el.classList.toggle('is-away', !v), v && wake())));
  kill.push(() => cancelAnimationFrame(raf));
  const ro = new ResizeObserver(() => layout(true));
  ro.observe(el);
  kill.push(() => ro.disconnect());

  // ---------------------------------------------------------------- the room comes in like stop-motion
  // first: the sign and lamps are already on the wall (index.html hangs them before any script), so they stay put
  function intro(first = false) {
    if (reduce()) return;
    const tl = gsap.timeline();
    // the lamps stutter on, one then the other
    if (!first) lamps.forEach((l, i) => {
      const cone = l.querySelector('.room__cone');
      tl.set(cone, { opacity: 0 }, 0).set(cone, { opacity: 1 }, 0.2 + i * 0.25).set(cone, { opacity: 0.25 }, 0.27 + i * 0.25).set(cone, { opacity: 1 }, 0.36 + i * 0.25);
    });
    // the sign is painted on from left to right
    if (!first) tl.fromTo(sign, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'steps(11)' }, 0.5);
    // records hung on the wall one by one, then the furniture set down
    tl.from(covers().map((c) => c.firstChild), { y: -60, opacity: 0, duration: 0.45, ease: 'steps(5)', stagger: 0.07, clearProps: 'transform,opacity' }, first ? 0.05 : 0.5);
    tl.from([plant, chair, cabinet, rack, crate, shelves], { y: 30, duration: 0.7, ease: 'expo.out', stagger: 0.05, clearProps: 'transform' }, 0);
    tl.from(now, { y: 16, opacity: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform,opacity' }, first ? 0.2 : 0.8);
    return tl;
  }
  const covers = () => [...slots.entries()].filter(([i]) => Math.abs(i - ai) <= 4).sort((x, y) => Math.abs(x[0] - ai) - Math.abs(y[0] - ai)).map(([, e]) => e);

  layout(true);
  ready = true;
  paint();
  const settle = setTimeout(() => ((settled = true), layout()), 4500);
  kill.push(() => clearTimeout(settle));
  return { el, flow, now, intro, destroy: () => kill.forEach((f) => f()) };
}
