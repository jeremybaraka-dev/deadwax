// The counter. Your bag, how you want it (collect in the shop, or posted), who you are, and the
// receipt the till prints. We never take card details on the site: you pay when you collect, or
// by a payment link we email before anything ships.
import { gsap } from 'gsap';
import { h, icon, cover, fit, reduce, toast } from '../ui/kit.js';
import { BY_ID, money, offerOf, offerLine, FORMATS, rng } from '../data/catalog.js';
import { ADDRESS, openNow } from '../data/content.js';
import { state } from '../state.js';
import { card } from './shop.js';
import { audio } from '../audio/engine.js';

const SHIP = 6;
const FREE_FROM = 80;

export function renderBag() {
  const el = h('div', { class: 'bagpage' });
  let method = 'pickup';
  const form = {};
  const unsub = state.on(() => draw());

  function lines() {
    return state.get().bag.map((x) => {
      const a = BY_ID[x.id], o = offerOf(a, x.key);
      return h(
        'div',
        { class: 'bagline' },
        h('a', { href: `/record/${a.id}`, 'data-link': true, class: 'bagline__cv' }, cover(a, { size: 300 })),
        h(
          'div',
          { class: 'bagline__txt' },
          h('a', { href: `/record/${a.id}`, 'data-link': true }, h('b', {}, a.title)),
          h('span', {}, `${a.artist} · ${a.year}`),
          h('small', {}, offerLine(o), o.note ? ` · ${o.note}` : ''),
          h('div', { class: 'bagline__ctl' }, h('span', { class: 'qty' }, h('button', { type: 'button', 'aria-label': 'One fewer', onclick: () => state.setQty(a.id, o.key, x.qty - 1) }, '−'), h('span', {}, x.qty), h('button', { type: 'button', 'aria-label': 'One more', onclick: () => (x.qty >= o.stock ? toast('That is every copy we have.') : state.setQty(a.id, o.key, x.qty + 1)) }, '+')), h('button', { type: 'button', class: 'rm', onclick: () => state.remove(a.id, o.key) }, 'Remove'))
        ),
        h('b', { class: 'bagline__p' }, money(o.price * x.qty))
      );
    });
  }

  function field(name, label, attrs = {}) {
    const input = h('input', { name, id: `f-${name}`, value: form[name] || '', ...attrs });
    input.addEventListener('input', () => (form[name] = input.value));
    return h('label', { class: 'field' }, h('span', {}, label), input);
  }

  function draw() {
    const S = state.get();
    const n = state.bagCount();
    const head = h('header', { class: 'phead' }, h('h1', { class: 'phead__word' }, h('span', { class: 'fit' }, 'Your bag')), h('div', { class: 'phead__row' }, h('p', {}, n ? `${n} record${n > 1 ? 's' : ''}, waiting at the counter.` : 'Nothing at the counter yet.'), h('a', { class: 'link', href: '/shop', 'data-link': true }, 'Keep digging', icon('arrow'))));
    if (!n) {
      const saved = S.saved.map((id) => BY_ID[id]).filter(Boolean).slice(0, 4);
      el.replaceChildren(
        head,
        h('section', { class: 'bagempty' }, h('p', {}, 'Pull something from the shelf. Every record plays before you buy it, and if you are not sure, we hold it for 48 hours.'), h('a', { class: 'btn', href: '/shop', 'data-link': true }, 'Go to the shop', icon('arrow')), saved.length ? h('div', {}, h('h2', { class: 'bagempty__h' }, 'You saved these'), h('div', { class: 'grid grid--4' }, saved.map((a) => card(a, { vt: false })))) : null)
      );
      fit(el.querySelector('.fit'), { box: head, max: 220 });
      return;
    }
    const sub = state.bagTotal();
    const ship = method === 'ship' ? (sub >= FREE_FROM ? 0 : SHIP) : 0;
    const choose = (m, title, small, price) =>
      h(
        'button',
        { type: 'button', class: 'method', role: 'radio', 'aria-checked': String(method === m), onclick: () => ((method = m), draw()) },
        h('span', { class: 'method__dot' }),
        h('span', {}, h('b', {}, title), h('small', {}, small)),
        h('b', {}, price)
      );
    const checkout = h(
      'form',
      { class: 'checkout', novalidate: true },
      h('h2', {}, 'How do you want it?'),
      h('div', { class: 'methods', role: 'radiogroup', 'aria-label': 'Delivery' }, choose('pickup', 'Collect in the shop', `Ready in two hours at ${ADDRESS.line1}. We hold it 48 hours.`, 'Free'), choose('ship', 'Post it to me', `Tracked, in a proper record mailer. Free from ${money(FREE_FROM)}.`, sub >= FREE_FROM ? 'Free' : money(SHIP))),
      h('h2', {}, 'Who is it for?'),
      h('div', { class: 'fields' }, field('name', 'Your name', { autocomplete: 'name', required: true }), field('email', 'Email', { type: 'email', autocomplete: 'email', required: true }), field('phone', 'Phone (for the pickup text)', { type: 'tel', autocomplete: 'tel' })),
      method === 'ship' ? h('div', { class: 'fields' }, field('street', 'Street and number', { autocomplete: 'street-address', required: true }), field('city', 'Town or city', { autocomplete: 'address-level2', required: true }), field('zip', 'Postcode', { autocomplete: 'postal-code', required: true })) : null,
      h('p', { class: 'checkout__pay' }, icon('check'), h('span', {}, method === 'pickup' ? 'You pay at the counter when you collect, by card or cash. Nothing to pay now.' : 'We check every record once more, then email you a secure payment link before it ships. Nothing to pay now.')),
      h('div', { class: 'checkout__sum' }, h('p', {}, h('span', {}, 'Records'), h('span', {}, money(sub))), h('p', {}, h('span', {}, method === 'ship' ? 'Postage' : 'Collection'), h('span', {}, ship ? money(ship) : 'Free')), h('p', { class: 'checkout__total' }, h('span', {}, 'Total'), h('b', {}, money(sub + ship)))),
      h('button', { type: 'submit', class: 'btn btn--acid checkout__go' }, method === 'pickup' ? 'Reserve for pickup' : 'Place the order', icon('arrow'))
    );
    checkout.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = [...checkout.querySelectorAll('input[required]')].find((i) => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value.trim())));
      if (bad) {
        bad.focus();
        bad.closest('.field').classList.add('is-bad');
        setTimeout(() => bad.closest('.field')?.classList.remove('is-bad'), 1600);
        return toast(bad.type === 'email' ? 'That email address does not look right.' : 'We need that one to hold your records.');
      }
      place(sub, ship);
    });
    el.replaceChildren(head, h('section', { class: 'bagwrap' }, h('div', { class: 'baglines' }, lines()), checkout));
    fit(el.querySelector('.fit'), { box: head, max: 220 });
  }

  function place(sub, ship) {
    const S = state.get();
    const no = `DW-${String(Math.floor(rng(Date.now())() * 900000) + 100000)}`;
    const items = S.bag.map((x) => ({ ...x, a: BY_ID[x.id], o: offerOf(BY_ID[x.id], x.key) }));
    state.placeOrder({ no, at: Date.now(), items: S.bag, method, total: sub + ship, name: form.name });
    audio.ensure?.();
    const when = new Date();
    const paper = h(
      'div',
      { class: 'till__paper' },
      h('p', { class: 'till__logo' }, 'DEADWAX'),
      h('p', { class: 'till__c' }, 'Records, mostly.', h('br'), ADDRESS.line1),
      h('p', { class: 'till__c' }, when.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })),
      h('p', { class: 'till__rule' }),
      items.map((x) => h('p', { class: 'till__row' }, h('span', {}, `${x.qty} × ${x.a.title.toUpperCase()}`, h('small', {}, `${x.a.artist} · ${offerLine(x.o)}`)), h('span', {}, money(x.o.price * x.qty)))),
      h('p', { class: 'till__rule' }),
      h('p', { class: 'till__row' }, h('span', {}, method === 'pickup' ? 'COLLECTION' : 'POSTAGE'), h('span', {}, ship ? money(ship) : 'FREE')),
      h('p', { class: 'till__row till__total' }, h('span', {}, 'TOTAL'), h('span', {}, money(sub + ship))),
      h('p', { class: 'till__rule' }),
      h('p', { class: 'till__c' }, method === 'pickup' ? `Ready in two hours. We hold it until ${new Date(Date.now() + 48 * 3600e3).toLocaleDateString('en-GB', { weekday: 'long' })}.` : 'Payment link on its way to your inbox.'),
      h('div', { class: 'till__barcode', 'aria-hidden': 'true' }, Array.from({ length: 46 }, (_, i) => h('i', { style: { width: `${1 + ((i * 7) % 4)}px` } }))),
      h('p', { class: 'till__c' }, no),
      h('p', { class: 'till__c till__thanks' }, 'Thanks for digging.')
    );
    const view = h(
      'section',
      { class: 'done' },
      h('div', { class: 'done__txt' }, h('p', { class: 'cap' }, `Order ${no}`), h('h1', { class: 'done__h' }, method === 'pickup' ? 'It’s behind the counter.' : 'It’s going in the mailer.'), h('p', {}, method === 'pickup' ? `We are pulling your records now. Come by ${ADDRESS.line1} any time in the next 48 hours: ${openNow().text.toLowerCase()}.` : 'We check every record once more on the deck, pack it between boards, and email you a payment link. It ships the day you pay.'), h('div', { class: 'done__btns' }, h('a', { class: 'btn', href: '/shop', 'data-link': true }, 'Keep digging'), h('a', { class: 'btn btn--line', href: '/visit', 'data-link': true }, 'How to find us'))),
      h('div', { class: 'till' }, h('div', { class: 'till__slot' }), paper)
    );
    unsub();
    el.replaceChildren(view);
    scrollTo(0, 0);
    // the till prints in short jerks, like a real one
    if (!reduce()) gsap.fromTo(paper, { clipPath: 'inset(0 0 100% 0)', y: -40 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 2.6, ease: 'steps(22)' });
  }

  draw();
  return { el, title: 'Your bag', destroy: () => unsub() };
}

export function renderSaved() {
  const el = h('div', { class: 'savedpage' });
  let cards = [];
  const unsubA = audio.subscribe((s) => cards.forEach((c) => c.sync(s)));
  const draw = () => {
    const list = state.get().saved.map((id) => BY_ID[id]).filter(Boolean);
    const head = h('header', { class: 'phead' }, h('h1', { class: 'phead__word' }, h('span', { class: 'fit' }, 'Saved')), h('div', { class: 'phead__row' }, h('p', {}, list.length ? `${list.length} record${list.length > 1 ? 's' : ''} you want to think about. They stay here on this device.` : 'Tap the heart on any record to keep it here for later.'), h('a', { class: 'link', href: '/shop', 'data-link': true }, 'Back to the shop', icon('arrow'))));
    cards = list.map((a) => card(a, { vt: false }));
    cards.forEach((c) => c.sync(audio.state()));
    el.replaceChildren(head, list.length ? h('section', { class: 'savedgrid' }, h('div', { class: 'grid' }, cards)) : h('section', { class: 'bagempty' }, h('a', { class: 'btn', href: '/shop', 'data-link': true }, 'Find something to save', icon('arrow'))));
    fit(el.querySelector('.fit'), { box: head, max: 220 });
  };
  const unsub = state.on(draw);
  return {
    el,
    title: 'Saved records',
    destroy() {
      unsub();
      unsubA();
    },
  };
}
