// What the shop remembers about you, kept in your browser: the bag, saved records,
// the sessions you have a seat at, your orders.
import { BY_ID, offerOf } from './data/catalog.js';

const KEY = 'dw:state:v2';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
};
const S = Object.assign({ bag: [], saved: [], rsvp: [], orders: [], email: '' }, load());
S.bag = S.bag.filter((x) => BY_ID[x.id]);
S.saved = S.saved.filter((id) => BY_ID[id]);
const subs = new Set();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {}
  subs.forEach((f) => f(S));
};
const find = (id, key) => S.bag.find((x) => x.id === id && x.key === key);

export const state = {
  get: () => S,
  on(f) {
    subs.add(f);
    f(S);
    return () => subs.delete(f);
  },
  inBag: (id, key) => (key ? find(id, key) : S.bag.find((x) => x.id === id)),
  add(id, key, qty = 1) {
    const a = BY_ID[id];
    if (!a) return false;
    const o = offerOf(a, key);
    const cur = find(id, o.key);
    if (cur) {
      if (cur.qty >= o.stock) return false;
      cur.qty += qty;
    } else S.bag.push({ id, key: o.key, qty });
    save();
    return true;
  },
  setQty(id, key, qty) {
    const cur = find(id, key);
    if (!cur) return;
    cur.qty = Math.max(1, Math.min(offerOf(BY_ID[id], key).stock, qty));
    save();
  },
  remove(id, key) {
    S.bag = S.bag.filter((x) => !(x.id === id && x.key === key));
    save();
  },
  isSaved: (id) => S.saved.includes(id),
  toggleSave(id) {
    S.saved = S.saved.includes(id) ? S.saved.filter((x) => x !== id) : [id, ...S.saved];
    save();
    return S.saved.includes(id);
  },
  bagCount: () => S.bag.reduce((a, x) => a + x.qty, 0),
  bagTotal: () => S.bag.reduce((a, x) => a + offerOf(BY_ID[x.id], x.key).price * x.qty, 0),
  hasRsvp: (id) => S.rsvp.includes(id),
  toggleRsvp(id) {
    S.rsvp = S.rsvp.includes(id) ? S.rsvp.filter((x) => x !== id) : [...S.rsvp, id];
    save();
    return S.rsvp.includes(id);
  },
  setEmail(e) {
    S.email = e;
    save();
  },
  placeOrder(order) {
    S.orders.unshift(order);
    S.bag = [];
    save();
  },
};
