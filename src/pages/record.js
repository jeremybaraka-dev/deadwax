// One record. The room takes its colour; the sleeve, the record and the arm sit in the middle,
// what we have of it on the left, the player on the right. Below: the running order by side,
// the grades, the pressing, a note from whoever picked it, and more from the same bin.
import { gsap } from 'gsap';
import { h, icon, cover, fit, reduce, phone, clamp } from '../ui/kit.js';
import { BY_ID, ALBUMS, money, mmss, genreName, FORMATS, GRADES, GRADE_SCORE, offerOf, offerLine } from '../data/catalog.js';
import { STAFF } from '../data/content.js';
import { Deck } from '../ui/deck.js';
import { ambient } from '../ui/booth.js';
import { audio } from '../audio/engine.js';
import { addToBag, saveToggle } from '../ui/cart.js';
import { state } from '../state.js';
import { card } from './shop.js';
import { renderLost } from './more.js';

export function render({ id, query }) {
  const a = BY_ID[id];
  if (!a) return renderLost();
  const kill = [];
  let offer = offerOf(a, query.get('f'));
  const amb = ambient(a);

  // ------------------------------------------------ the stage
  let deck = null;

  const priceEl = h('b', { class: 'buy__price' });
  const stockEl = h('span', { class: 'buy__stock' });
  const addBtn = h('button', { type: 'button', class: 'btn btn--acid' }, icon('bag'), 'Add to bag');
  const saveBtn = h('button', { type: 'button', class: 'btn btn--line', 'aria-pressed': String(state.isSaved(a.id)) }, icon('heart'), h('span', {}, state.isSaved(a.id) ? 'Saved' : 'Save'));
  const opts = h(
    'div',
    { class: 'buy__opts', role: 'radiogroup', 'aria-label': 'Which copy' },
    a.offers.map((o) =>
      h(
        'button',
        { type: 'button', role: 'radio', class: 'buy__opt', 'data-key': o.key, 'aria-checked': String(o.key === offer.key) },
        h('span', { class: 'buy__fmt' }, h('b', {}, FORMATS[o.fmt].name), h('small', {}, o.cond === 'New' ? 'New, sealed' : `Used · ${o.grade.media} / ${o.grade.sleeve}`)),
        h('span', { class: 'buy__note' }, o.note),
        h('b', { class: 'buy__p' }, money(o.price))
      )
    )
  );
  opts.addEventListener('click', (e) => {
    const b = e.target.closest('[data-key]');
    if (!b) return;
    offer = offerOf(a, b.dataset.key);
    paintBuy();
    history.replaceState({}, '', `/record/${a.id}?f=${offer.key}`);
  });
  addBtn.addEventListener('click', () => addToBag(a, offer, deck.sleeve));
  saveBtn.addEventListener('click', () => {
    const on = saveToggle(a, saveBtn);
    saveBtn.lastChild.textContent = on ? 'Saved' : 'Save';
  });
  function paintBuy() {
    opts.querySelectorAll('[data-key]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.key === offer.key)));
    priceEl.textContent = money(offer.price);
    stockEl.textContent = offer.stock === 1 ? 'Last copy in the shop' : `${offer.stock} copies in the shop`;
    stockEl.classList.toggle('is-low', offer.stock === 1);
  }
  const tags = a.tags.filter((t) => t !== 'Staff pick');
  const buy = h(
    'div',
    { class: 'buy glass' },
    h('p', { class: 'buy__crumb' }, h('a', { href: '/shop', 'data-link': true }, 'Shop'), ' / ', h('a', { href: `/shop?genre=${a.genre}`, 'data-link': true }, genreName(a.genre))),
    h('p', { class: 'buy__artist' }, a.artist),
    h('h1', { class: 'buy__title' }, a.title),
    h('p', { class: 'buy__meta' }, `${a.year} · ${a.label} · ${a.mins} min · ${a.tracks.length} tracks`),
    tags.length ? h('p', { class: 'buy__tags' }, tags.map((t) => h('span', {}, t))) : null,
    opts,
    h('div', { class: 'buy__row' }, priceEl, stockEl),
    h('div', { class: 'buy__btns' }, addBtn, saveBtn),
    h('p', { class: 'buy__small' }, 'Reserve it instead: add it to your bag and choose pickup. We keep it behind the counter for 48 hours.')
  );

  // the player
  const pState = h('span', { class: 'pcard__state' });
  const pNum = h('p', { class: 'pcard__n' });
  const pName = h('p', { class: 'pcard__t' });
  const pBars = h('div', { class: 'pcard__meter', 'aria-hidden': 'true' }, Array.from({ length: 28 }, () => h('i')));
  const tNow = h('span', {}, '0:00'), tDur = h('span', {}, '0:30');
  const pPlay = h('button', { type: 'button', class: 'pcard__play', 'aria-label': 'Play' }, icon('play'));
  const rpms = [33, 45, 78].map((r) => h('button', { type: 'button', 'data-rpm': r, 'aria-pressed': String(r === audio.rpm) }, r === 33 ? '33⅓' : String(r)));
  const pitch = h('input', { type: 'range', min: '-8', max: '8', step: '0.5', value: String(audio.pitch), 'aria-label': 'Pitch' });
  const pOut = h('output', {}, audio.pitch.toFixed(1));
  const player = h(
    'div',
    { class: 'pcard glass rplayer' },
    h('div', { class: 'pcard__top' }, pState, h('a', { class: 'pcard__am', href: a.url, target: '_blank', rel: 'noopener' }, 'Apple Music ↗')),
    pNum,
    pName,
    pBars,
    h('div', { class: 'pcard__time' }, tNow, tDur),
    h('div', { class: 'pcard__row' }, pPlay, h('div', { class: 'rpm', role: 'group', 'aria-label': 'Speed' }, rpms)),
    h('label', { class: 'pcard__pitch' }, h('span', {}, 'Pitch'), pitch, pOut),
    h('p', { class: 'rplayer__hint' }, phone() ? 'Tap play, or drag the arm onto the record.' : 'Swing the arm onto the record, or press play. Grab the record to scratch it.')
  );
  pPlay.addEventListener('click', () => deck.toggle());
  rpms.forEach((b) => b.addEventListener('click', () => audio.setRpm(+b.dataset.rpm)));
  pitch.addEventListener('input', () => {
    audio.setPitch(+pitch.value);
    pOut.textContent = (+pitch.value).toFixed(1);
  });
  function paintPlayer(s, mine) {
    const cur = mine ? s.track : a.tracks.findIndex((t) => t.preview);
    const t = a.tracks[Math.max(0, cur)];
    pState.textContent = mine ? (s.loading ? 'Cueing' : s.playing ? 'Playing' : 'Paused') : 'Ready';
    pState.dataset.s = mine ? (s.loading ? 'cue' : s.playing ? 'play' : 'pause') : 'ready';
    if (mine && s.error) pState.textContent = 'Preview unavailable';
    pNum.textContent = `Side ${t?.side || 'A'} · Track ${t?.pos || 'A1'}`;
    pName.textContent = t?.title || '';
    pPlay.replaceChildren(icon(mine && (s.playing || s.loading) ? 'pause' : 'play'));
    rpms.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.rpm === s.rpm)));
    tl.querySelectorAll('[data-i]').forEach((r) => r.classList.toggle('is-on', mine && +r.dataset.i === s.track));
  }

  // ------------------------------------------------ the running order
  const sides = [...new Set(a.tracks.map((t) => t.side))];
  const tl = h(
    'div',
    { class: 'tl' },
    sides.map((s) =>
      h(
        'div',
        { class: 'tl__side' },
        h('h3', {}, `Side ${s}`),
        h(
          'ol',
          {},
          a.tracks
            .filter((t) => t.side === s)
            .map((t) => {
              const row = h(
                'li',
                { 'data-i': t.i, class: t.preview ? '' : 'is-off' },
                h('button', { type: 'button', disabled: !t.preview, 'aria-label': `Play ${t.title}` }, h('span', { class: 'tl__pos' }, t.pos), h('span', { class: 'tl__name' }, t.title), h('span', { class: 'tl__len' }, mmss(t.ms)), h('span', { class: 'tl__ic' }, icon('play')))
              );
              row.firstChild.addEventListener('click', () => {
                deck.play(t.i);
                if (phone()) stage.scrollIntoView({ behavior: 'smooth' });
              });
              return row;
            })
        )
      )
    ),
    h('p', { class: 'tl__note' }, `${a.tracks.filter((t) => t.preview).length} of ${a.tracks.length} songs have a 30-second preview, courtesy of Apple Music.`)
  );

  deck = new Deck(a, { onState: (s, mine) => paintPlayer(s, mine) });
  kill.push(() => deck.destroy());
  deck.sleeve.firstChild.style.viewTransitionName = `cv-${a.id}`;

  const stage = h(
    'section',
    { class: 'rstage', 'data-tone': amb.tone, style: { '--amb': amb.bg } },
    h('div', { class: 'rstage__ghost', 'aria-hidden': 'true' }, h('span', { class: 'fit' }, a.title)),
    h('div', { class: 'rstage__deck' }, deck.el),
    buy,
    player
  );

  // ------------------------------------------------ grades, pressing, the note
  const used = a.offers.filter((o) => o.cond === 'Used');
  const gradeBar = (label, g) => h('div', { class: 'grade' }, h('span', {}, label), h('span', { class: 'grade__bar' }, h('i', { style: { width: `${(GRADE_SCORE[g] / 5) * 100}%` } })), h('b', {}, g), h('small', {}, GRADES[g]));
  const cond = h(
    'div',
    { class: 'rbox' },
    h('h3', {}, 'Condition'),
    used.length
      ? used.map((o) => h('div', { class: 'rbox__copy' }, h('p', { class: 'rbox__kick' }, `${FORMATS[o.fmt].name}, used · ${money(o.price)}`), gradeBar('Record', o.grade.media), gradeBar('Sleeve', o.grade.sleeve), h('p', { class: 'rbox__small' }, o.note)))
      : h('p', {}, 'Every copy we have of this one is new and sealed.'),
    h('a', { class: 'link', href: '/journal/how-to-read-a-grade', 'data-link': true }, 'How we grade', icon('arrow'))
  );
  const spec = (k, v) => h('div', { class: 'spec' }, h('dt', {}, k), h('dd', {}, v));
  const press = h(
    'div',
    { class: 'rbox' },
    h('h3', {}, 'The pressing'),
    h('dl', { class: 'specs' }, spec('Format', a.offers.map((o) => FORMATS[o.fmt].long).filter((x, i, l) => l.indexOf(x) === i).join(', ')), spec('Original label', a.label), spec('Catalogue no.', a.cat), spec('Released', a.year), spec('Speed', '33⅓ rpm'), spec('Running time', `${a.mins} minutes on ${a.discs > 1 ? `${a.discs} discs` : 'one disc'}`), spec('In the runout', `“${a.etch}”`), spec('Rights', a.rights || '—'))
  );
  const note = a.note
    ? h('figure', { class: 'rnote', style: { '--c': STAFF[a.note.by].color } }, h('blockquote', {}, `“${a.note.text}”`), h('figcaption', {}, h('i', {}, STAFF[a.note.by].name[0]), h('span', {}, h('b', {}, STAFF[a.note.by].name), h('small', {}, `${STAFF[a.note.by].role} · picked this one`))))
    : null;

  const related = ALBUMS.filter((x) => x.genre === a.genre && x.id !== a.id).slice(0, 4);
  const more = h(
    'section',
    { class: 'rmore' },
    h('div', { class: 'rmore__head' }, h('h2', {}, `More from the ${genreName(a.genre)} bin`), h('a', { class: 'link', href: `/shop?genre=${a.genre}`, 'data-link': true }, 'The whole bin', icon('arrow'))),
    h('div', { class: 'grid grid--4' }, related.map((r) => card(r, { vt: false })))
  );
  const relCards = [...more.querySelectorAll('.card')];
  kill.push(audio.subscribe((s) => relCards.forEach((c) => c.sync(s))));

  const info = h(
    'section',
    { class: 'rinfo', 'data-tone': 'light' },
    h('div', { class: 'rinfo__left' }, h('h2', { class: 'rinfo__h' }, 'Tracklist'), tl),
    h('div', { class: 'rinfo__right' }, note, cond, press)
  );

  const el = h('div', { class: 'record' }, stage, info, more);
  fit(stage.querySelector('.fit'), { box: stage.querySelector('.rstage__ghost'), max: 520 });
  paintBuy();

  // space plays and pauses
  const key = (e) => {
    if (e.key !== ' ' || e.target.closest('input, textarea, select, button, a, [contenteditable]')) return;
    e.preventDefault();
    deck.toggle();
  };
  addEventListener('keydown', key);
  kill.push(() => removeEventListener('keydown', key));

  return {
    el,
    title: `${a.title} by ${a.artist}`,
    mount() {
      setTimeout(() => deck.slide(0.42, 0.9), 250);
      audio.prefetch(a);
      if (reduce()) return;
      gsap.from([buy, player], { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.2 });
      gsap.from(stage.querySelector('.rstage__ghost'), { opacity: 0, duration: 1.4, delay: 0.3 });
    },
    destroy() {
      kill.forEach((f) => f());
    },
  };
}
