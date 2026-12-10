// The shop's stock. Albums are real (artwork, tracklists and 30-second previews come from
// Apple's iTunes catalogue); what we have of each, in which format, condition and price, is the shop's.
import RAW from './albums.json';
import { NOTES } from './content.js';

const PREVIEW = 'https://audio-ssl.itunes.apple.com/itunes-assets/';
// the preview links are a big file nobody needs until they play something, so they load on their own.
// A track carries a key ("album-id/3"); this turns it into the real address.
let links = null;
export const loadPreviews = () => (links ||= import('./previews.json').then((m) => m.default).catch((e) => ((links = null), Promise.reject(e))));
export async function previewURL(key) {
  const [id, i] = key.split('/');
  return PREVIEW + (await loadPreviews())[id][+i];
}

// small deterministic randomness, so the shop looks the same every visit
export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rng(seed) {
  let a = typeof seed === 'string' ? hash(seed) : seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];

export const GENRES = [
  { key: 'jazz', name: 'Jazz', color: '#2a49ff' },
  { key: 'soul', name: 'Soul & Funk', color: '#ff5a1c' },
  { key: 'hiphop', name: 'Hip-Hop', color: '#0e0e0d' },
  { key: 'electronic', name: 'Electronic', color: '#7b5cff' },
  { key: 'rock', name: 'Rock & Indie', color: '#e23a3a' },
  { key: 'reggae', name: 'Reggae & Dub', color: '#1e9e63' },
  { key: 'afro', name: 'Afrobeat', color: '#f2a516' },
  { key: 'ambient', name: 'Ambient', color: '#9fb7c9' },
  { key: 'classical', name: 'Classical', color: '#8a6d4b' },
  { key: 'citypop', name: 'City Pop & Disco', color: '#ff5aa9' },
  { key: 'latin', name: 'Brazil & Latin', color: '#14a39a' },
];
export const GENRE = Object.fromEntries(GENRES.map((g) => [g.key, g]));

export const FORMATS = {
  LP: { name: 'LP', long: '12" vinyl LP', kind: 'vinyl', rpm: 33 },
  '2LP': { name: '2LP', long: 'Double 12" vinyl', kind: 'vinyl', rpm: 33 },
  '3LP': { name: '3LP', long: 'Triple 12" vinyl', kind: 'vinyl', rpm: 33 },
  CD: { name: 'CD', long: 'Compact disc', kind: 'cd' },
  MC: { name: 'Cassette', long: 'Cassette tape', kind: 'tape' },
  MD: { name: 'MiniDisc', long: 'Pre-recorded MiniDisc', kind: 'md' },
};
export const GRADES = {
  M: 'Mint. Sealed, never played.',
  NM: 'Near Mint. Looks and plays like new.',
  'VG+': 'Very Good Plus. Light signs of a loved life, plays beautifully.',
  VG: 'Very Good. Some surface noise in quiet passages.',
  'G+': 'Good Plus. Crackle throughout, plays without skipping.',
};
export const GRADE_SCORE = { M: 5, NM: 4.5, 'VG+': 3.6, VG: 2.7, 'G+': 1.8 };

// which albums also come in other formats (the CD wall, the tape box, the MiniDisc drawer)
const ALSO = {
  CD: ['illmatic', 'mezzanine', 'ok-computer', 'dummy', 'baduizm', 'the-miseducation-of-lauryn-hill', 'brat', 'sos', 'back-to-black', 'discovery', 'voodoo', 'buena-vista-social-club', 'currents', 'in-colour', 'untrue', 'blonde', 'enter-the-wu-tang-36-chambers', 'hounds-of-love'],
  MC: ['brat', 'igor', 'chromakopia', 'back-to-black', 'nevermind', 'charm', 'hit-me-hard-and-soft', 'aquemini'],
  MD: ['ok-computer', 'mezzanine', 'discovery', 'dummy', 'selected-ambient-works-85-92'],
};
const COLOUR = ['brat', 'sos', 'currents', 'igor', 'charm', 'hit-me-hard-and-soft', 'gnx', 'chromakopia', 'variety', 'music-for-nine-post-cards', 'discovery', 'since-i-left-you', 'blonde', 'super-ape', 'in-colour', 'mulatu-of-ethiopia'];

// what the cutting engineers scratched into the runout
const ETCH = ['dig deeper', 'play it loud', 'side two is better', 'hi mum', 'cut at the back room', 'no skips', 'made with love', 'for whoever looks', 'keep it spinning', 'thanks for listening', 'more bass', 'ok one more take'];

const now = new Date();
const daysAgo = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n);

function sides(tracks, discs) {
  // split the running order into sides of roughly equal length, the way a cutting engineer would
  const total = tracks.reduce((a, t) => a + t.ms, 0);
  const nSides = Math.max(2, discs * 2);
  const target = total / nSides;
  let side = 0, acc = 0;
  const letters = 'ABCDEFGH';
  let n = 0;
  return tracks.map((t, i) => {
    if (acc > 0 && acc + t.ms / 2 > target * (side + 1) && side < nSides - 1) {
      side++;
      n = 0;
    }
    acc += t.ms;
    n++;
    return { ...t, side: letters[side], pos: `${letters[side]}${n}`, i };
  });
}

function build(a, idx) {
  const r = rng(a.id);
  const tracks = a.tr.map(([disc, title, ms, preview], i) => ({ disc, title, ms, preview: preview ? `${a.id}/${i}` : null, n: i + 1 }));
  const total = tracks.reduce((s, t) => s + t.ms, 0);
  const mins = Math.round(total / 60000);
  const discs = mins > 96 ? 3 : mins > 50 ? 2 : 1;
  const vfmt = discs === 3 ? '3LP' : discs === 2 ? '2LP' : 'LP';
  const old = a.y < 1992;
  const offers = [];
  // the vinyl: a new reissue, a used copy, sometimes an original pressing
  const newBase = { LP: 29.99, '2LP': 41.99, '3LP': 56.99 }[vfmt];
  const colour = COLOUR.includes(a.id);
  offers.push({
    fmt: vfmt,
    cond: 'New',
    grade: { media: 'M', sleeve: 'M' },
    price: newBase + Math.round(r() * 5) + (colour ? 4 : 0),
    stock: 1 + Math.floor(r() * 6),
    note: colour ? 'Limited colour pressing' : r() < 0.5 ? '180g reissue' : 'Standard black reissue',
    vinyl: colour ? 'colour' : 'black',
  });
  if (old ? r() < 0.75 : r() < 0.3) {
    const media = pick(r, ['NM', 'VG+', 'VG+', 'VG+', 'VG', 'VG', 'G+']);
    const sleeve = pick(r, ['NM', 'VG+', 'VG+', 'VG', 'VG', 'G+']);
    const first = old && r() < 0.32;
    const base = { NM: 30, 'VG+': 22, VG: 15, 'G+': 9 }[media] * (discs > 1 ? 1.4 : 1);
    offers.push({
      fmt: vfmt,
      cond: 'Used',
      grade: { media, sleeve },
      price: Math.round(first ? base * (3 + r() * 4) : base + r() * 6),
      stock: 1,
      note: first ? `Original ${a.y} pressing` : `Later pressing, ${pick(r, ['cleaned and tested', 'cleaned on the vacuum machine', 'new inner sleeve', 'light ring wear on the cover'])}`,
      first,
      vinyl: 'black',
    });
  }
  if (ALSO.CD.includes(a.id)) offers.push({ fmt: 'CD', cond: r() < 0.6 ? 'Used' : 'New', grade: { media: pick(r, ['NM', 'VG+']), sleeve: pick(r, ['NM', 'VG+', 'VG']) }, price: 0, stock: 1 + Math.floor(r() * 3), note: 'Jewel case, full booklet' });
  if (ALSO.MC.includes(a.id)) offers.push({ fmt: 'MC', cond: 'New', grade: { media: 'M', sleeve: 'M' }, price: 13.99 + Math.round(r() * 2), stock: 1 + Math.floor(r() * 4), note: 'Coloured shell' });
  if (ALSO.MD.includes(a.id)) offers.push({ fmt: 'MD', cond: 'Used', grade: { media: 'NM', sleeve: pick(r, ['NM', 'VG+']) }, price: Math.round(15 + r() * 9), stock: 1, note: 'Pre-recorded, with insert card' });
  for (const o of offers) {
    if (o.fmt === 'CD' && !o.price) o.price = o.cond === 'New' ? 14.99 : Math.round(6 + r() * 5);
    if (o.cond === 'New' && o.price % 1 === 0) o.price -= 0.01;
    o.price = Math.round(o.price * 100) / 100;
    o.key = `${o.fmt}-${o.cond}`.toLowerCase();
  }
  const note = NOTES[a.id];
  const added = daysAgo(idx % 9 === 0 || a.y >= 2024 ? Math.floor(r() * 6) : 7 + Math.floor(r() * 120));
  const tags = [];
  if (now - added < 7 * 864e5) tags.push('New in');
  if (note) tags.push('Staff pick');
  if (offers.some((o) => o.first)) tags.push('Rare');
  if (colour) tags.push('Colour vinyl');
  const [dom, vib, alt, avg, lum] = a.p;
  const vinylColour = colour ? (lum > 0.62 ? alt : vib) : null;
  return {
    id: a.id,
    title: a.t,
    artist: a.a,
    year: a.y,
    genre: a.g,
    rights: a.r,
    label: a.l,
    url: a.u,
    art: a.art,
    explicit: !!a.x,
    palette: { dom, vib, alt, avg, lum },
    tracks: sides(tracks, discs),
    mins,
    discs,
    offers,
    note: note ? { by: note[0], text: note[1] } : null,
    added,
    tags,
    vinyl: vinylColour,
    etch: pick(r, ETCH),
    cat: `${a.l.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'DWX'}-${String(1000 + (hash(a.id) % 9000))}`,
    plays: 40 + (hash(a.id + 'plays') % 260),
    from: Math.min(...offers.map((o) => o.price)),
    stock: offers.reduce((s, o) => s + o.stock, 0),
  };
}

export const ALBUMS = RAW.map(build);
export const BY_ID = Object.fromEntries(ALBUMS.map((a) => [a.id, a]));
export const offerOf = (a, key) => a.offers.find((o) => o.key === key) || a.offers[0];

export const art = (a, s = 600) => a.art.replace(/\{s\}/g, String(s));
export const money = (n) => `$${n % 1 ? n.toFixed(2) : n.toFixed(0)}`;
export const mmss = (ms) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const fmtName = (o) => FORMATS[o.fmt].name;
export const offerLine = (o) => `${FORMATS[o.fmt].name} · ${o.cond === 'New' ? 'New' : `Used ${o.grade.media}/${o.grade.sleeve}`}`;
export const genreName = (k) => GENRE[k]?.name || k;
export const lead = (a) => a.tracks.find((t) => t.preview) || null;

export const NEW_IN = ALBUMS.filter((a) => a.tags.includes('New in')).sort((x, y) => y.added - x.added);
export const PICKS = ALBUMS.filter((a) => a.note);
export const MOST_PLAYED = [...ALBUMS].sort((x, y) => y.plays - x.plays);

// light / dark for text on a colour
export function lumOf(hex) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export const inkOn = (hex) => (lumOf(hex) > 0.36 ? '#0e0e0d' : '#f1eee8');
export function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// search over titles, artists, labels, years and track names
export function searchAlbums(q, limit = 30) {
  const n = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const terms = n(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return ALBUMS.map((a) => {
    const hay = n(`${a.title} ${a.artist} ${a.label} ${a.year} ${genreName(a.genre)}`);
    const trk = n(a.tracks.map((t) => t.title).join(' '));
    let s = 0;
    for (const t of terms) {
      if (n(a.title).startsWith(t) || n(a.artist).startsWith(t)) s += 4;
      else if (hay.includes(t)) s += 2;
      else if (trk.includes(t)) s += 1;
      else return null;
    }
    return { a, s };
  })
    .filter(Boolean)
    .sort((x, y) => y.s - x.s)
    .slice(0, limit)
    .map((x) => x.a);
}
