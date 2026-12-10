// The shop: a road of covers rolling toward you, then every record, filtered the way people dig:
// by bin, format, decade and condition. Three ways to look: covers, the shelf, or the price list.
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { h, icon, cover, fit, reduce, phone, clamp } from '../ui/kit.js';
import { ALBUMS, GENRES, GENRE, FORMATS, money, genreName, art, searchAlbums, mmss, offerLine } from '../data/catalog.js';
import { audio } from '../audio/engine.js';
import { addToBag, saveToggle } from '../ui/cart.js';
import { state } from '../state.js';
import { shelf } from '../ui/shelf.js';
import { go } from '../router.js';

gsap.registerPlugin(Flip);

const FMT_FILTERS = [
  ['', 'All formats'],
  ['vinyl', 'Vinyl'],
  ['CD', 'CD'],
  ['MC', 'Tape'],
  ['MD', 'MiniDisc'],
];
const DECADES = ['1950', '1960', '1970', '1980', '1990', '2000', '2010', '2020'];
const SORTS = [
  ['shop', 'Shop order'],
  ['new', 'Newest in'],
  ['low', 'Price, low to high'],
  ['high', 'Price, high to low'],
  ['year', 'Oldest first'],
  ['az', 'Artist A–Z'],
];

export function road(albums) {
  const track = h('div', { class: 'road__track' });
  const cols = phone() ? 4 : 7;
  const list = [];
  while (list.length < cols * 12) list.push(...albums);
  const tiles = list.slice(0, cols * 12);
  // two identical halves, so the road can roll forever
  for (let k = 0; k < 2; k++) for (const a of tiles) track.append(h('span', { class: 'road__tile' }, h('img', { src: art(a, 200), alt: '', decoding: 'async', crossorigin: 'anonymous', draggable: 'false' })));
  track.style.setProperty('--cols', cols);
  return h('div', { class: 'road', 'aria-hidden': 'true' }, h('div', { class: 'road__plane' }, track));
}

export function card(a, { vt = true } = {}) {
  const o = a.offers[0];
  const fmts = [...new Set(a.offers.map((x) => FORMATS[x.fmt].name))];
  const play = h('button', { type: 'button', class: 'card__btn card__play', 'aria-label': `Play a preview of ${a.title}` }, icon('play'));
  const bag = h('button', { type: 'button', class: 'card__btn', 'aria-label': `Add ${a.title} to your bag` }, icon('bag'));
  const save = h('button', { type: 'button', class: 'card__btn', 'aria-label': `Save ${a.title}`, 'aria-pressed': String(state.isSaved(a.id)) }, icon('heart'));
  const artEl = cover(a, { size: 600, vt, wrap: o.cond === 'New', sizes: '(max-width: 760px) 46vw, (max-width: 1180px) 30vw, 19vw' });
  const tag = a.tags.find((t) => t !== 'Colour vinyl');
  const el = h(
    'article',
    { class: 'card', 'data-id': a.id, style: { '--lc': a.palette.vib, '--vc': '#101010' } },
    h('div', { class: 'card__art' }, h('span', { class: 'card__disc', 'aria-hidden': 'true' }), h('a', { href: `/record/${a.id}`, 'data-link': true, class: 'card__link', 'aria-label': `${a.title} by ${a.artist}` }, artEl), tag && h('span', { class: `card__tag card__tag--${tag.split(' ')[0].toLowerCase()}` }, tag), h('div', { class: 'card__acts' }, play, bag, save)),
    h('a', { class: 'card__meta', href: `/record/${a.id}`, 'data-link': true }, h('b', {}, a.title), h('span', {}, `${a.artist} · ${a.year}`)),
    h('div', { class: 'card__foot' }, h('span', { class: 'card__fmts' }, fmts.join(' · ')), h('b', { class: 'card__price' }, a.offers.length > 1 ? `from ${money(a.from)}` : money(a.from)))
  );
  play.addEventListener('click', () => audio.toggle(a));
  play.addEventListener('pointerenter', () => audio.prefetch(a));
  bag.addEventListener('click', () => addToBag(a, o, artEl));
  save.addEventListener('click', () => saveToggle(a, save));
  el.sync = (s) => {
    const on = s.id === a.id && (s.playing || s.loading);
    el.classList.toggle('is-playing', on);
    play.replaceChildren(icon(on ? 'pause' : 'play'));
  };
  return el;
}

export function render({ query }) {
  const f = {
    genre: query.get('genre') || '',
    format: query.get('format') || '',
    decade: query.get('decade') || '',
    cond: query.get('cond') || '',
    sort: query.get('sort') || 'shop',
    view: query.get('view') || 'covers',
    q: query.get('q') || '',
  };
  const kill = [];

  // ------------------------------------------------ the road
  const qInput = h('input', { type: 'search', placeholder: 'Search the shop: artist, title, song, year', value: f.q, 'aria-label': 'Search the shop' });
  const head = h(
    'section',
    { class: 'shophead', 'data-tone': 'dark' },
    road(ALBUMS),
    h('div', { class: 'shophead__fade' }),
    h('div', { class: 'shophead__in' }, h('h1', { class: 'shophead__title' }, h('span', { class: 'fit' }, 'The shop')), h('p', { class: 'shophead__sub' }, `${ALBUMS.length} records in the racks. Every one plays before you pay.`), h('label', { class: 'shophead__search' }, icon('search'), qInput))
  );
  fit(head.querySelector('.fit'), { box: head.querySelector('.shophead__in'), max: 300 });

  // ------------------------------------------------ the filters
  const count = h('span', { class: 'filters__count' });
  const chipRow = (key, opts) =>
    h(
      'div',
      { class: 'filters__row', role: 'group' },
      opts.map(([v, label, extra]) => {
        const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(f[key] === v), 'data-k': key, 'data-v': v, style: extra ? { '--c': extra } : null }, extra && h('i'), label);
        b.addEventListener('click', () => {
          f[key] = f[key] === v && v ? '' : v;
          sync();
        });
        return b;
      })
    );
  const genreOpts = [['', 'Every bin'], ...GENRES.map((g) => [g.key, g.name, g.color])];
  const sortSel = h('select', { 'aria-label': 'Sort' }, SORTS.map(([v, l]) => h('option', { value: v, selected: f.sort === v }, l)));
  sortSel.addEventListener('change', () => ((f.sort = sortSel.value), sync()));
  const views = [['covers', 'Covers', 'grid'], ['shelf', 'Shelf', 'spines'], ['list', 'Price list', 'list']].map(([v, l, ic]) => {
    const b = h('button', { type: 'button', 'aria-pressed': String(f.view === v), 'data-view': v }, icon(ic), h('span', {}, l));
    b.addEventListener('click', () => ((f.view = v), sync()));
    return b;
  });
  const clear = h('button', { type: 'button', class: 'filters__clear' }, 'Clear all');
  clear.addEventListener('click', () => {
    Object.assign(f, { genre: '', format: '', decade: '', cond: '', q: '' });
    qInput.value = '';
    sync();
  });
  const filters = h(
    'div',
    { class: 'filters', 'data-tone': 'light' },
    h('div', { class: 'filters__line' }, chipRow('genre', genreOpts)),
    h(
      'div',
      { class: 'filters__line filters__line--2' },
      chipRow('format', FMT_FILTERS),
      chipRow('cond', [['', 'New & used'], ['new', 'New'], ['used', 'Used']]),
      chipRow('decade', [['', 'Any decade'], ...DECADES.map((d) => [d, `${d.slice(2)}s`])]),
      h('div', { class: 'filters__end' }, count, clear, h('label', { class: 'filters__sort' }, sortSel), h('div', { class: 'views', role: 'group', 'aria-label': 'View' }, views))
    )
  );

  const out = h('div', { class: 'results-area' });
  const page = h('div', { class: 'shop' }, head, filters, out);

  // ------------------------------------------------ filtering
  function list() {
    let L = f.q ? searchAlbums(f.q, 200) : ALBUMS.slice();
    L = L.filter((a) => {
      if (f.genre && a.genre !== f.genre) return false;
      if (f.decade && Math.floor(a.year / 10) * 10 !== +f.decade) return false;
      const offers = a.offers.filter((o) => (!f.format || (f.format === 'vinyl' ? FORMATS[o.fmt].kind === 'vinyl' : o.fmt === f.format)) && (!f.cond || o.cond.toLowerCase() === f.cond));
      return offers.length > 0;
    });
    const price = (a) => a.from;
    if (f.sort === 'new') L.sort((x, y) => y.added - x.added);
    if (f.sort === 'low') L.sort((x, y) => price(x) - price(y));
    if (f.sort === 'high') L.sort((x, y) => price(y) - price(x));
    if (f.sort === 'year') L.sort((x, y) => x.year - y.year);
    if (f.sort === 'az') L.sort((x, y) => x.artist.localeCompare(y.artist));
    return L;
  }
  let cards = new Map();
  const unsub = audio.subscribe((s) => cards.forEach((c) => c.sync(s)));
  kill.push(unsub);
  let shelfInst = null;

  function draw(animate) {
    const L = list();
    count.textContent = `${L.length} record${L.length === 1 ? '' : 's'}`;
    clear.hidden = !(f.genre || f.format || f.decade || f.cond || f.q);
    if (!L.length) {
      out.replaceChildren(h('div', { class: 'noresults' }, h('b', {}, 'Nothing in this bin'), h('p', {}, 'Nothing matches all of those at once. Loosen a filter, or ask us at the counter: we might have it in the back.'), h('button', { type: 'button', class: 'btn', onclick: () => clear.click() }, 'Clear the filters')));
      return;
    }
    if (f.view === 'shelf') {
      shelfInst = shelf(L, { onPull: (a) => go(`/record/${a.id}`), label: 'Records on the shelf' });
      out.replaceChildren(h('div', { class: 'shopshelf' }, h('p', { class: 'shopshelf__hint' }, 'Drag the shelf sideways. Point at a spine to read it, click to pull it out.'), shelfInst.el));
      return;
    }
    if (f.view === 'list') {
      out.replaceChildren(
        h(
          'div',
          { class: 'pricelist' },
          h('div', { class: 'pricelist__row pricelist__row--head' }, ['Artist', 'Title', 'Year', 'Bin', 'Copies', 'From', ''].map((x) => h('span', {}, x))),
          L.map((a) => {
            const row = h(
              'a',
              { class: 'pricelist__row', href: `/record/${a.id}`, 'data-link': true },
              h('span', { class: 'pl-artist' }, cover(a, { size: 100 }), a.artist),
              h('span', { class: 'pl-title' }, a.title),
              h('span', {}, a.year),
              h('span', {}, genreName(a.genre)),
              h('span', { class: 'pl-copies' }, a.offers.map((o) => h('i', {}, offerLine(o)))),
              h('b', {}, money(a.from)),
              h('span', { class: 'pl-go' }, icon('arrow'))
            );
            return row;
          })
        )
      );
      return;
    }
    const grid = out.querySelector('.grid');
    const state0 = animate && grid && !reduce() ? Flip.getState(grid.children) : null;
    const next = h('div', { class: 'grid' });
    const old = cards;
    cards = new Map();
    for (const a of L) {
      const c = old.get(a.id) || card(a);
      cards.set(a.id, c);
      next.append(c);
    }
    cards.forEach((c) => c.sync(audio.state()));
    out.replaceChildren(next);
    if (state0) Flip.from(state0, { duration: 0.6, ease: 'expo.out', absolute: false, onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5 }), onLeave: (els) => gsap.to(els, { opacity: 0 }) });
    else if (!reduce()) gsap.from(next.children, { opacity: 0, y: 40, duration: 0.7, ease: 'expo.out', stagger: { each: 0.025, from: 'start' }, clearProps: 'transform,opacity' });
  }
  function sync() {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v && !(k === 'sort' && v === 'shop') && !(k === 'view' && v === 'covers')) p.set(k, v);
    history.replaceState({}, '', `/shop${p.toString() ? '?' + p : ''}`);
    filters.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', String(f[b.dataset.k] === b.dataset.v)));
    views.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === f.view)));
    sortSel.value = f.sort;
    draw(true);
  }
  let qt = 0;
  qInput.addEventListener('input', () => {
    clearTimeout(qt);
    qt = setTimeout(() => {
      f.q = qInput.value.trim();
      sync();
    }, 160);
  });
  qInput.addEventListener('keydown', (e) => e.key === 'Enter' && filters.scrollIntoView({ behavior: 'smooth' }));

  draw(false);
  return {
    el: page,
    title: f.genre ? `${GENRE[f.genre]?.name} records` : 'The shop',
    mount() {
      if (reduce()) return;
      gsap.from(head.querySelector('.shophead__title'), { yPercent: 40, opacity: 0, duration: 1.1, ease: 'expo.out' });
      gsap.from(head.querySelectorAll('.shophead__sub, .shophead__search'), { y: 20, opacity: 0, duration: 0.9, ease: 'expo.out', delay: 0.15, stagger: 0.08 });
    },
    destroy() {
      kill.forEach((k) => k());
    },
  };
}
