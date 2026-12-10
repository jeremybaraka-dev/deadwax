// Street marks for the back-room posters: a spray-paint splat whose drips run down the wall,
// and a marker tag. Both "boil" a little, a few frames a second, like hand-drawn animation.
import { rng } from '../data/catalog.js';

const NS = 'http://www.w3.org/2000/svg';
let n = 0;

export function splat({ w = 600, h = 760, seed = 7, color = '#0e0e0d', drips = 10, cx = 0.5, cy = 0.36, size = 0.34 } = {}) {
  const r = rng(seed);
  const id = `sp${++n}`;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('class', 'splat');
  svg.setAttribute('aria-hidden', 'true');
  const X = w * cx, Y = h * cy, R = Math.min(w, h) * size;
  // the blot: an uneven ring of points with the odd long spike
  const pts = [];
  const N = 64;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    let k = 1 + (r() - 0.5) * 0.16 + Math.sin(t * 3 + seed) * 0.08;
    if (r() < 0.12) k += 0.18 + r() * 0.3;
    pts.push([X + Math.cos(t) * R * k, Y + Math.sin(t) * R * k * 0.92]);
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[(i + 1) % N];
    d += ` Q${p[0].toFixed(1)},${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)},${((p[1] + q[1]) / 2).toFixed(1)}`;
  }
  d += 'Z';
  const runs = [];
  for (let i = 0; i < drips; i++) {
    const t = Math.PI * (0.12 + (0.76 * (i + r() * 0.8)) / drips);
    const x = X + Math.cos(t) * R * (0.55 + r() * 0.35);
    const y0 = Y + Math.sin(t) * R * 0.55;
    const width = 5 + r() * 16;
    const len = (h - y0) * (0.18 + r() * 0.78);
    runs.push({ x, y0, width, len, delay: r() * 0.45, dur: 0.35 + r() * 0.4 });
  }
  const drops = Array.from({ length: 26 }, () => {
    const t = r() * Math.PI * 2, dist = R * (1.08 + r() * 0.55);
    return `<circle cx="${(X + Math.cos(t) * dist).toFixed(1)}" cy="${(Y + Math.sin(t) * dist * 0.9).toFixed(1)}" r="${(1 + r() * 5).toFixed(1)}"/>`;
  }).join('');
  svg.innerHTML = `
    <defs><filter id="${id}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${seed}"/>
      <feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/>
    </filter></defs>
    <g fill="${color}" filter="url(#${id})">
      <path d="${d}"/>
      ${drops}
      <g class="splat__runs">${runs
        .map((q) => `<g><rect x="${(q.x - q.width / 2).toFixed(1)}" y="${q.y0.toFixed(1)}" width="${q.width.toFixed(1)}" height="0" rx="${(q.width / 2).toFixed(1)}"/><circle cx="${q.x.toFixed(1)}" cy="${q.y0.toFixed(1)}" r="${(q.width * 0.62).toFixed(1)}"/></g>`)
        .join('')}</g>
    </g>`;
  const els = [...svg.querySelectorAll('.splat__runs > g')];
  const turb = svg.querySelector('feTurbulence');
  // grow(0..1): how far the paint has run, in stop-motion steps
  function grow(p) {
    const q = Math.round(p * 14) / 14;
    runs.forEach((run, i) => {
      const k = Math.max(0, Math.min(1, (q - run.delay) / run.dur));
      const e = 1 - Math.pow(1 - k, 2.2);
      const L = run.len * e;
      els[i].firstChild.setAttribute('height', L.toFixed(1));
      els[i].lastChild.setAttribute('cy', (run.y0 + L).toFixed(1));
    });
  }
  let boilT = 0;
  function boil(on) {
    clearInterval(boilT);
    if (!on || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let s = 0;
    boilT = setInterval(() => turb.setAttribute('seed', String(seed + (s = (s + 1) % 3))), 170);
  }
  grow(0);
  return { el: svg, grow, boil, stop: () => clearInterval(boilT) };
}

// a marker tag, written on the wall with a couple of drips of its own
export function tag(text, { color = '#ffffff', stroke = '#0e0e0d', rotate = -9 } = {}) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 600 260');
  svg.setAttribute('class', 'tagmark');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <g transform="rotate(${rotate} 300 130)">
      <text x="300" y="150" text-anchor="middle" font-family="'Sedgwick Ave Display', cursive" font-size="150"
        fill="${color}" stroke="${stroke}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${text}</text>
      <g fill="${color}" stroke="${stroke}" stroke-width="3" paint-order="stroke">
        <rect class="tagmark__run" x="214" y="158" width="7" height="0" rx="3.5"/>
        <rect class="tagmark__run" x="356" y="150" width="6" height="0" rx="3"/>
        <rect class="tagmark__run" x="428" y="162" width="8" height="0" rx="4"/>
      </g>
    </g>`;
  const runs = [...svg.querySelectorAll('.tagmark__run')];
  const lens = [70, 42, 96];
  svg.grow = (p) => runs.forEach((r, i) => r.setAttribute('height', (lens[i] * Math.max(0, Math.min(1, p * 1.4 - i * 0.15))).toFixed(1)));
  return svg;
}
