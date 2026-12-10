// Deadwax: records, mostly.
import '@fontsource/anton/400.css';
import '@fontsource-variable/archivo/wght.css';
import '@fontsource-variable/archivo/wght-italic.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/sedgwick-ave-display/400.css';
import './styles/base.css';
import './styles/parts.css';
import './styles/pages.css';
import './styles/pages2.css';
import './styles/room.css';
import './styles/screens.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { route, start, onRoute, go } from './router.js';
import { h, $, $$, icon, cover, fit, lines, toast, reduce, clamp } from './ui/kit.js';
import { ALBUMS, BY_ID, money, offerOf, offerLine, searchAlbums, genreName, GENRES, loadPreviews } from './data/catalog.js';
import { openNow, HOURS, hoursLine, ADDRESS, PHOTOS } from './data/content.js';
import { state } from './state.js';
import { audio } from './audio/engine.js';
import { vinyl } from './art/vinyl.js';

gsap.registerPlugin(ScrollTrigger);
// the styles are in: show the page (index.html keeps it hidden until now, so it never flashes unstyled)
document.documentElement.classList.add('is-ready');

// ---------------------------------------------------------------- pages
const PAGES = {
  shop: () => import('./pages/shop.js'),
  record: () => import('./pages/record.js'),
  booth: () => import('./pages/booth.js'),
  bag: () => import('./pages/bag.js'),
  more: () => import('./pages/more.js'),
};
route('/', () => import('./pages/home.js'));
route('/shop', PAGES.shop);
route('/record/:id', PAGES.record);
route('/booth', PAGES.booth);
route('/booth/:id', PAGES.booth);
route('/bag', () => PAGES.bag().then((m) => ({ render: m.renderBag })));
route('/saved', () => PAGES.bag().then((m) => ({ render: m.renderSaved })));
route('/journal', () => PAGES.more().then((m) => ({ render: m.renderJournal })));
route('/journal/:slug', () => PAGES.more().then((m) => ({ render: m.renderArticle })));
route('/sessions', () => PAGES.more().then((m) => ({ render: m.renderSessions })));
route('/sell', () => PAGES.more().then((m) => ({ render: m.renderSell })));
route('/visit', () => PAGES.more().then((m) => ({ render: m.renderVisit })));
route('/404', () => PAGES.more().then((m) => ({ render: m.renderLost })));

// ---------------------------------------------------------------- smooth scrolling, tied to the scroll animations
let lenis = null;
if (!reduce()) {
  lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, touchMultiplier: 1.3 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
export const lock = (on) => {
  on ? lenis?.stop() : lenis?.start();
  document.documentElement.classList.toggle('is-locked', on);
};

onRoute('before', () => {
  ScrollTrigger.getAll().forEach((t) => t.kill());
  lenis?.scrollTo(0, { immediate: true });
  closeAll();
});
onRoute('after', (path) => {
  const seg = path.split('/')[1] || 'home';
  $$('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === seg));
  $$('[data-tab]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.tab === seg));
  document.body.dataset.page = seg;
  $('#view').focus({ preventScroll: true });
  renderFoot();
  watchTones();
  requestAnimationFrame(() => ScrollTrigger.refresh());
});

// the home page finishes building itself a moment after it appears: measure it again then
addEventListener('page-grown', () => {
  watchTones();
  ScrollTrigger.refresh();
});

// ---------------------------------------------------------------- header: tucks away going down, takes the tone of what is under it
const hd = $('[data-hd]');
let lastY = 0;
const onScroll = () => {
  const y = scrollY;
  hd.classList.toggle('is-solid', y > 40);
  if (!document.documentElement.classList.contains('is-locked')) hd.classList.toggle('is-up', y > 400 && y > lastY + 2);
  if (y < lastY - 2) hd.classList.remove('is-up');
  lastY = y;
};
addEventListener('scroll', onScroll, { passive: true });
let toneIO = null;
function watchTones() {
  toneIO?.disconnect();
  const secs = $$('#view [data-tone], [data-foot]');
  const vis = new Map();
  toneIO = new IntersectionObserver(
    (es) => {
      es.forEach((e) => vis.set(e.target, e.isIntersecting));
      // the section that sits under the header strip decides its colour
      const under = secs.find((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= 32 && r.bottom > 32;
      });
      hd.dataset.tone = under?.dataset.tone || 'light';
    },
    { rootMargin: '-30px 0px -96% 0px' }
  );
  secs.forEach((s) => toneIO.observe(s));
  hd.dataset.tone = secs[0]?.dataset.tone || 'light';
}
// sections can change tone themselves (the booth takes the colour of its record)
new MutationObserver(() => {
  const under = $$('#view [data-tone], [data-foot]').find((s) => {
    const r = s.getBoundingClientRect();
    return r.top <= 32 && r.bottom > 32;
  });
  if (under) hd.dataset.tone = under.dataset.tone;
}).observe(document.getElementById('view'), { subtree: true, attributes: true, attributeFilter: ['data-tone'] });

// ---------------------------------------------------------------- counts
const sheet = $('[data-sheet]'), search = $('[data-search]'), drawer = $('[data-drawer]');
state.on((S) => {
  const n = S.bag.reduce((a, x) => a + x.qty, 0);
  $$('[data-bag-count]').forEach((b) => ((b.textContent = n), (b.hidden = !n)));
  const s = $('[data-saved-count]');
  s.textContent = S.saved.length;
  s.hidden = !S.saved.length;
  if (drawer.classList.contains('is-open')) drawBag();
});

// ---------------------------------------------------------------- overlays: menu, search, bag
function openLayer(el) {
  closeAll(el);
  el.hidden = false;
  lock(true);
  void el.offsetWidth; // commit the closed state first, so the opening transition runs
  el.classList.add('is-open');
}
function closeLayer(el) {
  if (!el.classList.contains('is-open')) return;
  el.classList.remove('is-open');
  setTimeout(() => !el.classList.contains('is-open') && (el.hidden = true), 800);
  if (![sheet, search, drawer].some((x) => x.classList.contains('is-open'))) lock(false);
}
function closeAll(except) {
  [sheet, search, drawer].forEach((x) => x !== except && closeLayer(x));
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAll();
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openSearch();
  }
  if (e.key === '/' && !e.target.closest('input, textarea, select')) {
    e.preventDefault();
    openSearch();
  }
});

// the menu: big words, small print, the newsletter, and the wordmark
function drawSheet() {
  const grid = $('[data-sheet-grid]');
  const links = [
    ['/', 'Home', 'The listening room'],
    ['/shop', 'Shop', `${ALBUMS.length} records`],
    ['/booth', 'Listening booth', 'Every record plays'],
    ['/sessions', 'Sessions', 'Fridays at 8'],
    ['/sell', 'Sell to us', 'Cash or credit'],
    ['/journal', 'Journal', 'Stories from the counter'],
    ['/visit', 'Visit', ADDRESS.line1],
  ];
  const o = openNow();
  grid.replaceChildren(
    h(
      'div',
      { class: 'sheet__small' },
      h('div', { class: 'sheet__quick' }, h('button', { type: 'button', onclick: () => openSearch() }, icon('search'), 'Search'), h('a', { href: '/saved', 'data-link': true }, icon('heart'), 'Saved', state.get().saved.length ? h('b', {}, state.get().saved.length) : null), h('a', { href: '/bag', 'data-link': true }, icon('bag'), 'Bag', state.bagCount() ? h('b', {}, state.bagCount()) : null)),
      h('a', { href: '/saved', 'data-link': true }, 'Saved records'),
      h('a', { href: '/bag', 'data-link': true }, 'Your bag'),
      h('a', { href: '/journal/how-to-read-a-grade', 'data-link': true }, 'Grading guide'),
      h('a', { href: '/visit#faq', 'data-link': true }, 'Shipping & returns'),
      h('p', {}, h('i', { class: `dot ${o.open ? '' : 'is-off'}` }), o.text, '. ', ADDRESS.line1, '. ', ADDRESS.line2, '.')
    ),
    h(
      'ul',
      { class: 'sheet__links' },
      links.map(([href, name, sub], i) => {
        const a = h('a', { href, 'data-link': true, 'data-peek': ALBUMS[(i * 11 + 3) % ALBUMS.length].id }, h('span', { class: 'ln' }, h('span', {}, name)), h('small', {}, sub));
        if (href === '/' ? location.pathname === '/' : location.pathname.startsWith(href)) a.setAttribute('aria-current', 'page');
        return h('li', {}, a);
      })
    ),
    h(
      'div',
      { class: 'sheet__news' },
      h('label', { for: 'menu-email' }, 'The Thursday letter'),
      h('p', { class: 'mute', style: { fontSize: '13px', marginTop: '6px', color: 'rgba(241,238,232,.6)' } }, 'What came in this week, before it hits the racks. One email, Thursdays.'),
      newsForm('menu-email')
    )
  );
  const peek = $('[data-sheet-peek]');
  grid.querySelectorAll('[data-peek]').forEach((a) => {
    a.addEventListener('pointerenter', () => {
      peek.replaceChildren(cover(BY_ID[a.dataset.peek], { size: 300, eager: true }));
      peek.classList.add('is-on');
    });
    a.addEventListener('pointerleave', () => peek.classList.remove('is-on'));
  });
  sheet.onpointermove = (e) => (peek.style.translate = `${e.clientX + 120}px ${e.clientY}px`);
}
function newsForm(id) {
  const input = h('input', { id, type: 'email', placeholder: 'Your email address', autocomplete: 'email', required: true, value: state.get().email || '' });
  const f = h('form', { class: 'uline', novalidate: true }, input, h('button', { type: 'submit' }, 'Subscribe'));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(input.value.trim())) {
      input.focus();
      return toast('That email address does not look right.');
    }
    state.setEmail(input.value.trim());
    toast('You are on the Thursday letter. See you then.');
    f.reset();
  });
  return f;
}
$$('[data-menu-open]').forEach((b) =>
  b.addEventListener('click', () => {
    drawSheet();
    openLayer(sheet);
  })
);
$$('[data-menu-close]').forEach((b) => b.addEventListener('click', () => closeLayer(sheet)));
sheet.addEventListener('click', (e) => e.target.closest('a[data-link]') && closeLayer(sheet));

// search: as you type, records, artists and songs
const sInput = $('[data-search-input]'), sBody = $('[data-search-body]');
function openSearch() {
  openLayer(search);
  setTimeout(() => sInput.focus(), 60);
  drawSearch();
}
let active = -1;
function drawSearch() {
  const q = sInput.value.trim();
  const res = q ? searchAlbums(q, 24) : [];
  active = -1;
  if (!q) {
    sBody.replaceChildren(
      h('div', { class: 'search__hint' }, h('span', { class: 'cap mute' }, 'Try'), ['Coltrane', 'Kind of Blue', 'dub', '1977', 'Plastic Love', 'Stones Throw'].map((t) => h('button', { type: 'button', class: 'chip', onclick: () => ((sInput.value = t), drawSearch()) }, t))),
      h('div', { class: 'search__hint', style: { marginTop: '22px' } }, h('span', { class: 'cap mute' }, 'Bins'), GENRES.map((g) => h('a', { class: 'chip', href: `/shop?genre=${g.key}`, 'data-link': true, style: { '--c': g.color } }, h('i'), g.name)))
    );
    return;
  }
  const n = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const mark = (s) => {
    const i = n(s).indexOf(n(q.split(/\s+/)[0]));
    if (i < 0) return s;
    const L = q.split(/\s+/)[0].length;
    return [s.slice(0, i), h('mark', {}, s.slice(i, i + L)), s.slice(i + L)];
  };
  if (!res.length) return sBody.replaceChildren(h('p', { class: 'empty' }, h('b', {}, 'Nothing in the racks'), `No record matches “${q}”. Try an artist, a year or a song.`));
  sBody.replaceChildren(
    h('p', { class: 'cap mute' }, `${res.length} record${res.length > 1 ? 's' : ''}`),
    h(
      'div',
      { class: 'results' },
      res.map((a) => {
        const song = a.tracks.find((t) => n(t.title).includes(n(q)));
        return h('a', { class: 'result', href: `/record/${a.id}`, 'data-link': true }, cover(a, { size: 100, eager: true }), h('span', {}, h('b', {}, mark(a.title)), h('small', {}, mark(a.artist), ` · ${a.year}`, song ? ` · “${song.title}”` : '')), h('span', { class: 'price' }, money(a.from)));
      })
    )
  );
}
sInput.addEventListener('input', drawSearch);
sInput.addEventListener('keydown', (e) => {
  const items = $$('.result', sBody);
  if (!items.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    active = clamp(active + (e.key === 'ArrowDown' ? 1 : -1), 0, items.length - 1);
    items.forEach((x, i) => x.classList.toggle('is-active', i === active));
    items[active].scrollIntoView({ block: 'nearest' });
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    go((items[Math.max(0, active)] || items[0]).getAttribute('href'));
  }
});
$$('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
$$('[data-search-close]').forEach((b) => b.addEventListener('click', () => closeLayer(search)));
search.addEventListener('click', (e) => e.target.closest('a[data-link]') && closeLayer(search));

// the bag drawer
function drawBag() {
  const S = state.get();
  const body = $('[data-drawer-body]'), foot = $('[data-drawer-foot]');
  if (!S.bag.length) {
    body.replaceChildren(h('div', { class: 'empty' }, h('b', {}, 'Nothing in here yet'), 'Pull something from the shelf. Every record plays before you buy it.', h('p', { style: { marginTop: '18px' } }, h('a', { class: 'btn btn--sm', href: '/shop', 'data-link': true }, 'Go digging'))));
    foot.replaceChildren();
    return;
  }
  body.replaceChildren(
    ...S.bag.map((x) => {
      const a = BY_ID[x.id], o = offerOf(a, x.key);
      return h(
        'div',
        { class: 'bline' },
        h('a', { href: `/record/${a.id}`, 'data-link': true }, cover(a, { size: 300 })),
        h(
          'div',
          {},
          h('b', {}, a.title),
          h('small', {}, `${a.artist} · ${offerLine(o)}`),
          h('div', {}, h('span', { class: 'qty' }, h('button', { type: 'button', 'aria-label': 'One fewer', onclick: () => state.setQty(a.id, o.key, x.qty - 1) }, '−'), h('span', {}, x.qty), h('button', { type: 'button', 'aria-label': 'One more', onclick: () => (x.qty >= o.stock ? toast('That is every copy we have.') : state.setQty(a.id, o.key, x.qty + 1)) }, '+')), h('button', { type: 'button', class: 'rm', onclick: () => state.remove(a.id, o.key) }, 'Remove'))
        ),
        h('span', { class: 'price' }, money(o.price * x.qty))
      );
    })
  );
  const total = state.bagTotal();
  foot.replaceChildren(
    h('div', { class: 'sum' }, h('span', {}, 'Subtotal'), h('b', {}, money(total))),
    h('p', { class: 'mute', style: { fontSize: '13px', margin: '-6px 0 14px' } }, total >= 80 ? 'Shipping is free. Or pick up in the shop.' : `Free shipping from $80. Or pick up in the shop, free.`),
    h('a', { class: 'btn', href: '/bag', 'data-link': true }, 'Check out', icon('arrow'))
  );
}
$$('[data-bag-open], [data-bag-open2]').forEach((b) =>
  b.addEventListener('click', () => {
    drawBag();
    openLayer(drawer);
  })
);
$$('[data-drawer-close]').forEach((b) => b.addEventListener('click', () => closeLayer(drawer)));
drawer.addEventListener('click', (e) => e.target.closest('a[data-link]') && closeLayer(drawer));

// ---------------------------------------------------------------- the mini player
const mini = $('[data-mini]');
const miniDisc = $('[data-mini-disc]');
const miniToggle = $('[data-mini-toggle]');
const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
ring.setAttribute('viewBox', '0 0 58 58');
ring.setAttribute('class', 'mini__ring');
ring.innerHTML = '<circle cx="29" cy="29" r="27" pathLength="100" stroke-dasharray="0 100"/>';
let miniV = null, miniId = null, miniSpin = 0, miniRaf = 0, miniLast = 0;
audio.subscribe((s) => {
  const on = !!s.album && (s.playing || s.loading || s.track >= 0);
  mini.classList.toggle('is-on', on);
  if (!s.album) return;
  if (miniId !== s.album.id) {
    miniId = s.album.id;
    miniV = vinyl(s.album, { cls: 'mini__vinyl' });
    miniDisc.replaceChildren(miniV, ring);
    requestAnimationFrame(() => miniV.paint(s.album));
  }
  const t = s.album.tracks[s.track];
  $('[data-mini-title]').textContent = t ? t.title : s.album.title;
  $('[data-mini-sub]').textContent = s.error ? s.error : `${s.album.artist} · ${s.album.title}${s.loading ? ' · cueing' : ''}`;
  $('[data-mini-link]').href = `/record/${s.album.id}`;
  miniToggle.replaceChildren(icon(s.playing || s.loading ? 'pause' : 'play'));
  miniToggle.setAttribute('aria-label', s.playing ? 'Pause' : 'Play');
  if ((s.playing || s.loading) && !miniRaf) {
    miniLast = performance.now();
    miniRaf = requestAnimationFrame(miniLoop);
  }
});
function miniLoop(t) {
  miniRaf = 0;
  const dt = (t - miniLast) / 1000;
  miniLast = t;
  if (audio.playing) miniSpin += dt * 3.49;
  if (miniV) miniV.disc.style.transform = `rotate(${miniSpin}rad)`;
  ring.firstChild.setAttribute('stroke-dasharray', `${(audio.progress() * 100).toFixed(2)} 100`);
  if (audio.playing || audio.loading) miniRaf = requestAnimationFrame(miniLoop);
}
miniToggle.addEventListener('click', () => audio.toggle());
$('[data-mini-stop]').addEventListener('click', () => audio.stop());

// ---------------------------------------------------------------- footer
function renderFoot() {
  const foot = $('[data-foot]');
  const o = openNow();
  const today = (new Date().getDay() + 6) % 7;
  const P = PHOTOS.shelves;
  const w1 = h('span', { class: 'fit' }, 'DEADWAX');
  const w2 = h('span', { class: 'fit' }, '1987');
  const row2 = h('div', { class: 'ft__row' }, h('div', { class: 'ft__word ft__word2' }, w2), h('figure', { class: 'ft__img' }, h('img', { srcset: P.srcset, sizes: P.sizes, src: P.src, alt: P.alt, style: { objectPosition: P.pos }, loading: 'lazy', decoding: 'async' })));
  foot.replaceChildren(
    h(
      'div',
      { class: 'ft__cols' },
      h(
        'div',
        {},
        h('div', { class: 'ft__small' }, h('a', { href: '/visit#faq', 'data-link': true }, 'Shipping & returns'), h('a', { href: '/journal/how-to-read-a-grade', 'data-link': true }, 'Grading guide'), h('a', { href: '/visit#faq', 'data-link': true }, 'Privacy')),
        h('div', { class: 'ft__small' }, h('a', { class: 'arrow', href: 'https://www.apple.com/apple-music/', target: '_blank', rel: 'noopener' }, 'Previews: Apple Music'))
      ),
      h(
        'div',
        { class: 'ft__small' },
        [['/', 'Home'], ['/shop', 'Shop'], ['/booth', 'Listening booth'], ['/sessions', 'Sessions'], ['/sell', 'Sell to us'], ['/journal', 'Journal'], ['/visit', 'Visit'], ['/saved', 'Saved records']].map(([href, n]) => h('a', { href, 'data-link': true }, n))
      ),
      h(
        'div',
        { class: 'ft__news' },
        h('div', { class: 'ft__small' }, h('span', {}, 'Subscribe to the Thursday letter')),
        newsForm('foot-email'),
        h('p', {}, 'What came in this week, a day before it hits the racks.'),
        h('div', { class: 'ft__hours' }, h('p', {}, h('i', { class: `dot ${o.open ? '' : 'is-off'}` }), h('b', {}, o.text)), h('p', {}, `${ADDRESS.line1}. ${ADDRESS.line2}.`), h('p', {}, HOURS.map(([d, t], i) => h('span', { style: { display: 'block', color: i === today ? '#f1eee8' : '' } }, `${d.slice(0, 3)} ${hoursLine(t)}`))))
      )
    ),
    h('div', { class: 'ft__mark', 'aria-hidden': 'true' }, h('div', { class: 'ft__word' }, w1), row2),
    h('div', { class: 'ft__legal' }, h('span', {}, `© ${new Date().getFullYear()} Deadwax Records. Album artwork and 30-second previews courtesy of Apple Music; records belong to their artists and labels.`), h('span', {}, 'Made in the basement.'))
  );
  // the wordmark fills the width; the second line uses the same size, measured from the first
  const mark = foot.querySelector('.ft__mark');
  fit(w1, { box: mark });
  const share = () => mark.style.setProperty('--F', w1.style.fontSize || '200px');
  share();
  footRO?.disconnect();
  footRO = new ResizeObserver(share);
  footRO.observe(w1);
}
let footRO = null;

// ---------------------------------------------------------------- go
start();
// (home.js reads this to know the wall was already up)
if (location.pathname !== '/') window.__roomSeen = true;
// once everything on screen has arrived, quietly fetch the code of the other pages (small files, no pictures),
// so moving around the shop is instant. Skipped for people saving data.
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
const warm = () =>
  idle(() => {
    if (navigator.connection?.saveData) return;
    ['shop', 'record', 'booth', 'more', 'bag'].forEach((k) => PAGES[k]().catch(() => {}));
    loadPreviews().catch(() => {});
  });
if (document.readyState === 'complete') warm();
else addEventListener('load', warm, { once: true });
