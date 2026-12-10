// The rest of the shop: the journal, the back room's sessions, selling us your records, how to
// find the basement, and the page for a record that skipped.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { h, icon, cover, fit, lines, reduce, toast, day, time, visible, phone } from '../ui/kit.js';
import { BY_ID, ALBUMS, money, GENRES, genreName, lead } from '../data/catalog.js';
import { ARTICLES, STAFF, PAINTINGS, PHOTOS, HOURS, hoursLine, openNow, ADDRESS, sessions } from '../data/content.js';
import { state } from '../state.js';
import { audio } from '../audio/engine.js';
import { splat, tag } from '../ui/street.js';
import { jcard } from './home.js';

const word = (text, max = 360) => {
  const w = h('span', { class: 'fit' }, text);
  return { el: h('h1', { class: 'phead__word' }, w), w, fitIt: (box) => fit(w, { box, max }) };
};

// ================================================================ journal
export function renderJournal() {
  const [first, ...rest] = ARTICLES;
  const t = word('Journal');
  const head = h('header', { class: 'phead' }, t.el, h('div', { class: 'phead__row' }, h('p', {}, 'Stories from behind the counter: how we grade, what the runout says, how to dig without annoying anyone.'), h('span', { class: 'cap mute' }, `${ARTICLES.length} stories`)));
  const recs = first.records.map((id) => BY_ID[id]).filter(Boolean);
  const leadCard = h(
    'a',
    { class: 'jlead', href: `/journal/${first.slug}`, 'data-link': true, style: { '--jc': first.color } },
    h('div', { class: 'jlead__art' }, recs.map((r, i) => h('span', { class: `jlead__cv jlead__cv--${i}` }, cover(r, { size: 600 })))),
    h('div', { class: 'jlead__txt' }, h('p', { class: 'cap' }, `${first.kicker} · ${first.mins} min read`), h('h2', {}, first.title), h('p', {}, first.dek), h('small', {}, `${STAFF[first.by].name} · ${first.date}`), h('span', { class: 'link' }, 'Read it', icon('arrow')))
  );
  const el = h('div', { class: 'journal' }, head, h('section', { class: 'jwrap' }, leadCard, h('div', { class: 'jrnl__grid' }, rest.map((a) => jcard(a)))));
  t.fitIt(head);
  return { el, title: 'Journal' };
}

export function renderArticle({ slug }) {
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) return renderLost();
  const recs = a.records.map((id) => BY_ID[id]).filter(Boolean);
  const by = STAFF[a.by];
  const body = h(
    'div',
    { class: 'art__body' },
    a.body.map(([k, txt], i) => {
      if (k === 'h') return h('h2', {}, txt);
      if (k === 'q') return h('blockquote', {}, txt);
      return h('p', { class: i === 0 ? 'art__lede' : '' }, txt);
    })
  );
  const embeds = recs.map((r) => {
    const t = lead(r);
    const b = h('button', { type: 'button', class: 'embed__play', 'aria-label': `Play ${r.title}` }, icon('play'));
    b.addEventListener('click', () => audio.toggle(r));
    return h('div', { class: 'embed' }, h('a', { href: `/record/${r.id}`, 'data-link': true }, cover(r, { size: 300 })), h('div', {}, h('b', {}, r.title), h('span', {}, `${r.artist} · ${r.year}`), h('small', {}, t ? `Preview: ${t.title}` : '')), b);
  });
  const others = ARTICLES.filter((x) => x.slug !== slug).slice(0, 2);
  const el = h(
    'article',
    { class: 'art' },
    h('header', { class: 'art__head', style: { '--jc': a.color } }, h('p', { class: 'cap' }, h('a', { href: '/journal', 'data-link': true }, 'Journal'), ` / ${a.kicker}`), h('h1', {}, a.title), h('p', { class: 'art__dek' }, a.dek), h('p', { class: 'art__by' }, h('i', { style: { background: by.color } }, by.name[0]), h('span', {}, h('b', {}, by.name), ` · ${by.role} · ${a.date} · ${a.mins} min read`))),
    h('div', { class: 'art__wrap' }, body, h('aside', { class: 'art__side' }, h('p', { class: 'cap mute' }, 'Records in this story'), embeds)),
    h('section', { class: 'jrnl' }, h('div', { class: 'jrnl__head' }, h('h2', {}, 'Keep reading')), h('div', { class: 'jrnl__grid jrnl__grid--2' }, others.map((x) => jcard(x))))
  );
  return { el, title: a.title };
}

// ================================================================ sessions
export function renderSessions() {
  const list = sessions();
  const P = PHOTOS.counter;
  const sp = splat({ w: 640, h: 900, seed: 23, drips: 12, cy: 0.36, size: 0.45, color: '#2a49ff' });
  const tg = tag('every fri', { rotate: -7 });
  const t = word('Sessions');
  const head = h('header', { class: 'phead sesshead' }, t.el);
  const art = h('div', { class: 'sesshead__art' }, sp.el, h('figure', { class: 'sess__painting' }, h('img', { srcset: P.srcset, sizes: P.sizes, src: P.src, alt: P.alt, style: { objectPosition: P.pos }, decoding: 'async' })), tg);
  const rows = list.map((s) => {
    const r = BY_ID[s.record];
    const left = s.cap - s.taken;
    const btn = h('button', { type: 'button', class: 'btn btn--sm' });
    const paint = () => {
      const on = state.hasRsvp(s.id);
      btn.replaceChildren(on ? icon('check') : icon('ticket'), h('span', {}, on ? 'You’re on the list' : left > 0 ? 'Save me a seat' : 'Join the waitlist'));
      btn.classList.toggle('btn--acid', !on);
      bar.style.setProperty('--k', String(Math.min(1, (s.taken + (on ? 1 : 0)) / s.cap)));
      seats.textContent = on ? `${Math.max(0, left - 1)} seats left · yours is saved` : `${left} of ${s.cap} seats left`;
    };
    const bar = h('span', { class: 'seats__bar' });
    const seats = h('span', { class: 'seats__txt' });
    btn.addEventListener('click', () => {
      const on = state.toggleRsvp(s.id);
      paint();
      toast(on ? `Seat saved for ${s.title}, ${day(s.at)} at ${time(s.at)}.` : 'Seat released. Thanks for letting us know.');
    });
    const row = h(
      'article',
      { class: 'srow', id: s.id, style: { '--c': s.color } },
      h('div', { class: 'srow__date' }, h('b', {}, s.at.getDate()), h('span', {}, s.at.toLocaleDateString('en-GB', { month: 'long' }), h('br'), `${s.at.toLocaleDateString('en-GB', { weekday: 'long' })} · ${time(s.at)}`)),
      h('div', { class: 'srow__txt' }, h('p', { class: 'cap' }, s.kind), h('h2', {}, s.title), h('p', {}, s.who), h('div', { class: 'seats' }, bar, seats)),
      r ? h('a', { class: 'srow__rec', href: `/record/${r.id}`, 'data-link': true, 'aria-label': `The record: ${r.title}` }, cover(r, { size: 300 })) : h('span'),
      h('div', { class: 'srow__btn' }, btn)
    );
    paint();
    return row;
  });
  const el = h('div', { class: 'sessions' }, h('section', { class: 'sesstop', 'data-tone': 'light' }, head, h('div', { class: 'sesstop__row' }, h('div', { class: 'sesstop__txt' }, h('p', {}, 'Listening nights, live sets in the back room, workshops and swap meets. Free, but seats are few: save yours.')), art)), h('section', { class: 'slist' }, rows), h('section', { class: 'shost' }, h('h2', {}, 'Play the back room'), h('p', {}, 'Bands, DJs and people with one very good record: the back room is free to book on weeknights. Thirty-five chairs, a PA, the big system and one microphone.'), h('a', { class: 'btn btn--line', href: `mailto:sessions@deadwax.shop?subject=${encodeURIComponent('Playing the back room')}` }, 'Write to us')));
  t.fitIt(head);
  let off = () => {};
  return {
    el,
    title: 'Sessions',
    mount() {
      off = visible(art, (v) => sp.boil(v));
      if (reduce()) return sp.grow(1), tg.grow(1);
      gsap.to({ p: 0 }, { p: 1, duration: 2.2, ease: 'none', delay: 0.4, onUpdate() { sp.grow(this.targets()[0].p); tg.grow(this.targets()[0].p); } });
      gsap.from(art.querySelector('.sess__painting'), { y: 60, rotate: 3, opacity: 0, duration: 0.6, ease: 'steps(6)', delay: 0.1 });
      gsap.from(rows, { y: 40, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.slist', start: 'top 85%' } });
    },
    destroy() {
      off();
      sp.stop();
    },
  };
}

// ================================================================ sell to us
export function renderSell() {
  const f = { count: 40, cond: 'vg', fmt: 'lp', genre: 'jazz' };
  const said = h('div', { class: 'est__say', 'aria-live': 'polite' });
  const SP = PHOTOS.sell;
  const out = h('div', { class: 'est__out' }, h('img', { class: 'est__pic', srcset: SP.srcset, sizes: SP.sizes, src: SP.src, alt: SP.alt, style: { objectPosition: SP.pos }, loading: 'lazy', decoding: 'async' }), said);
  const COND = [['nm', 'Near mint', 1.35], ['vg', 'Played but loved', 1], ['g', 'Well worn', 0.45]];
  const FMTS = [['lp', 'LPs', 1], ['mix', 'LPs & 7"', 0.8], ['cd', 'CDs & tapes', 0.22]];
  const calc = () => {
    const c = COND.find((x) => x[0] === f.cond)[2], m = FMTS.find((x) => x[0] === f.fmt)[2];
    const hot = ['jazz', 'soul', 'afro', 'citypop', 'latin', 'hiphop'].includes(f.genre) ? 1.35 : f.genre === 'classical' ? 0.55 : 1;
    const per = 3.2 * c * m * hot;
    const lo = Math.round((f.count * per * 0.75) / 5) * 5, hi = Math.round((f.count * per * 1.3) / 5) * 5;
    said.replaceChildren(h('p', { class: 'cap' }, 'A rough offer, in cash'), h('p', { class: 'est__big' }, `${money(lo)}–${money(hi)}`), h('p', {}, `Or ${money(Math.round(lo * 1.2))}–${money(Math.round(hi * 1.2))} in shop credit. The real offer depends on the records, and we grade them with you at the counter.`));
  };
  const seg = (key, opts) =>
    h(
      'div',
      { class: 'seg', role: 'radiogroup' },
      opts.map(([v, l]) => {
        const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(f[key] === v), 'data-v': v }, l);
        b.addEventListener('click', () => {
          f[key] = v;
          b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
          calc();
        });
        return b;
      })
    );
  const range = h('input', { type: 'range', min: '5', max: '500', step: '5', value: String(f.count), 'aria-label': 'How many records' });
  const rangeOut = h('b', {}, `${f.count} records`);
  range.addEventListener('input', () => {
    f.count = +range.value;
    rangeOut.textContent = `${f.count} records`;
    calc();
  });
  const genre = h('select', { 'aria-label': 'Mostly which genre' }, GENRES.map((g) => h('option', { value: g.key }, g.name)));
  genre.addEventListener('change', () => ((f.genre = genre.value), calc()));
  const est = h('div', { class: 'est' }, h('div', { class: 'est__in' }, h('label', { class: 'est__q' }, h('span', {}, 'How many?'), rangeOut, range), h('div', { class: 'est__q' }, h('span', {}, 'What are they?'), seg('fmt', FMTS)), h('div', { class: 'est__q' }, h('span', {}, 'What shape are they in?'), seg('cond', COND)), h('label', { class: 'est__q' }, h('span', {}, 'Mostly…'), genre)), out);
  calc();

  const book = h('form', { class: 'book', novalidate: true }, h('h2', {}, 'Over fifty records? Book a visit.'), h('p', {}, 'Tell us roughly what you have and we will call to set a time. For big collections we can come to you.'), h('div', { class: 'fields' }, ...[['name', 'Your name', 'text', 'name'], ['email', 'Email', 'email', 'email'], ['phone', 'Phone', 'tel', 'tel']].map(([n, l, t, ac]) => h('label', { class: 'field' }, h('span', {}, l), h('input', { name: n, type: t, autocomplete: ac, required: n !== 'phone' })))), h('label', { class: 'field field--wide' }, h('span', {}, 'What is in the boxes?'), h('textarea', { name: 'what', rows: '3', placeholder: 'Roughly 300 LPs, mostly jazz and soul, some 7" singles…' })), h('button', { type: 'submit', class: 'btn' }, 'Send it to the counter', icon('arrow')));
  book.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = [...book.querySelectorAll('[required]')].find((i) => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)));
    if (bad) {
      bad.focus();
      return toast('We need a name and an email to call you back.');
    }
    book.replaceChildren(h('h2', {}, 'Got it. We’ll be in touch.'), h('p', {}, 'Someone from the counter will call or email within two working days to set a time. Keep the records upright until then.'));
  });

  const t = word('We buy records', 400);
  const el = h(
    'div',
    { class: 'sell' },
    h('section', { class: 'sellhead', 'data-tone': 'light' }, h('header', { class: 'phead' }, t.el, h('div', { class: 'phead__row' }, h('p', {}, 'Cash on the spot or twenty percent more in shop credit. We grade every record with you at the counter, out loud, so there are no surprises.'), h('a', { class: 'btn btn--ink', href: '#estimate' }, 'Get a rough offer', icon('arrow'))))),
    h('section', { class: 'steps' }, [['01', 'Bring them in', 'Any day we are open. Under fifty records, no appointment.'], ['02', 'We grade together', 'Every record by eye and on the deck, with you watching.'], ['03', 'Cash or credit', 'Paid on the spot, or twenty percent more to spend on the shelf.']].map(([n, tt, d]) => h('div', { class: 'step' }, h('b', {}, n), h('h3', {}, tt), h('p', {}, d)))),
    h('section', { class: 'sellest', id: 'estimate' }, h('h2', {}, 'What are they worth?'), est),
    h('section', { class: 'sellwhat' }, h('div', {}, h('h3', {}, 'We love'), h('ul', {}, ['Jazz, soul, funk and Brazilian records, any era', 'African and Japanese pressings', 'Hip-hop and electronic 12"s', 'Clean original pressings of anything', 'Boxes of 7" singles'].map((x) => h('li', {}, x)))), h('div', {}, h('h3', {}, 'We pass on'), h('ul', {}, ['Records with no sleeves', 'Warped or cracked records', 'Easy listening by the yard', 'Anything that smells of the basement (ours is dry)'].map((x) => h('li', {}, x))))),
    h('section', { class: 'sellbook' }, book)
  );
  t.fitIt(el.querySelector('.phead'));
  return { el, title: 'Sell us your records' };
}

// ================================================================ visit
export function renderVisit() {
  const o = openNow();
  const today = (new Date().getDay() + 6) % 7;
  const t = word('Visit');
  const P = PHOTOS.racks;
  const el = h(
    'div',
    { class: 'visit' },
    h('header', { class: 'phead' }, t.el, h('div', { class: 'phead__row' }, h('p', {}, `${ADDRESS.line1}. ${ADDRESS.line2}. Down the steps, mind your head.`), h('p', { class: 'visit__open' }, h('i', { class: `dot ${o.open ? '' : 'is-off'}` }), o.text))),
    h(
      'section',
      { class: 'vgrid' },
      h('div', { class: 'vcard vcard--map' }, map(), h('p', {}, 'Tram 6 to Lantern Row, or park on Cole Street. The red awning between the bakery and the bike shop.')),
      h('div', { class: 'vcard' }, h('h2', {}, 'Hours'), h('table', { class: 'hours' }, h('tbody', {}, HOURS.map(([d, tt], i) => h('tr', { class: i === today ? 'is-today' : '' }, h('th', {}, d), h('td', {}, tt ? hoursLine(tt) : 'Closed, we are out digging'))))), h('p', { class: 'mute' }, `Phone ${ADDRESS.phone}`)),
      h('figure', { class: 'vcard vcard--art' }, h('img', { srcset: P.srcset, sizes: P.sizes, src: P.src, alt: P.alt, style: { objectPosition: P.pos }, loading: 'lazy', decoding: 'async' }), h('figcaption', {}, 'LPs at hip height, CDs up top. Start anywhere.'))
    ),
    h(
      'section',
      { class: 'vstory' },
      h('h2', {}, ...lines('Thirty-seven years', 'in the same basement.')),
      h('div', { class: 'vstory__txt' }, h('p', {}, 'Deadwax opened in 1987 with four crates and a borrowed turntable. The crates multiplied; the turntable is still here, in Booth 1. Today four of us run the shop, buy collections, grade every record by ear, and play far too much music.'), h('p', {}, 'We named the shop after the deadwax, the smooth ring between the last song and the label, where the people who cut a record leave their notes. It is the part most people never look at. We look at everything.'))
    ),
    h(
      'section',
      { class: 'faq', id: 'faq' },
      h('h2', {}, 'Questions at the counter'),
      [
        ['Do you hold records?', 'Yes. Add it to your bag and choose pickup, or call us. We keep it behind the counter for 48 hours.'],
        ['Can I listen before I buy?', 'Always. Booth 1 is free, no appointment. Online, every record has 30-second previews.'],
        ['Do you ship?', `Yes, tracked, in a proper record mailer between boards. ${money(6)}, free from ${money(80)}. We email a payment link before anything ships; we never take card details on this site.`],
        ['Returns?', 'If a record does not play as graded, bring it back within 30 days with the receipt and we refund it or swap it. Sealed records are returnable unopened.'],
        ['Privacy?', 'Your bag, saved records and seats live in your own browser. If you order, we use your name, email and phone only to get your records to you.'],
        ['Do you buy CDs and tapes?', 'Yes, at fairer prices than you would think. Bring them in with the records.'],
      ].map(([q, aa]) => h('details', {}, h('summary', {}, q), h('p', {}, aa)))
    )
  );
  t.fitIt(el.querySelector('.phead'));
  return { el, title: 'Visit the shop' };
}

function map() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 600 420');
  s.setAttribute('class', 'map');
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', 'Map: the shop is on Lantern Row, between the bakery and the bike shop, near the tram 6 stop');
  s.innerHTML = `
    <rect width="600" height="420" fill="#e7e3da"/>
    <g fill="#d8d2c5">${[[20, 20, 150, 120], [200, 20, 170, 120], [400, 20, 180, 90], [20, 190, 150, 210], [200, 190, 120, 90], [350, 160, 230, 120], [200, 320, 380, 80]].map(([x, y, w, hh]) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="4"/>`).join('')}</g>
    <path d="M0 160 H600" stroke="#fff" stroke-width="26"/>
    <path d="M185 0 V420" stroke="#fff" stroke-width="22"/>
    <path d="M335 140 V300 H600" stroke="#fff" stroke-width="16" fill="none"/>
    <path d="M0 160 H600" stroke="#e8412c" stroke-width="2.5" stroke-dasharray="10 8"/>
    <text x="20" y="152" font-family="Space Mono, monospace" font-size="11" fill="#6c675e">LANTERN ROW · TRAM 6</text>
    <text x="194" y="410" font-family="Space Mono, monospace" font-size="11" fill="#6c675e" transform="rotate(-90 194 410)">COLE STREET</text>
    <g transform="translate(262 176)">
      <rect x="-48" y="-18" width="96" height="34" rx="17" fill="#0e0e0d"/>
      <text x="0" y="4" text-anchor="middle" font-family="Anton, sans-serif" font-size="16" fill="#ffe03d" letter-spacing=".5">DEADWAX</text>
      <circle cx="0" cy="28" r="6" fill="#e8412c"/>
    </g>
    <text x="210" y="232" font-family="Archivo, sans-serif" font-size="11" fill="#6c675e">bakery</text>
    <text x="290" y="232" font-family="Archivo, sans-serif" font-size="11" fill="#6c675e">bikes</text>
    <g transform="translate(470 150)"><rect x="-26" y="-12" width="52" height="24" rx="12" fill="#2a49ff"/><text x="0" y="4" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="700" font-size="11" fill="#fff">TRAM 6</text></g>`;
  return s;
}

// ================================================================ lost
export function renderLost() {
  const P = PAINTINGS.singer;
  const el = h(
    'section',
    { class: 'lost', 'data-tone': 'light' },
    h('figure', { class: 'lost__art' }, h('img', { src: P.src, alt: `${P.title} by ${P.artist}` }), h('figcaption', {}, `${P.artist}, ${P.title}, ${P.date}. The Met.`)),
    h('div', { class: 'lost__txt' }, h('p', { class: 'cap' }, 'Error 404'), h('h1', {}, ...lines('This record', 'skipped.')), h('p', {}, 'The page you wanted is not in the racks. Maybe it sold, maybe the link is scratched. Try the shop, or ask the singer.'), h('div', { class: 'lost__btns' }, h('a', { class: 'btn', href: '/shop', 'data-link': true }, 'Go to the shop'), h('a', { class: 'btn btn--line', href: '/', 'data-link': true }, 'Home')))
  );
  return { el, title: 'Record skipped' };
}
