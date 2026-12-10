// Home. One walk through the shop: the record of the week on the poster outside, the promise
// (every record plays), what came in on Thursday, the booth itself, who we are, the back room,
// the plastic wall, and the counter where we buy your records.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { h, icon, cover, fit, lines, onNear, visible, reduce, phone, clamp, day, time } from '../ui/kit.js';
import { ALBUMS, BY_ID, NEW_IN, MOST_PLAYED, GENRES, money, genreName, FORMATS, inkOn, mix, art } from '../data/catalog.js';
import { sessions, ARTICLES, PHOTOS, STAFF, openNow, ADDRESS } from '../data/content.js';
import { audio } from '../audio/engine.js';
import { vinyl } from '../art/vinyl.js';
import { booth } from '../ui/booth.js';
import { splat, tag } from '../ui/street.js';
import { blob } from '../ui/blobs.js';
import { jewel } from '../ui/jewel.js';
import { addToBag } from '../ui/cart.js';
import { CUSTOM, KINDS } from '../data/custom.js';
import { room } from '../ui/room.js';
import { customPic } from '../data/pics.js';

const FEATURED = [
  ['kind-of-blue', '#2a49ff'],
  ['variety', '#ff5aa9'],
  ['mulatu-of-ethiopia', '#ffe03d'],
  ['remain-in-light', '#ff5a1c'],
  ['music-for-nine-post-cards', '#cbc6ff'],
].filter(([id]) => BY_ID[id]);

export function render() {
  const kill = [];
  const el = h('div', { class: 'home' });

  // ================================================================ 1. the listening room
  // The front room of the shop: covers on the wall, the shelf under them, the turntable in the corner.
  const abc = new Intl.Collator();
  const ORDER = [...ALBUMS].sort((a, b) => GENRES.findIndex((g) => g.key === a.genre) - GENRES.findIndex((g) => g.key === b.genre) || abc.compare(a.artist, b.artist));
  const R = room(ORDER, FEATURED[0]?.[0] || ORDER[0].id);
  const hero = R.el;
  el.append(hero);
  kill.push(R.destroy);
  const heroRaf = 0;

  // The hero is drawn first and on its own. Everything below it is built straight after, a section at a
  // time with a breath between, so a slow laptop or phone is never frozen while the shop is put together.
  function* below() {
  // ================================================================ 2. the promise
  // A plain statement, then the words themselves running past, with records slotted between them.
  const RUN = ['whats-going-on', 'illmatic', 'variety', 'zombie', 'unknown-pleasures', 'getz-gilberto', 'blue', 'mezzanine'].map((id) => BY_ID[id]).filter(Boolean);
  const slotRec = (a) => {
    const b = h('button', { type: 'button', class: 'lrun__rec', 'data-id': a.id, 'aria-label': `Play a preview of ${a.title} by ${a.artist}` }, cover(a, { size: 600 }), h('span', { class: 'lrun__play' }, icon('play')));
    b.addEventListener('click', () => audio.toggle(a));
    b.addEventListener('pointerenter', () => audio.prefetch(a));
    return b;
  };
  const runWords = (part) => h('span', { class: 'lrun__set' }, RUN.slice(part * 4, part * 4 + 4).flatMap((a, i) => [h('b', {}, i % 2 ? 'first' : 'listen'), slotRec(a)]));
  const runTrack = h('div', { class: 'lrun__track' }, runWords(0), runWords(1));
  const listen = h(
    'section',
    { class: 'listen', 'data-tone': 'light', 'aria-labelledby': 'listen-h' },
    h(
      'div',
      { class: 'listen__top' },
      h(
        'div',
        { class: 'listen__aside' },
        h('h2', { id: 'listen-h' }, 'Every record plays first'),
        h('p', {}, 'Booth 1 is free. No appointment, no minimum, nobody hovering.'),
        h('a', { class: 'listen__link', href: '/booth', 'data-link': true }, 'Open the booth', icon('arrow'))
      ),
      h(
        'div',
        { class: 'listen__main' },
        h('p', { class: 'listen__say' }, 'From a $6 bargain-bin single to a first pressing, every record in the shop goes on the deck before you pay for it.'),
        h(
          'ul',
          { class: 'listen__marks' },
          [
            ['Graded by ear', 'Goldmine scale'],
            ['Cleaned', 'Vacuum machine'],
            ['Sleeved', 'Japanese poly'],
            ['Previews', 'Apple Music'],
          ].map(([b, s]) => h('li', {}, h('b', {}, b), h('small', {}, s)))
        )
      )
    ),
    h('div', { class: 'lrun', 'aria-label': 'Records to try' }, runTrack)
  );
  el.append(listen);
  const syncRun = (s) =>
    runTrack.querySelectorAll('.lrun__rec').forEach((r) => {
      const on = s.id === r.dataset.id && (s.playing || s.loading);
      r.classList.toggle('is-playing', on);
      r.querySelector('.lrun__play').replaceChildren(icon(on ? 'pause' : 'play'));
    });
  kill.push(audio.subscribe(syncRun));

  yield;
  // ================================================================ 3. the glass case: one-of-one copies
  const newList = CUSTOM;
  const ledgeRow = h('div', { class: 'ledge__row' });
  let ledgeSeen = false;
  const drawLedge = (g) => {
    const items = newList.filter((c) => !g || c.kind === g);
    ledgeRow.replaceChildren(
      ...items.map((c, i) => {
        const a = c.album, K = c.kindInfo;
        const play = h('button', { type: 'button', class: 'ledge__play', 'aria-label': `Play a preview of ${a.title}` }, icon('play'));
        play.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          audio.toggle(a);
        });
        play.addEventListener('pointerenter', () => audio.prefetch(a));
        const k = (i * 37) % 7;
        // a photographed piece: the sleeve and its disc, cut out of the shop photo
        if (c.ready)
          return h(
            'div',
            { class: `ledge__rec case__piece case__rec--${c.kind}`, 'data-id': a.id, style: { '--r': `${(k - 3) * 0.5}deg`, '--y': `${((i * 5) % 3) * 10}px` } },
            h('a', { class: 'case__shot', href: `/record/${a.id}`, 'data-link': true, 'aria-label': `${a.title} by ${a.artist}, Deadwax custom edition` }, h('img', { class: 'case__photo', ...customPic(c.id), fetchpriority: 'low', alt: `${a.title} custom edition: sleeve and disc`, loading: 'lazy', decoding: 'async' }), h('span', { class: 'case__spin', 'aria-hidden': 'true' })),
            h('span', { class: 'bin__sticker' }, money(c.price)),
            h('span', { class: 'case__kind' }, K.name.replace(/s$/, '')),
            play,
            h('p', { class: 'bin__cap' }, h('b', {}, a.title), h('small', {}, `${a.artist} · ${c.note}`))
          );
        // until the photo arrives, the sleeve is a labelled placeholder
        const sleeveArt = c.ready
          ? h('img', { class: 'case__img', ...customPic(c.id), alt: `${a.title}, ${K.name.toLowerCase()} copy`, loading: 'lazy' })
          : h('span', { class: 'case__ph' }, h('i', {}, String(i + 1).padStart(2, '0')), h('b', {}, K.name.replace(/s$/, '')), h('small', {}, 'Photo coming'));
        return h(
          'div',
          { class: `ledge__rec bin__rec case__rec case__rec--${c.kind}`, 'data-id': a.id, style: { '--r': `${(k - 3) * 0.7}deg`, '--y': `${((i * 5) % 3) * 8}px`, '--st': `${(k - 3) * 4}deg`, '--pc': c.colour || K.label, '--vc': c.colour || K.vinyl || '#0d0d0d' } },
          h('span', { class: 'bin__vinyl', 'aria-hidden': 'true' }, h('i')),
          h('a', { class: 'bin__sleeve', href: `/record/${a.id}`, 'data-link': true, 'aria-label': `${a.title} by ${a.artist}, ${K.name.toLowerCase()} copy` }, h('span', { class: 'cv case__sleeve' }, sleeveArt)),
          h('span', { class: 'bin__sticker' }, money(c.price)),
          h('span', { class: 'bin__grade' }, K.name.replace(/s$/, '')),
          play,
          h('p', { class: 'bin__cap' }, h('b', {}, a.title), h('small', {}, `${a.artist} · ${c.note}`))
        );
      })
    );
    ledgeRow.scrollLeft = 0;
    syncLedge(audio.state());
    if (!reduce() && ledgeSeen) gsap.from(ledgeRow.children, { y: 50, opacity: 0, duration: 0.7, ease: 'expo.out', stagger: 0.04, clearProps: 'transform,opacity' });
  };
  const syncLedge = (s) =>
    ledgeRow.querySelectorAll('.ledge__rec').forEach((r) => {
      const on = s.id === r.dataset.id && (s.playing || s.loading);
      r.classList.toggle('is-playing', on);
      r.querySelector('.ledge__play').replaceChildren(icon(on ? 'pause' : 'play'));
    });
  kill.push(audio.subscribe(syncLedge));
  const counts = {};
  newList.forEach((c) => (counts[c.kind] = (counts[c.kind] || 0) + 1));
  const tabs = h(
    'div',
    { class: 'newin__tabs', role: 'tablist' },
    h('button', { type: 'button', role: 'tab', 'aria-selected': 'true', 'data-g': '' }, 'All', h('sup', {}, newList.length)),
    KINDS.filter((k) => counts[k.key]).map((k) => h('button', { type: 'button', role: 'tab', 'aria-selected': 'false', 'data-g': k.key }, k.name, h('sup', {}, counts[k.key])))
  );
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    tabs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    drawLedge(b.dataset.g);
  });
  const scrollBy = (d) => ledgeRow.scrollBy({ left: d * ledgeRow.clientWidth * 0.8, behavior: 'smooth' });
  const top4 = MOST_PLAYED.slice(0, 4);
  const plays = top4.reduce((s, a) => s + a.plays, 0);
  const newin = h(
    'section',
    { class: 'newin', 'data-tone': 'light', 'aria-labelledby': 'newin-h' },
    h('div', { class: 'newin__top' }, h('p', {}, icon('spark'), h('span', {}, h('b', {}, 'The glass case'), h('small', {}, `${newList.length} Deadwax custom editions, behind the counter`))), h('span', { class: 'newin__dots' }, h('i'), h('i'), h('i'))),
    h('div', { class: 'newin__head' }, h('h2', { class: 'newin__title', id: 'newin-h' }, ...lines('Pressed once,', 'in our sleeve')), tabs),
    h('div', { class: 'newin__bar' }, h('b', {}, 'Ask to hold one'), h('span', { class: 'newin__nav' }, h('button', { type: 'button', 'aria-label': 'Scroll back', onclick: () => scrollBy(-1) }, icon('arrowl')), h('span', {}, `${newList.length} pieces`), h('button', { type: 'button', 'aria-label': 'Scroll on', onclick: () => scrollBy(1) }, icon('arrow')))),
    h('div', { class: 'ledge bin' }, ledgeRow),
    h(
      'a',
      { class: 'newin__card', href: '/booth', 'data-link': true },
      h('div', { class: 'newin__cardL' }, h('p', { class: 'newin__chips' }, h('span', {}, 'The booth'), h('span', {}, 'This month')), h('h3', {}, 'Most played', h('br'), h('span', {}, 'in the listening booth')), h('p', { class: 'newin__big' }, h('b', {}, plays), h('sup', {}, 'plays')), h('ol', { class: 'newin__list' }, top4.map((a, i) => h('li', {}, h('i', {}, String(i + 1).padStart(2, '0')), h('span', {}, h('b', {}, a.title), h('small', {}, a.artist)), h('em', {}, `${a.plays} plays`))))),
      h('div', { class: 'newin__grid' }, top4.map((a) => cover(a, { size: 300 })))
    )
  );
  el.append(newin);
  drawLedge('');

  yield;
  // ================================================================ 4. the booth
  const boothHolder = h('div', { class: 'booth-holder' });
  el.append(
    h(
      'div',
      { class: 'booth-wrap' },
      h('div', { class: 'booth-wrap__head' }, h('h2', { class: 'booth-wrap__title' }, 'Booth 1'), h('p', {}, 'Pull a record from the shelf. Swing the arm onto it, or press play. Grab the record to scratch.'), h('a', { class: 'link', href: '/booth', 'data-link': true }, 'Open the booth full screen', icon('arrow'))),
      boothHolder
    )
  );
  onNear(boothHolder, () => {
    const b = booth(BY_ID['whats-going-on'] || ALBUMS[0]);
    boothHolder.append(b.el);
    if (!reduce()) {
      const st = { trigger: boothHolder, start: 'top 65%' };
      gsap.from(b.el.querySelector('.booth__stage'), { y: 40, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: st });
      gsap.from(b.el.querySelector('.tcard'), { x: -50, opacity: 0, duration: 1, delay: 0.15, ease: 'expo.out', scrollTrigger: st });
      gsap.from(b.el.querySelector('.pcard'), { x: 50, opacity: 0, duration: 1, delay: 0.15, ease: 'expo.out', scrollTrigger: st });
    }
    kill.push(b.destroy);
  }, '600px');

  yield;
  // ================================================================ 5. who we are
  const blobs = [
    blob({ seed: 2, points: 9, wobble: 0.08, stretch: [1.25, 0.9], speed: 0.4 }),
    blob({ seed: 5, points: 8, wobble: 0.1, stretch: [1, 1.1], speed: 0.33 }),
    blob({ seed: 9, points: 7, wobble: 0.09, speed: 0.45 }),
    blob({ seed: 13, points: 8, wobble: 0.11, speed: 0.38 }),
    blob({ seed: 17, points: 7, wobble: 0.1, speed: 0.42 }),
    blob({ seed: 21, points: 9, wobble: 0.08, stretch: [1.1, 0.95], speed: 0.36 }),
  ];
  const stat = (b, n, l, cls) => h('div', { class: `about__stat ${cls}` }, b, h('p', {}, h('b', {}, n), h('span', {}, l)));
  const about = h(
    'section',
    { class: 'about', 'data-tone': 'light', 'aria-labelledby': 'about-h' },
    h('div', { class: 'about__bigblob' }, blobs[0]),
    h(
      'div',
      { class: 'about__top' },
      h('h2', { class: 'about__title', id: 'about-h' }, ...lines('What is', 'Deadwax', 'about?')),
      h(
        'div',
        { class: 'about__text' },
        h('p', {}, 'A basement record shop under the red awning on Lantern Row. We buy, clean, grade and sell records, and we play every single one before it goes in the racks.'),
        h('p', {}, 'No algorithm. Four people who listen too much, a booth, and a back room where bands play on Fridays.'),
        h('a', { class: 'link', href: '/visit', 'data-link': true }, 'Our story & how to find us', icon('arrow')),
        h(
          'ul',
          { class: 'about__staff' },
          Object.values(STAFF).map((s) => h('li', { style: { '--c': s.color } }, h('i', {}, s.name[0]), h('span', {}, h('b', {}, s.name), h('small', {}, s.role))))
        )
      )
    ),
    h(
      'div',
      { class: 'about__stats' },
      stat(blobs[2], '37', 'years in the same basement', 'is-a'),
      stat(blobs[3], `${Math.round((ALBUMS.length * 160) / 1000)}k`, 'records in the racks', 'is-b'),
      stat(blobs[4], '4', 'people who listen too much', 'is-c'),
      stat(blobs[5], '0', 'algorithms', 'is-d')
    )
  );
  el.append(about);
  let blobRaf = 0, blobOn = false;
  const blobLoop = (t) => {
    blobRaf = 0;
    if (!blobOn) return;
    blobs.forEach((b) => b.draw(t / 1000));
    blobRaf = requestAnimationFrame(blobLoop);
  };
  kill.push(visible(about, (v) => ((blobOn = v && !reduce()), blobOn && !blobRaf && (blobRaf = requestAnimationFrame(blobLoop)))));
  kill.push(() => cancelAnimationFrame(blobRaf));

  yield;
  // ================================================================ 6. the back room
  const ses = sessions().slice(0, 3);
  const P = PHOTOS.backroom;
  const sp = splat({ w: 640, h: 900, seed: 11, drips: 12, cy: 0.36, size: 0.45 });
  const tg = tag('fri 8pm');
  const giant = h('p', { class: 'sess__giant', 'aria-hidden': 'true' }, h('span', {}, 'Live in the back room · Live in the back room · Live in the back room · '));
  const sess = h(
    'section',
    { class: 'sess', 'data-tone': 'light', 'aria-labelledby': 'sess-h' },
    h('div', { class: 'sess__head' }, h('h2', { class: 'sess__say', id: 'sess-h' }, 'We don’t just', h('br'), 'sell records.', h('br'), h('em', {}, 'We put bands'), h('br'), h('em', {}, 'in the back room.')), h('div', { class: 'sess__side' }, h('p', {}, 'Every Friday at 8 the back room turns into a stage. Thirty-five chairs, one microphone, no cover charge if you buy a record on the way in.'))),
    h('div', { class: 'sess__art' }, sp.el, h('figure', { class: 'sess__painting' }, h('img', { srcset: P.srcset, sizes: P.sizes, src: P.src, alt: P.alt, style: { objectPosition: P.pos }, loading: 'lazy', decoding: 'async' })), tg),
    giant,
    h(
      'ol',
      { class: 'sess__list' },
      ses.map((s) =>
        h(
          'li',
          {},
          h('a', { href: `/sessions#${s.id}`, 'data-link': true }, h('span', { class: 'sess__date' }, h('b', {}, s.at.getDate()), h('small', {}, s.at.toLocaleDateString('en-GB', { month: 'short' }), h('br'), day(s.at).split(' ')[0])), h('span', { class: 'sess__what' }, h('small', {}, `${s.kind} · ${time(s.at)}`), h('b', {}, s.title), h('span', {}, s.who)), h('span', { class: 'sess__seats' }, s.cap - s.taken <= 5 ? `${s.cap - s.taken} seats left` : `${s.cap - s.taken} seats`), h('span', { class: 'sess__go' }, icon('arrow')))
        )
      )
    ),
    h('a', { class: 'link sess__all', href: '/sessions', 'data-link': true }, 'All sessions & RSVP', icon('arrow'))
  );
  el.append(sess);
  kill.push(visible(sess, (v) => sp.boil(v)));
  kill.push(sp.stop);

  yield;
  // ================================================================ 7. the plastic wall
  const others = [];
  for (const a of ALBUMS) for (const o of a.offers) if (o.fmt === 'CD' || o.fmt === 'MD' || o.fmt === 'MC') others.push([a, o]);
  // the wall leads with the records in custom holders, mixed in with tapes and MiniDiscs
  const LEAD = ['CD illmatic', 'CD sos', 'MC aquemini', 'CD enter-the-wu-tang-36-chambers', 'CD voodoo', 'MD selected-ambient-works-85-92', 'CD blonde', 'CD mezzanine', 'MC chromakopia', 'CD currents', 'MD dummy', 'CD hounds-of-love', 'CD dummy'];
  const rank = ([a, o]) => { const i = LEAD.indexOf(`${o.fmt} ${a.id}`); return i < 0 ? 99 : i; };
  others.sort((p, q) => rank(p) - rank(q));
  const nOf = (f) => others.filter(([, o]) => o.fmt === f).length;
  const wall = h('div', { class: 'fmts__grid' });
  const drawWall = (f) => {
    wall.replaceChildren(...others.filter(([, o]) => !f || o.fmt === f).slice(0, phone() ? 8 : 12).map(([a, o]) => jewel(a, o)));
    if (!reduce()) gsap.from(wall.children, { y: 30, opacity: 0, duration: 0.6, stagger: 0.03, ease: 'expo.out' });
  };
  const fchips = h(
    'div',
    { class: 'fmts__chips', role: 'tablist' },
    [['', 'Everything', others.length], ['CD', 'CDs', nOf('CD')], ['MC', 'Tapes', nOf('MC')], ['MD', 'MiniDiscs', nOf('MD')]].map(([k, n, c], i) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === 0), 'data-f': k }, n, h('sup', {}, c)))
  );
  fchips.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    fchips.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    drawWall(b.dataset.f);
  });
  const fmts = h(
    'section',
    { class: 'fmts', 'data-tone': 'dark', 'aria-labelledby': 'fmts-h' },
    h('div', { class: 'fmts__head' }, h('h2', { id: 'fmts-h' }, 'Not just vinyl'), h('p', {}, 'CDs at nine dollars, tapes in coloured shells and a drawer of MiniDiscs. Every disc polished and tested on the counter player.')),
    fchips,
    wall,
    h('a', { class: 'link fmts__all', href: '/shop?format=CD', 'data-link': true }, 'Shop the CD wall', icon('arrow'))
  );
  el.append(fmts);
  onNear(fmts, () => drawWall(''));

  yield;
  // ================================================================ 8. the counter: we buy records
  el.append(
    h(
      'section',
      { class: 'sellb', 'data-tone': 'light', 'aria-labelledby': 'sellb-h' },
      h('p', { class: 'sellb__run', 'aria-hidden': 'true' }, h('span', { class: 'sellb__track' }, h('span', {}, h('b', {}, 'We buy records'), h('i', {}, '✺'), h('em', {}, 'Cash on the spot'), h('i', {}, '✺'), h('b', {}, 'Vinyl · CDs · Tapes'), h('i', {}, '✺'), h('em', {}, 'Whole collections'), h('i', {}, '✺')), h('span', {}, h('b', {}, 'We buy records'), h('i', {}, '✺'), h('em', {}, 'Cash on the spot'), h('i', {}, '✺'), h('b', {}, 'Vinyl · CDs · Tapes'), h('i', {}, '✺'), h('em', {}, 'Whole collections'), h('i', {}, '✺')))),
      h('div', { class: 'sellb__row' }, h('h2', { id: 'sellb-h' }, 'Bring your boxes.', h('br'), 'We pay on the spot.'), h('p', {}, 'Cash, or twenty percent more in shop credit. Under fifty records? No appointment, just come in.'), h('a', { class: 'btn btn--ink', href: '/sell', 'data-link': true }, 'Get an offer in two minutes', icon('arrow')))
    )
  );

  yield;
  // ================================================================ 9. the journal
  el.append(
    h(
      'section',
      { class: 'jrnl', 'data-tone': 'light', 'aria-labelledby': 'jrnl-h' },
      h('div', { class: 'jrnl__head' }, h('h2', { id: 'jrnl-h' }, 'From the journal'), h('a', { class: 'link', href: '/journal', 'data-link': true }, 'All stories', icon('arrow'))),
      h('div', { class: 'jrnl__grid' }, ARTICLES.slice(0, 3).map((a) => jcard(a)))
    )
  );

  // ================================================================ motion
    yield;
    if (reduce()) return;
    // ---- the promise: the sentence arrives word by word, the words outside run past with the scroll
    const say = listen.querySelector('.listen__say');
    say.replaceChildren(...say.textContent.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : h('span', { class: 'w' }, w))));
    gsap.from(say.querySelectorAll('.w'), { yPercent: 70, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.022, scrollTrigger: { trigger: say, start: 'top 82%' } });
    gsap.from(listen.querySelectorAll('.listen__aside > *, .listen__marks li'), { y: 24, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: listen, start: 'top 70%' } });
    gsap.fromTo(runTrack, { xPercent: 0 }, { xPercent: -28, ease: 'none', scrollTrigger: { trigger: listen.querySelector('.lrun'), start: 'top bottom', end: 'bottom top', scrub: 0.6 } });

    yield;
    // ---- Thursday's drop: the lavender counter opens out to full width, then the records are dealt onto it
    gsap.fromTo(newin, { clipPath: 'inset(0% 4% 0% 4% round 48px 48px 0 0)' }, { clipPath: 'inset(0% 0% 0% 0% round 40px 40px 0 0)', ease: 'none', scrollTrigger: { trigger: newin, start: 'top bottom', end: 'top 25%', scrub: true } });
    gsap.from(ledgeRow.children, { x: 140, rotate: 5, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity', scrollTrigger: { trigger: ledgeRow, start: 'top 85%', onEnter: () => (ledgeSeen = true) } });
    gsap.from(newin.querySelector('.newin__card'), { y: 70, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: newin.querySelector('.newin__card'), start: 'top 88%' } });
    gsap.from(newin.querySelectorAll('.newin__grid .cv'), { scale: 0.85, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: newin.querySelector('.newin__card'), start: 'top 75%' } });

    yield;
    // ---- the booth heading, the formats wall, the counter
    gsap.from(el.querySelectorAll('.booth-wrap__head > *'), { y: 20, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.booth-wrap', start: 'top 75%' } });
    gsap.from(el.querySelectorAll('.about__text > *'), { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.about__text', start: 'top 85%' } });
    gsap.from(el.querySelectorAll('.fmts__head > *, .fmts__chips'), { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.fmts', start: 'top 75%' } });
    gsap.from(el.querySelector('.sellb__row'), { '--rule': 0, duration: 1.2, ease: 'expo.inOut', scrollTrigger: { trigger: '.sellb__row', start: 'top 90%' } });
    gsap.from(el.querySelectorAll('.sellb__row > *'), { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.2, scrollTrigger: { trigger: '.sellb__row', start: 'top 90%' } });

    yield;

    // titles rise into place
    el.querySelectorAll('.newin__title, .about__title').forEach((t) =>
      gsap.from(t.querySelectorAll('.ln > span'), { yPercent: 105, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: t, start: 'top 85%' } })
    );
    // the paint runs down the wall as the back room comes into view
    ScrollTrigger.create({ trigger: sess.querySelector('.sess__art'), start: 'top 85%', end: 'bottom 40%', scrub: 0.4, onUpdate: (st) => (sp.grow(st.progress), tg.grow(st.progress)) });
    gsap.from(sess.querySelector('.sess__painting'), { y: 80, rotate: 4, opacity: 0, duration: 0.6, ease: 'steps(6)', scrollTrigger: { trigger: sess.querySelector('.sess__art'), start: 'top 75%' } });
    gsap.fromTo(giant.firstChild, { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: giant, start: 'top bottom', end: 'bottom top', scrub: true } });

    el.querySelectorAll('.about__stat').forEach((s, i) => gsap.from(s, { scale: 0.4, opacity: 0, duration: 0.5, ease: 'steps(5)', delay: i * 0.08, scrollTrigger: { trigger: about, start: 'top 60%' } }));
    gsap.from(el.querySelectorAll('.jcard'), { y: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.jrnl__grid', start: 'top 85%' } });
    gsap.from(el.querySelectorAll('.sess__list li'), { y: 30, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.sess__list', start: 'top 88%' } });
  }

  const steps = below();
  let gone = false;
  const grown = () => dispatchEvent(new Event('page-grown'));
  // the first visit builds in steps; coming back to the page builds it in one go, so the scroll position holds
  const first = !window.__roomSeen;
  function mount() {
    window.__roomSeen = true;
    if (!first) while (!steps.next().done);
    else {
      const step = () => {
        if (gone) return;
        if (steps.next().done) grown();
        else setTimeout(step, 0);
      };
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(step, 60)));
    }
    if (reduce()) return;
    // the room fills in like stop-motion: records hung on the wall one by one
    R.intro(first);
    gsap.to(R.flow, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  return {
    el,
    mount,
    destroy() {
      gone = true;
      cancelAnimationFrame(heroRaf);
      kill.forEach((f) => f?.());
    },
  };
}

export function jcard(a) {
  const recs = a.records.map((id) => BY_ID[id]).filter(Boolean);
  return h(
    'a',
    { class: 'jcard', href: `/journal/${a.slug}`, 'data-link': true, style: { '--jc': a.color } },
    h('div', { class: 'jcard__art' }, recs.map((r, i) => h('span', { class: `jcard__cv jcard__cv--${i}` }, cover(r, { size: 300 }))), h('span', { class: 'jcard__kick' }, a.kicker)),
    h('div', { class: 'jcard__text' }, h('h3', {}, a.title), h('p', {}, a.dek), h('small', {}, `${STAFF[a.by]?.name || a.by} · ${a.date} · ${a.mins} min read`))
  );
}
