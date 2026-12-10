// The listening booth: the room takes the colour of the record on the deck. Left, the tracklist
// card; right, the player; along the bottom, the whole shelf. Pull a spine and it goes on the deck.
import { Deck } from './deck.js';
import { shelf } from './shelf.js';
import { audio } from '../audio/engine.js';
import { addToBag } from './cart.js';
import { h, icon, fit, clamp, phone } from './kit.js';
import { ALBUMS, money, mmss, genreName, FORMATS, mix, lumOf, offerLine, art } from '../data/catalog.js';

export function ambient(album) {
  const { dom, vib, alt, lum } = album.palette;
  const light = lum > 0.58;
  const base = light ? mix(dom, '#ffffff', 0.18) : mix(dom, '#000000', 0.35);
  const a = light ? mix(vib, '#ffffff', 0.25) : vib;
  const b = light ? mix(alt, '#ffffff', 0.35) : mix(alt, '#000000', 0.1);
  return {
    bg: `radial-gradient(60% 75% at 36% 42%, ${a} 0%, transparent 72%), radial-gradient(50% 60% at 80% 66%, ${b} 0%, transparent 70%), ${base}`,
    tone: lumOf(base) > 0.32 ? 'light' : 'dark',
  };
}

export function booth(start = ALBUMS[0], { full = false, onAlbum = null, shelfList = ALBUMS } = {}) {
  let album = start;
  const ambA = h('div', { class: 'amb' }), ambB = h('div', { class: 'amb' });
  const ghost = h('div', { class: 'booth__ghost', 'aria-hidden': 'true' }, h('span', { class: 'fit' }, album.title));
  let deck = null;

  // ------------------------------------------------ tracklist card
  const list = h('ol', { class: 'tcard__list' });
  const allBtn = h('button', { type: 'button', class: 'tcard__all' }, '');
  const meta = h('p', { class: 'tcard__meta' });
  const title = h('h2', { class: 'tcard__title' });
  const buyLine = h('span', { class: 'tcard__fmt' });
  const price = h('b', { class: 'tcard__price' });
  const buy = h('button', { type: 'button', class: 'btn btn--sm btn--acid' }, icon('bag'), 'Add to bag');
  const more = h('a', { class: 'tcard__more', 'data-link': true }, 'Record details', icon('arrow'));
  const src = h('a', { class: 'tcard__src', target: '_blank', rel: 'noopener' }, 'Previews courtesy of Apple Music ↗');
  const tcard = h('div', { class: 'tcard glass' }, list, allBtn, h('div', { class: 'tcard__body' }, meta, title, h('div', { class: 'tcard__buy' }, buyLine, price, buy), h('div', { class: 'tcard__links' }, more, src)));
  let open = false;
  allBtn.addEventListener('click', () => {
    open = !open;
    tcard.classList.toggle('is-open', open);
    drawList();
  });
  buy.addEventListener('click', () => addToBag(album, album.offers[0], deck.sleeve));

  // ------------------------------------------------ player card
  const state = h('span', { class: 'pcard__state' });
  const prev = h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Previous track' }, icon('prev'));
  const next = h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Next track' }, icon('next'));
  const num = h('p', { class: 'pcard__n' });
  const tname = h('p', { class: 'pcard__t' });
  const bars = h('div', { class: 'pcard__meter', 'aria-hidden': 'true' }, Array.from({ length: 28 }, () => h('i')));
  const tnow = h('span', {}, '0:00'), tdur = h('span', {}, '0:30');
  const play = h('button', { type: 'button', class: 'pcard__play', 'aria-label': 'Play' }, icon('play'));
  const rpms = [33, 45, 78].map((r) => h('button', { type: 'button', 'data-rpm': r, 'aria-pressed': String(r === 33) }, r === 33 ? '33⅓' : String(r)));
  const pitch = h('input', { type: 'range', min: '-8', max: '8', step: '0.5', value: '0', 'aria-label': 'Pitch' });
  const pout = h('output', {}, '0.0');
  const pcard = h(
    'div',
    { class: 'pcard glass' },
    h('div', { class: 'pcard__top' }, state, h('span', {}, prev, next)),
    num,
    tname,
    bars,
    h('div', { class: 'pcard__time' }, tnow, tdur),
    h('div', { class: 'pcard__row' }, play, h('div', { class: 'rpm', role: 'group', 'aria-label': 'Speed' }, rpms)),
    h('label', { class: 'pcard__pitch' }, h('span', {}, 'Pitch'), pitch, pout)
  );
  play.addEventListener('click', () => deck.toggle());
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  rpms.forEach((b) => b.addEventListener('click', () => audio.setRpm(+b.dataset.rpm)));
  pitch.addEventListener('input', () => {
    audio.setPitch(+pitch.value);
    pout.textContent = (+pitch.value).toFixed(1);
  });
  function step(d) {
    const cur = audio.album?.id === album.id ? audio.track : -1;
    const idxs = album.tracks.map((t, i) => (t.preview ? i : -1)).filter((i) => i >= 0);
    const at = idxs.indexOf(cur);
    const n = idxs[clamp(at < 0 ? 0 : at + d, 0, idxs.length - 1)];
    deck.play(n);
  }

  // ------------------------------------------------ the shelf and the little pill above it
  const pillG = h('b', {});
  const pill = h('div', { class: 'booth__pill' }, h('span', {}, 'On the shelf'), pillG, h('span', {}, phone() ? 'Swipe' : 'Drag'));
  const sh = shelf(shelfList, {
    onPull: (a, rect) => setAlbum(a, { fromRect: rect }),
    label: 'Records in the booth',
  });
  sh.row.addEventListener('scroll', () => (pillG.textContent = genreName(sh.current() || album.genre)), { passive: true });

  deck = new Deck(album, { onState: (s, mine) => paint(s, mine) });
  const el = h(
    'section',
    { class: `booth ${full ? 'booth--full' : ''}`, 'data-tone': 'dark', 'aria-label': 'Listening booth' },
    ambA,
    ambB,
    ghost,
    h('div', { class: 'booth__stage' }, deck.el),
    tcard,
    pcard,
    pill,
    sh.el,
    h('p', { class: 'booth__keys' }, h('span', {}, 'Pull one from the shelf · ← → to flip · Space to play'), h('span', {}, 'Every record in the shop plays · Reserve one and we keep it 48 hours'))
  );
  fit(ghost.firstChild, { box: ghost, max: 420 });

  // ------------------------------------------------ painting it all
  let front = ambA;
  function setAmbient() {
    const { bg, tone } = ambient(album);
    const back = front === ambA ? ambB : ambA;
    back.style.background = bg;
    back.style.setProperty('--art', `url(${art(album, 300)})`);
    back.classList.add('is-on');
    front.classList.remove('is-on');
    front = back;
    el.dataset.tone = tone;
    el.dataset.toneBooth = tone;
  }
  function drawList() {
    const cur = audio.album?.id === album.id ? audio.track : -1;
    const rows = album.tracks.map((t, i) =>
      h(
        'li',
        { class: `${i === cur ? 'is-on' : ''} ${t.preview ? '' : 'is-off'}` },
        h(
          'button',
          { type: 'button', disabled: !t.preview, 'aria-label': `Play ${t.title}` },
          h('span', { class: 'tcard__pos' }, t.pos),
          h('span', { class: 'tcard__name' }, t.title),
          h('span', { class: 'tcard__len' }, mmss(t.ms), i === cur ? ' ▸' : '')
        )
      )
    );
    rows.forEach((r, i) => r.firstChild.addEventListener('click', () => deck.play(i)));
    let shown = rows;
    if (!open) {
      const c = Math.max(0, cur);
      const from = clamp(c - 1, 0, Math.max(0, rows.length - 3));
      shown = rows.slice(from, from + 3);
    }
    list.replaceChildren(...shown);
    allBtn.textContent = open ? 'Fold the tracklist' : `All ${album.tracks.length} tracks`;
  }
  function drawInfo() {
    const o = album.offers[0];
    meta.textContent = `${album.artist} · ${genreName(album.genre)} · ${album.year}`;
    title.textContent = album.title;
    title.classList.toggle('is-long', album.title.length > 22);
    buyLine.textContent = `${FORMATS[o.fmt].name} · ${o.cond === 'New' ? 'New' : `${o.grade.media}`} · ${album.mins} min`;
    price.textContent = money(o.price);
    more.href = `/record/${album.id}`;
    src.href = album.url;
    ghost.firstChild.textContent = album.title;
    ghost.firstChild.refit?.();
    pillG.textContent = genreName(album.genre);
    drawList();
  }
  function paint(s, mine) {
    const playing = mine && s.playing;
    const cur = mine ? s.track : album.tracks.findIndex((t) => t.preview);
    const t = album.tracks[Math.max(0, cur)];
    state.textContent = mine ? (s.loading ? 'Cueing' : s.playing ? 'Playing' : 'Paused') : 'Ready';
    state.dataset.s = mine ? (s.loading ? 'cue' : s.playing ? 'play' : 'pause') : 'ready';
    num.textContent = `Track ${String(Math.max(0, cur) + 1).padStart(2, '0')} / ${String(album.tracks.length).padStart(2, '0')}`;
    tname.textContent = t?.title || '';
    play.replaceChildren(icon(playing || (mine && s.loading) ? 'pause' : 'play'));
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    rpms.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.rpm === s.rpm)));
    if (s.error && mine) state.textContent = 'Preview unavailable';
    drawList();
  }

  // the level meter and clock, only while the booth is on screen
  let raf = 0, on = false;
  const io = new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on && !raf) raf = requestAnimationFrame(loop);
  });
  io.observe(el);
  function loop() {
    raf = 0;
    if (!on) return;
    const mine = audio.album?.id === album.id;
    const lv = mine ? audio.level() : 0;
    const t = performance.now() / 1000;
    bars.childNodes.forEach((b, i) => {
      const k = mine && audio.playing ? clamp(lv * (0.55 + 0.45 * Math.sin(t * 9 + i * 1.7) * Math.sin(t * 3.1 + i)), 0.04, 1) : 0.04;
      b.style.transform = `scaleY(${k.toFixed(3)})`;
    });
    if (mine) {
      tnow.textContent = mmss(audio.pos() * 1000);
      tdur.textContent = mmss(audio.dur() * 1000);
    } else {
      tnow.textContent = '0:00';
      tdur.textContent = '0:30';
    }
    raf = requestAnimationFrame(loop);
  }

  async function setAlbum(a, opts = {}) {
    if (a.id === album.id) return opts.play && deck.play();
    album = a;
    audio.prefetch(a);
    setAmbient();
    drawInfo();
    sh.setActive(a.id);
    onAlbum?.(a);
    await deck.swap(a, opts);
  }

  // keyboard, in the full booth
  const order = sh.order;
  function key(e) {
    if (!full || e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const i = order.findIndex((x) => x.id === album.id);
      const n = order[clamp(i + (e.key === 'ArrowRight' ? 1 : -1), 0, order.length - 1)];
      setAlbum(n);
      sh.scrollTo(n.id);
    } else if (e.key === ' ') {
      e.preventDefault();
      deck.toggle();
    } else if (e.key === '3' || e.key === '4' || e.key === '7') audio.setRpm({ 3: 33, 4: 45, 7: 78 }[e.key]);
  }
  addEventListener('keydown', key);

  setAmbient();
  drawInfo();
  sh.setActive(album.id);
  requestAnimationFrame(() => sh.scrollTo(album.id, false));
  setTimeout(() => deck.slide(0.42, 0.9), 350);

  return {
    el,
    deck,
    shelf: sh,
    setAlbum,
    get album() {
      return album;
    },
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      deck.destroy();
      removeEventListener('keydown', key);
    },
  };
}
