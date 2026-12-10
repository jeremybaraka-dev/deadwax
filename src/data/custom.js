// The glass case: Deadwax custom editions. Each piece points at the album it is a copy of (for the
// preview and the record page). Its photo (sleeve and disc, cut out) lives at public/custom/<id>.webp.
import { BY_ID } from './catalog.js';

export const KINDS = [
  { key: 'picture', name: 'Picture discs', vinyl: '#0d0d0d', label: '#0d0d0d' },
  { key: 'painted', name: 'Hand-painted', vinyl: '#0d0d0d', label: '#ff5a1c' },
  { key: 'colour', name: 'Colour vinyl', vinyl: null, label: '#f1eee8' },
];

export const CUSTOM = [
  { id: 'c01', of: 'blonde', kind: 'painted', note: 'Cover repainted by hand, art pressed into the disc', price: 340, ready: true },
  { id: 'c02', of: 'love-deluxe', kind: 'picture', note: 'Silver-print sleeve, picture disc', price: 260, ready: true },
  { id: 'c03', of: 'workin', kind: 'picture', note: 'Prestige 7166, tinted green, picture disc', price: 220, ready: true },
  { id: 'c04', of: 'sos', kind: 'picture', note: 'The diving board, edge to edge on the disc', price: 290, ready: true },
  { id: 'c05', of: 'sour', kind: 'colour', note: 'Lemon yellow vinyl, cream label', price: 120, colour: '#ecd94a', ready: true },
  { id: 'c06', of: 'heroes-and-villains', kind: 'picture', note: 'Obi strip sleeve, picture disc', price: 240, ready: true },
  { id: 'c07', of: 'currents', kind: 'painted', note: 'Raised paint sleeve, the ball on the disc', price: 310, ready: true },
]
  .map((c) => ({ ...c, album: BY_ID[c.of], kindInfo: KINDS.find((k) => k.key === c.kind) }))
  .filter((c) => c.album);
