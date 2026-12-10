// Records you can pick up and throw. They drift in front of and behind a giant word, bump into
// each other softly and bounce off the walls. Tap one and it plays; it breathes with the music.
import { audio } from '../audio/engine.js';
import { h, cover, clamp, reduce, coarse, visible } from './kit.js';

export function toss(stage, albums, { onPlay = null, size = null } = {}) {
  const items = albums.map((a, i) => {
    // every fourth record hides behind the word; the rest float above and below it
    const front = true;
    const el = h('button', { type: 'button', class: `toss ${front ? 'toss--front' : 'toss--back'}`, 'aria-label': `Play a preview of ${a.title} by ${a.artist}` }, cover(a, { size: 300 }), h('span', { class: 'toss__cap' }, h('b', {}, a.title), h('small', {}, a.artist)));
    stage.append(el);
    const r0 = (((i * 47) % 11) / 11 - 0.5) * 12;
    return { a, el, x: 0, y: 0, vx: 0, vy: 0, r: r0, r0, vr: 0, s: 1, size: 0, front, seed: Math.random() * 100, held: false };
  });
  let W = 0, H = 0, raf = 0, on = false, last = performance.now();

  function layout() {
    const r = stage.getBoundingClientRect();
    const first = !W;
    W = r.width;
    H = r.height;
    const base = size ? size(W, H) : clamp(Math.min(W * 0.1, H * 0.27), 70, 190);
    const fronts = items.filter((it) => it.front), backs = items.filter((it) => !it.front);
    const perRow = Math.ceil(fronts.length / 2);
    fronts.forEach((it, k) => {
      const top = k % 2 === 0;
      const col = Math.floor(k / 2);
      const j = ((k * 53) % 7) / 7 - 0.5;
      it.size = base * (0.86 + ((k * 37) % 4) * 0.07);
      const slot = (W - 16) / perRow;
      it.hx = clamp(8 + slot * (col + 0.5) + (top ? -1 : 1) * slot * 0.22 - it.size / 2 + j * slot * 0.12, 0, W - it.size);
      it.hy = top ? 4 + (base - it.size) * 0.5 + j * 6 : H - it.size - 6 - j * 6;
    });
    backs.forEach((it, k) => {
      it.size = base * 0.74;
      it.hx = clamp(((k + 0.5) / backs.length) * W - it.size / 2 + (k % 2 ? 30 : -30), 0, W - it.size);
      it.hy = H / 2 - it.size / 2 + (k % 2 ? -10 : 10);
    });
    items.forEach((it) => {
      it.el.style.width = `${it.size}px`;
      if (first) {
        it.x = it.hx;
        it.y = it.hy;
      }
      it.x = clamp(it.x, 0, W - it.size);
      it.y = clamp(it.y, 0, H - it.size - 4);
    });
  }

  function frame(now) {
    raf = 0;
    if (!on) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const lv = audio.playing ? audio.level() : 0;
    for (const it of items) {
      if (!it.held) {
        // a slow drift, like things floating in still water
        it.vx += Math.sin(t * 0.31 + it.seed) * 6 * dt;
        it.vy += Math.cos(t * 0.27 + it.seed * 1.3) * 6 * dt;
        // a soft pull home, so a thrown record drifts back to its place after a while
        it.vx += (it.hx - it.x) * 0.35 * dt;
        it.vy += (it.hy - it.y) * 0.35 * dt;
        it.vr += (it.r0 - it.r) * 0.4 * dt;
        it.vx *= Math.pow(0.4, dt);
        it.vy *= Math.pow(0.4, dt);
        it.vr *= Math.pow(0.4, dt);
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.r += it.vr * dt;
        if (it.x < 0) (it.x = 0), (it.vx = Math.abs(it.vx) * 0.6);
        if (it.y < 0) (it.y = 0), (it.vy = Math.abs(it.vy) * 0.6);
        if (it.x > W - it.size) (it.x = W - it.size), (it.vx = -Math.abs(it.vx) * 0.6);
        if (it.y > H - it.size - 4) (it.y = H - it.size - 4), (it.vy = -Math.abs(it.vy) * 0.6);
      }
    }
    // soft collisions between records on the same layer
    for (let i = 0; i < items.length; i++)
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.front !== b.front) continue;
        const dx = b.x + b.size / 2 - (a.x + a.size / 2), dy = b.y + b.size / 2 - (a.y + a.size / 2);
        const d = Math.hypot(dx, dy) || 1, min = (a.size + b.size) * 0.46;
        if (d < min) {
          const push = ((min - d) / d) * 0.5;
          if (!a.held) (a.x -= dx * push * 0.5), (a.y -= dy * push * 0.5), (a.vx -= dx * 0.6), (a.vy -= dy * 0.6);
          if (!b.held) (b.x += dx * push * 0.5), (b.y += dy * push * 0.5), (b.vx += dx * 0.6), (b.vy += dy * 0.6);
        }
      }
    for (const it of items) {
      const playing = audio.album?.id === it.a.id && audio.playing;
      const k = playing ? 1.06 + lv * 0.1 : it.held ? 1.08 : 1;
      it.s += (k - it.s) * 0.25;
      it.el.style.transform = `translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0) rotate(${it.r.toFixed(2)}deg) scale(${it.s.toFixed(3)})`;
      it.el.classList.toggle('is-playing', playing || (audio.album?.id === it.a.id && audio.loading));
    }
    raf = requestAnimationFrame(frame);
  }

  // pick up, throw, or tap to play
  items.forEach((it) => {
    let start = null, lastP = null;
    it.el.addEventListener('pointerenter', () => audio.prefetch(it.a));
    it.el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      it.el.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, ox: it.x, oy: it.y, t: performance.now() };
      lastP = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 };
      it.held = true;
      it.el.classList.add('is-held');
    });
    it.el.addEventListener('pointermove', (e) => {
      if (!start) return;
      it.x = start.ox + e.clientX - start.x;
      it.y = start.oy + e.clientY - start.y;
      const now = performance.now(), dt = Math.max(8, now - lastP.t) / 1000;
      lastP.vx = lastP.vx * 0.5 + ((e.clientX - lastP.x) / dt) * 0.5;
      lastP.vy = lastP.vy * 0.5 + ((e.clientY - lastP.y) / dt) * 0.5;
      it.r += (e.clientX - lastP.x) * 0.08;
      lastP.x = e.clientX;
      lastP.y = e.clientY;
      lastP.t = now;
    });
    const up = (e) => {
      if (!start) return;
      const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      it.held = false;
      it.el.classList.remove('is-held');
      if (moved < 6 && performance.now() - start.t < 400) {
        if (audio.album?.id === it.a.id && (audio.playing || audio.loading)) audio.pause();
        else {
          audio.play(it.a);
          onPlay?.(it.a);
        }
      } else {
        it.vx = clamp(lastP.vx, -2400, 2400);
        it.vy = clamp(lastP.vy, -2400, 2400);
        it.vr = clamp(lastP.vx * 0.05, -240, 240);
      }
      start = null;
    };
    it.el.addEventListener('pointerup', up);
    it.el.addEventListener('pointercancel', up);
    it.el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        audio.toggle(it.a);
      }
    });
  });

  const ro = new ResizeObserver(layout);
  ro.observe(stage);
  layout();
  const stopVis = visible(stage, (v) => {
    on = v && !reduce();
    if (on && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    if (!on) items.forEach((it) => (it.el.style.transform = `translate3d(${it.x}px, ${it.y}px, 0) rotate(${it.r}deg)`));
  });
  if (reduce()) items.forEach((it) => (it.el.style.transform = `translate3d(${it.x}px, ${it.y}px, 0) rotate(${it.r}deg)`));
  if (coarse()) stage.classList.add('is-touch');
  return {
    destroy() {
      on = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      stopVis();
    },
  };
}
