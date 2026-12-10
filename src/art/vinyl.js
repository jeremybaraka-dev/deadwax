// A record, drawn: micro-grooves with the gaps between songs where they really fall, a glossy
// lead-in and run-out, the matrix scratched into the deadwax, and the cover printed on the label.
// The light (sheen) is a separate layer that stays still while the disc turns, as it does in life.
import { art } from '../data/catalog.js';

const cache = new Map();
const imgs = new Map();

export function coverImage(album, s = 300) {
  const key = album.id + s;
  if (!imgs.has(key)) {
    imgs.set(
      key,
      new Promise((res, rej) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.decoding = 'async';
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = art(album, s);
      })
    );
  }
  return imgs.get(key);
}

function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k));
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('');
}

function base(g, album, S, side) {
  const c = S / 2, R = c * 0.995;
  const tint = album.vinyl;
  const r = rand([...album.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7));
  g.clearRect(0, 0, S, S);
  g.save();
  g.beginPath();
  g.arc(c, c, R, 0, Math.PI * 2);
  g.clip();
  const body = g.createRadialGradient(c, c, R * 0.3, c, c, R);
  if (tint) {
    body.addColorStop(0, shade(tint, 0.08));
    body.addColorStop(1, shade(tint, -0.3));
  } else {
    body.addColorStop(0, '#161616');
    body.addColorStop(1, '#070707');
  }
  g.fillStyle = body;
  g.fillRect(0, 0, S, S);

  // where the songs sit on this side
  const sideTracks = album.tracks.filter((t) => t.side === side);
  const total = sideTracks.reduce((a, t) => a + t.ms, 0) || 1;
  const rOut = R * 0.962, rIn = R * 0.405;
  const gaps = [];
  let acc = 0;
  sideTracks.forEach((t, i) => {
    if (i) gaps.push(rOut - (rOut - rIn) * (acc / total));
    acc += t.ms;
  });
  const step = Math.max(0.6, S / 850);
  for (let rr = rOut; rr > rIn; rr -= step) {
    const inGap = gaps.some((gp) => Math.abs(gp - rr) < R * 0.0065);
    const a = inGap ? 0.01 : (tint ? 0.05 : 0.034) + r() * (tint ? 0.06 : 0.05);
    g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    g.lineWidth = step * 0.55;
    g.beginPath();
    g.arc(c, c, rr, 0, Math.PI * 2);
    g.stroke();
    if (!inGap && r() < 0.2) {
      g.strokeStyle = `rgba(0,0,0,${(0.16 + r() * 0.2).toFixed(2)})`;
      g.beginPath();
      g.arc(c, c, rr - step * 0.5, 0, Math.PI * 2);
      g.stroke();
    }
  }
  for (const gp of gaps) {
    g.strokeStyle = tint ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.075)';
    g.lineWidth = R * 0.008;
    g.beginPath();
    g.arc(c, c, gp, 0, Math.PI * 2);
    g.stroke();
  }
  // lead-in rim and the bevelled edge
  g.strokeStyle = tint ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.09)';
  g.lineWidth = R * 0.03;
  g.beginPath();
  g.arc(c, c, R * 0.982, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.26)';
  g.lineWidth = Math.max(1, S / 500);
  g.beginPath();
  g.arc(c, c, R - g.lineWidth, 0, Math.PI * 2);
  g.stroke();
  // the deadwax, with the matrix scratched in
  const dw = g.createRadialGradient(c, c, R * 0.335, c, c, rIn);
  dw.addColorStop(0, tint ? shade(tint, -0.12) : '#111');
  dw.addColorStop(1, tint ? shade(tint, -0.02) : '#0b0b0b');
  g.fillStyle = dw;
  g.beginPath();
  g.arc(c, c, rIn, 0, Math.PI * 2);
  g.fill();
  const matrix = `${album.cat}-${side}1   ·   DW   ·   ${(album.etch || 'dig deeper').toUpperCase()}`;
  g.fillStyle = tint ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.25)';
  g.font = `${Math.max(7, S * 0.0135)}px "Space Mono", monospace`;
  const rr = R * 0.372;
  let ang = -Math.PI * 0.9;
  for (const ch of matrix) {
    const w = g.measureText(ch).width;
    g.save();
    g.translate(c + Math.cos(ang) * rr, c + Math.sin(ang) * rr);
    g.rotate(ang + Math.PI / 2);
    g.fillText(ch, 0, 0);
    g.restore();
    ang += (w + S * 0.0012) / rr;
  }
  g.restore();
}

function label(g, album, S, img) {
  const c = S / 2, R = c * 0.995, L = R * 0.332;
  g.save();
  g.beginPath();
  g.arc(c, c, L, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = album.palette.dom;
  g.fillRect(c - L, c - L, L * 2, L * 2);
  if (img) g.drawImage(img, c - L, c - L, L * 2, L * 2);
  const v = g.createRadialGradient(c, c, L * 0.72, c, c, L);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.3)');
  g.fillStyle = v;
  g.fillRect(c - L, c - L, L * 2, L * 2);
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = Math.max(1, S / 400);
  g.beginPath();
  g.arc(c, c, L, 0, Math.PI * 2);
  g.stroke();
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.arc(c, c, R * 0.024, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.32)';
  g.lineWidth = Math.max(1, S / 600);
  g.beginPath();
  g.arc(c, c, R * 0.024 + g.lineWidth, 0, Math.PI * 2);
  g.stroke();
}

// paints the record onto a canvas the size of its box; draws the label once the cover arrives
export function paintDisc(canvas, album, { side = 'A' } = {}) {
  const box = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const S = Math.max(64, Math.min(1400, Math.round((box.width || 300) * dpr)));
  const key = `${album.id}:${side}:${S}`;
  canvas.width = canvas.height = S;
  canvas.dataset.key = key;
  const g = canvas.getContext('2d');
  const hit = cache.get(key);
  if (hit) {
    g.drawImage(hit.canvas, 0, 0);
    if (hit.done) return;
  }
  const entry = hit || { canvas: document.createElement('canvas'), done: false };
  if (!hit) {
    const off = entry.canvas;
    off.width = off.height = S;
    const og = off.getContext('2d');
    base(og, album, S, side);
    label(og, album, S, null);
    g.drawImage(off, 0, 0);
    cache.set(key, entry);
    if (cache.size > 48) cache.delete(cache.keys().next().value);
    coverImage(album, S > 560 ? 600 : 300)
      .then((im) => label(og, album, S, im))
      .catch(() => {})
      .finally(() => {
        entry.done = true;
        entry.waiters?.forEach((f) => f());
      });
  }
  (entry.waiters ||= []).push(() => {
    if (canvas.dataset.key !== key) return;
    g.clearRect(0, 0, S, S);
    g.drawImage(entry.canvas, 0, 0);
  });
}

// <div class="vinyl"> with the turning disc and the still light on top
export function vinyl(album, { cls = '', side = 'A' } = {}) {
  const el = document.createElement('div');
  el.className = `vinyl ${cls}`;
  const cv = document.createElement('canvas');
  cv.className = 'vinyl__disc';
  const sheen = document.createElement('i');
  sheen.className = 'vinyl__sheen';
  el.append(cv, sheen);
  el.album = album;
  el.paint = (a = el.album, s = side) => {
    el.album = a;
    el.classList.toggle('vinyl--colour', !!a.vinyl);
    paintDisc(cv, a, { side: s });
  };
  el.disc = cv;
  return el;
}
