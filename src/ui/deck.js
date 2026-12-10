// The deck: the sleeve, the record sliding out of it and a chrome tonearm that really pivots.
// Press play (or swing the arm onto the record yourself) and the needle drops on the lead-in of the
// song you chose; while it plays the arm creeps toward the label. Grab the record to scratch it.
import { audio } from '../audio/engine.js';
import { vinyl } from '../art/vinyl.js';
import { cover, h, clamp, reduce } from './kit.js';

let uid = 0;
const DEG = Math.PI / 180;
const OMEGA = (33.333 / 60) * Math.PI * 2; // rad/s at 33⅓

function armSVG(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '-150 -400 300 1460');
  s.setAttribute('class', 'arm__svg');
  s.innerHTML = `
  <defs>
    <linearGradient id="cx${id}" x1="0" x2="1">
      <stop offset="0" stop-color="#4f545a"/><stop offset=".22" stop-color="#c9cfd5"/><stop offset=".36" stop-color="#ffffff"/>
      <stop offset=".52" stop-color="#9aa2aa"/><stop offset=".78" stop-color="#40454b"/><stop offset="1" stop-color="#a8b0b8"/>
    </linearGradient>
    <linearGradient id="cw${id}" x1="0" x2="1">
      <stop offset="0" stop-color="#2b2e32"/><stop offset=".25" stop-color="#8d949b"/><stop offset=".4" stop-color="#e6eaee"/>
      <stop offset=".6" stop-color="#6f767d"/><stop offset="1" stop-color="#25282b"/>
    </linearGradient>
    <radialGradient id="cr${id}" cx=".38" cy=".34" r=".75">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#c4cad0"/><stop offset=".75" stop-color="#5d6369"/><stop offset="1" stop-color="#2c3034"/>
    </radialGradient>
  </defs>
  <g class="arm__weight">
    <rect x="-34" y="-250" width="68" height="200" rx="10" fill="url(#cx${id})"/>
    <rect x="-78" y="-385" width="156" height="170" rx="24" fill="url(#cw${id})"/>
    <g stroke="rgba(0,0,0,.35)" stroke-width="3">
      <path d="M-78 -360h156M-78 -340h156M-78 -320h156M-78 -300h156M-78 -280h156M-78 -260h156M-78 -240h156"/>
    </g>
    <rect x="-80" y="-232" width="160" height="16" rx="6" fill="#1c1e21"/>
  </g>
  <rect x="-19" y="-40" width="38" height="880" rx="19" fill="url(#cx${id})"/>
  <circle r="66" fill="url(#cr${id})"/>
  <circle r="30" fill="#2a2d31"/>
  <circle r="12" fill="url(#cr${id})"/>
  <g class="arm__head">
    <path d="M-30 800 L30 800 L52 860 L46 1010 L-46 1010 L-52 860 Z" fill="#26282b"/>
    <path d="M-52 860 L52 860" stroke="url(#cx${id})" stroke-width="10"/>
    <rect x="-34" y="905" width="68" height="92" rx="8" fill="#0d0d0d"/>
    <rect x="-34" y="935" width="68" height="9" fill="#e23a3a"/>
    <path d="M46 880 C 110 870, 140 900, 138 960" fill="none" stroke="url(#cx${id})" stroke-width="13" stroke-linecap="round"/>
    <circle cx="0" cy="1000" r="5" fill="#d8dde2"/>
  </g>`;
  return s;
}

function baseSVG(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '-150 -150 300 300');
  s.setAttribute('class', 'arm__base');
  s.innerHTML = `
    <circle r="140" fill="#17181a"/>
    <circle r="132" fill="url(#cr${id})" opacity=".9"/>
    <circle r="104" fill="#1d1f22"/>
    <circle r="96" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/>`;
  return s;
}

function restSVG(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '-60 -60 120 120');
  s.setAttribute('class', 'arm__rest');
  s.innerHTML = `<circle r="50" fill="#17181a"/><circle r="40" fill="url(#cr${id})"/><rect x="-46" y="-12" width="92" height="24" rx="12" fill="#222"/>`;
  return s;
}

export class Deck {
  constructor(album, { onState = null, compact = false } = {}) {
    this.id = ++uid;
    this.album = album;
    this.onState = onState;
    this.compact = compact;
    this.out = 0.12; // how far the record is out of its sleeve (0 in, 1 fully out)
    this.angle = 0; // disc rotation (rad)
    this.omega = 0; // disc speed (rad/s)
    this.armA = 0; // arm angle (deg), 0 parked
    this.armTarget = 0;
    this.lifted = true;
    this.dragArm = false;
    this.dragDisc = null;
    this.dead = false;
    this.build();
    this.unsub = audio.subscribe((s) => this.sync(s));
    this.ro = new ResizeObserver(() => this.layout());
    this.ro.observe(this.el);
    this.tick = this.tick.bind(this);
    this.last = performance.now();
    this.visible = true;
    this.raf = requestAnimationFrame(this.tick);
    // the platter only turns while the deck is on screen
    this.io = new IntersectionObserver(
      ([e]) => {
        this.visible = e.isIntersecting;
        if (this.visible && !this.raf && !this.dead) {
          this.last = performance.now();
          this.raf = requestAnimationFrame(this.tick);
        }
      },
      { rootMargin: '120px' }
    );
    this.io.observe(this.el);
  }

  build() {
    const id = this.id;
    this.sleeve = h('div', { class: 'deck__sleeve' }, cover(this.album, { size: 600, eager: true, wrap: true }));
    this.vinyl = vinyl(this.album, { cls: 'deck__vinyl' });
    this.armEl = h('div', { class: 'arm', 'aria-label': 'Tonearm. Drag it onto the record to play.', role: 'slider', tabindex: '0', 'aria-valuemin': '0', 'aria-valuemax': '100' });
    this.armSvg = armSVG(id);
    this.armEl.append(this.armSvg);
    this.base = baseSVG(id);
    this.rest = restSVG(id);
    this.hit = h('div', { class: 'deck__hit', 'aria-hidden': 'true' });
    this.el = h('div', { class: `deck ${this.compact ? 'deck--compact' : ''}`, 'data-state': 'idle' }, this.vinyl, this.sleeve, this.rest, this.base, this.armEl, this.hit);
    // a hidden svg that carries the gradients for the base and rest
    this.el.prepend(Object.assign(armSVG(id), { style: 'position:absolute;width:0;height:0;overflow:hidden' }));
    this.bindArm();
    this.bindDisc();
    this.sleeve.addEventListener('click', () => this.toggle());
    this.armEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.toggle();
      }
    });
  }

  // ---------------------------------------------------------------- geometry
  layout() {
    const W = this.el.clientWidth, H = this.el.clientHeight;
    if (!W || !H) return;
    // the whole object, counterweight to sleeve, has to fit the box: about 1.27 sleeves tall, 1.98 wide
    const S = Math.min(H / 1.28, W / 2.02);
    const D = S * 0.965;
    const left = (W - S * 1.98) / 2;
    const top = (H - S * 1.272) / 2;
    this.g = { W, H, S, D, R: D / 2, sx: left + S / 2, sy: top + S * 0.772 };
    const g = this.g;
    Object.assign(this.sleeve.style, { width: `${S}px`, height: `${S}px`, left: `${g.sx - S / 2}px`, top: `${g.sy - S / 2}px` });
    Object.assign(this.vinyl.style, { width: `${D}px`, height: `${D}px`, top: `${g.sy - D / 2}px` });
    const R = g.R;
    g.vx = g.sx + 0.56 * S; // centre of the record when out
    g.vy = g.sy;
    g.px = g.vx + R * 1.27;
    g.py = g.vy - R * 0.93;
    g.L = R * 1.75;
    const k = g.L / 1000;
    Object.assign(this.armEl.style, { left: `${g.px}px`, top: `${g.py}px` });
    Object.assign(this.armSvg.style, { width: `${300 * k}px`, height: `${1460 * k}px`, left: `${-150 * k}px`, top: `${-400 * k}px` });
    Object.assign(this.base.style, { width: `${300 * k}px`, height: `${300 * k}px`, left: `${g.px - 150 * k}px`, top: `${g.py - 150 * k}px` });
    Object.assign(this.rest.style, { width: `${120 * k}px`, height: `${120 * k}px`, left: `${g.px - 60 * k}px`, top: `${g.py + g.L * 0.8 - 60 * k}px` });
    Object.assign(this.hit.style, { width: `${D}px`, height: `${D}px`, left: `${g.vx - D / 2}px`, top: `${g.vy - D / 2}px` });
    this.aOuter = this.solve(0.958);
    this.aInner = this.solve(0.43);
    clearTimeout(this.paintT);
    this.paintT = setTimeout(() => this.vinyl.paint(this.album, this.side()), this.painted ? 120 : 0);
    this.painted = true;
    this.place();
  }
  // arm angle (deg) that puts the stylus on radius f·R
  solve(f) {
    const g = this.g, r = f * g.R;
    const dx = g.px - g.vx, dy = g.py - g.vy;
    let lo = 0, hi = 54;
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2, t = m * DEG;
      const x = dx - g.L * Math.sin(t), y = dy + g.L * Math.cos(t);
      if (Math.hypot(x, y) > r) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }
  // the stylus radius (as a fraction of R) for an arm angle
  radiusAt(a) {
    const g = this.g, t = a * DEG;
    return Math.hypot(g.px - g.vx - g.L * Math.sin(t), g.py - g.vy + g.L * Math.cos(t)) / g.R;
  }
  side() {
    return this.album.tracks[Math.max(0, audio.album?.id === this.album.id ? audio.track : 0)]?.side || 'A';
  }
  // where a track sits on its side: outer and inner radius fractions
  band(i) {
    const t = this.album.tracks[i];
    const list = this.album.tracks.filter((x) => x.side === t.side);
    const total = list.reduce((a, x) => a + x.ms, 0);
    let acc = 0;
    for (const x of list) {
      if (x === t) break;
      acc += x.ms;
    }
    const o = 0.962, n = 0.405, span = o - n;
    return [o - span * (acc / total), o - span * ((acc + t.ms) / total)];
  }
  place() {
    const g = this.g;
    if (!g) return;
    const x = g.sx + 0.56 * g.S * this.out;
    this.vinyl.style.left = `${x - g.D / 2}px`;
    this.vinyl.disc.style.transform = `rotate(${this.angle}rad)`;
    this.armEl.style.transform = `rotate(${this.armA}deg)`;
    this.armEl.classList.toggle('is-lifted', this.lifted);
  }

  // ---------------------------------------------------------------- motion
  tick(now) {
    if (this.dead || !this.visible) {
      this.raf = 0;
      return;
    }
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const mine = audio.album?.id === this.album.id;
    const playing = mine && audio.playing && !this.lifted;
    // platter speed eases up and down like a real motor
    const want = this.dragDisc ? this.omega : playing ? OMEGA * audio.baseRate() : 0;
    if (!this.dragDisc) this.omega += (want - this.omega) * (1 - Math.exp(-dt / (playing ? 0.45 : 0.9)));
    this.angle += this.omega * dt;
    // the arm follows the music across the side
    if (!this.dragArm) {
      if (mine && (audio.playing || audio.loading) && audio.track >= 0) {
        const [a, b] = this.band(audio.track);
        const r = a + (b - a) * (audio.playing ? audio.progress() : 0);
        this.armTarget = this.solve(r);
      }
      const k = 1 - Math.exp(-dt / (this.lifted ? 0.28 : 0.6));
      this.armA += (this.armTarget - this.armA) * k;
    }
    this.place();
    this.raf = requestAnimationFrame(this.tick);
  }

  slide(to, dur = 0.7) {
    return new Promise((res) => {
      const from = this.out, t0 = performance.now();
      if (reduce()) {
        this.out = to;
        this.place();
        return res();
      }
      const step = (now) => {
        const t = clamp((now - t0) / (dur * 1000), 0, 1);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        this.out = from + (to - from) * e;
        if (t < 1 && !this.dead) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });
  }

  // ---------------------------------------------------------------- transport
  async play(track = null, at = 0) {
    const idx = track ?? Math.max(0, this.album.tracks.findIndex((t) => t.preview));
    if (this.out < 0.95) await this.slide(1, 0.75);
    if (this.side() !== this.album.tracks[idx].side) this.vinyl.paint(this.album, this.album.tracks[idx].side);
    const [a, b] = this.band(idx);
    this.lifted = true;
    this.armTarget = this.solve(a + (b - a) * at);
    await new Promise((r) => setTimeout(r, Math.abs(this.armA - this.armTarget) > 3 ? 520 : 120));
    this.lifted = false;
    audio.play(this.album, idx, { at });
  }
  pause() {
    this.lifted = true;
    audio.pause();
  }
  toggle() {
    const mine = audio.album?.id === this.album.id;
    if (mine && (audio.playing || audio.loading)) return this.pause();
    if (mine && audio.buf && audio.track >= 0) {
      this.lifted = false;
      return audio.resume();
    }
    return this.play();
  }
  park() {
    this.lifted = true;
    this.armTarget = 0;
  }
  sync(s) {
    const mine = s.id === this.album.id;
    if (!mine && !this.dragArm) this.park();
    if (mine && !s.playing && !s.loading) this.lifted = true;
    if (mine && s.playing) this.lifted = false;
    if (mine && s.track >= 0 && this.side() !== this.vinyl.dataset.side) {
      this.vinyl.dataset.side = this.side();
      this.vinyl.paint(this.album, this.side());
    }
    this.el.dataset.state = mine ? (s.loading ? 'cue' : s.playing ? 'play' : 'pause') : 'idle';
    this.onState?.(s, mine);
  }

  async swap(album, { fromRect = null, play = false } = {}) {
    if (album.id === this.album.id) return play && this.play();
    const wasMine = audio.album?.id === this.album.id;
    if (wasMine) audio.stop();
    this.park();
    if (this.out > 0.2) await this.slide(0.0, 0.42);
    this.album = album;
    const next = cover(album, { size: 600, eager: true, wrap: true });
    const old = this.sleeve.firstChild;
    this.sleeve.append(next);
    if (fromRect && !reduce()) {
      const to = this.sleeve.getBoundingClientRect();
      const dx = fromRect.left + fromRect.width / 2 - (to.left + to.width / 2);
      const dy = fromRect.top + fromRect.height / 2 - (to.top + to.height / 2);
      const sx = fromRect.width / to.width, sy = fromRect.height / to.height;
      this.sleeve.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.4 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 720, easing: 'cubic-bezier(.2,.75,.1,1)' }
      );
    } else next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    setTimeout(() => old?.remove(), 380);
    this.vinyl.paint(album, 'A');
    this.vinyl.dataset.side = 'A';
    this.angle = Math.random() * Math.PI * 2;
    await new Promise((r) => setTimeout(r, 260));
    if (play) return this.play();
    await this.slide(0.42, 0.65);
  }

  // ---------------------------------------------------------------- hands on: the arm
  bindArm() {
    const el = this.armEl;
    let moved = false;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      this.dragArm = true;
      moved = false;
      this.lifted = true;
      if (audio.album?.id === this.album.id && audio.playing) audio.pause();
      if (this.out < 0.95) this.slide(1, 0.5);
      el.classList.add('is-held');
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.dragArm) return;
      moved = true;
      const r = this.el.getBoundingClientRect();
      const x = e.clientX - r.left - this.g.px, y = e.clientY - r.top - this.g.py;
      // the stylus points straight down at 0°, swinging clockwise onto the record
      const a = Math.atan2(-x, y) / DEG;
      this.armA = this.armTarget = clamp(a, -6, this.aInner + 3);
    });
    const up = () => {
      if (!this.dragArm) return;
      this.dragArm = false;
      el.classList.remove('is-held');
      if (!moved) return this.toggle();
      const a = this.armA;
      if (a > this.aOuter - 2.5 && a < this.aInner + 1.5) {
        // dropped on the record: work out which song is under the needle
        const rf = clamp(this.radiusAt(a), 0.406, 0.96);
        const side = this.side();
        const idxs = this.album.tracks.map((t, i) => i).filter((i) => this.album.tracks[i].side === side);
        let idx = idxs[0], at = 0;
        for (const i of idxs) {
          const [o, n] = this.band(i);
          if (rf <= o && rf >= n) {
            idx = i;
            at = (o - rf) / (o - n);
            break;
          }
        }
        if (!this.album.tracks[idx].preview) at = 0;
        this.lifted = false;
        audio.play(this.album, idx, { at: clamp(at, 0, 0.9) });
      } else {
        this.park();
        if (audio.album?.id === this.album.id) audio.pause();
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  // ---------------------------------------------------------------- hands on: the record
  bindDisc() {
    const el = this.hit;
    let last = null;
    el.addEventListener('pointerdown', (e) => {
      if (this.out < 0.5) return this.toggle();
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const r = this.el.getBoundingClientRect();
      const a = Math.atan2(e.clientY - r.top - this.g.vy, e.clientX - r.left - this.g.vx);
      this.dragDisc = { a, t: performance.now(), moved: 0 };
      last = { a, t: performance.now() };
      this.omega = 0;
      el.classList.add('is-held');
    });
    el.addEventListener('pointermove', (e) => {
      const d = this.dragDisc;
      if (!d) return;
      const r = this.el.getBoundingClientRect();
      const a = Math.atan2(e.clientY - r.top - this.g.vy, e.clientX - r.left - this.g.vx);
      let da = a - last.a;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      const now = performance.now();
      const dt = Math.max(8, now - last.t) / 1000;
      this.angle += da;
      d.moved += Math.abs(da);
      const w = da / dt;
      this.omega = this.omega * 0.6 + w * 0.4;
      last = { a, t: now };
      if (audio.album?.id === this.album.id && audio.playing) audio.scratch(this.omega / (OMEGA * audio.baseRate()));
    });
    const up = () => {
      const d = this.dragDisc;
      if (!d) return;
      this.dragDisc = null;
      el.classList.remove('is-held');
      if (d.moved < 0.05) return this.toggle();
      audio.release();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    this.unsub();
  }
}
