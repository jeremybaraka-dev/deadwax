// The shop's turntable. Plays the real 30-second previews through a little vinyl chain:
// a warm EQ, wow and flutter on the platter, surface crackle under the needle, and a
// platter you can grab (scratching runs a reversed copy of the audio when you pull back).
import { previewURL } from '../data/catalog.js';
const RPM = { 33: 1, 45: 45 / 33.333, 78: 78 / 33.333 };

class Engine {
  constructor() {
    this.ctx = null;
    this.cache = new Map();
    this.subs = new Set();
    this.album = null;
    this.track = -1;
    this.buf = null;
    this.rev = null;
    this.src = null;
    this.live = new Set(); // every source that has been started and not yet stopped
    this.dir = 1; // 1 forward, -1 reversed
    this.pos0 = 0; // forward position (s) at t0
    this.t0 = 0;
    this.rate = 1;
    this.rpm = 33;
    this.pitch = 0;
    this.playing = false;
    this.loading = false;
    this.scratching = false;
    this.token = 0;
    this.error = null;
  }

  ensure() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      const ctx = (this.ctx = new C({ latencyHint: 'playback' }));
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.level$ = new Uint8Array(this.analyser.fftSize);
      this.master.connect(this.analyser);
      this.analyser.connect(ctx.destination);
      // warmth: soften the very top, round out the bottom
      this.lowShelf = ctx.createBiquadFilter();
      this.lowShelf.type = 'lowshelf';
      this.lowShelf.frequency.value = 110;
      this.lowShelf.gain.value = 1.5;
      this.highShelf = ctx.createBiquadFilter();
      this.highShelf.type = 'highshelf';
      this.highShelf.frequency.value = 9000;
      this.highShelf.gain.value = -3;
      this.music = ctx.createGain();
      this.music.gain.value = 0;
      this.music.connect(this.lowShelf).connect(this.highShelf).connect(this.master);
      // wow and flutter, connected into each new source's playbackRate
      this.wow = ctx.createOscillator();
      this.wow.frequency.value = 0.55;
      this.wowDepth = ctx.createGain();
      this.wowDepth.gain.value = 0.0022;
      this.wow.connect(this.wowDepth);
      this.wow.start();
      // surface noise
      this.crackle = ctx.createGain();
      this.crackle.gain.value = 0;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 6500;
      this.crackle.connect(lp).connect(this.master);
      const n = ctx.createBufferSource();
      n.buffer = this.noise();
      n.loop = true;
      n.connect(this.crackle);
      n.start();
      this.setupMediaSession();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  noise() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 5;
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let p = 0;
      for (let i = 0; i < len; i++) {
        // a bed of quiet hiss, low-passed by a one-pole filter
        p = p * 0.86 + (Math.random() * 2 - 1) * 0.14;
        d[i] = p * 0.05;
      }
      // pops and ticks, a few big ones
      const pops = 34 + Math.floor(Math.random() * 10);
      for (let k = 0; k < pops; k++) {
        const at = Math.floor(Math.random() * (len - 400));
        const big = Math.random() < 0.12;
        const amp = (big ? 0.55 : 0.12 + Math.random() * 0.22) * (Math.random() < 0.5 ? -1 : 1);
        const dec = big ? 60 : 14 + Math.random() * 20;
        for (let j = 0; j < 300; j++) d[at + j] += amp * Math.exp(-j / dec) * (j < 2 ? 1 : Math.random() * 0.6 + 0.4);
      }
    }
    return b;
  }

  // --------------------------------------------------------- state
  subscribe(f) {
    this.subs.add(f);
    f(this.state());
    return () => this.subs.delete(f);
  }
  emit() {
    const s = this.state();
    this.subs.forEach((f) => f(s));
  }
  state() {
    return { playing: this.playing, loading: this.loading, id: this.album?.id || null, album: this.album, track: this.track, rpm: this.rpm, pitch: this.pitch, error: this.error };
  }
  isOn(id) {
    return this.album?.id === id && (this.playing || this.loading);
  }

  baseRate() {
    return RPM[this.rpm] * (1 + this.pitch / 100);
  }
  dur() {
    return this.buf ? this.buf.duration : 30;
  }
  // forward position in seconds within the current preview
  pos() {
    if (!this.buf) return 0;
    if (!this.src || !this.playing) return Math.max(0, Math.min(this.dur(), this.pos0));
    const t = this.ctx.currentTime - this.t0;
    return Math.max(0, Math.min(this.dur(), this.pos0 + t * this.rate * this.dir));
  }
  progress() {
    return this.pos() / this.dur();
  }
  level() {
    if (!this.analyser || !this.playing) return 0;
    this.analyser.getByteTimeDomainData(this.level$);
    let s = 0;
    for (let i = 0; i < this.level$.length; i++) {
      const v = (this.level$[i] - 128) / 128;
      s += v * v;
    }
    return Math.min(1, Math.sqrt(s / this.level$.length) * 3.2);
  }

  // --------------------------------------------------------- loading
  // "url" here is a track's preview key; previewURL turns it into the address on Apple's server
  // fetch a preview's bytes early (on hover, or when a record is pulled), decode when it plays
  fetchRaw(url) {
    if (!this.raw) this.raw = new Map();
    if (!this.raw.has(url)) {
      const p = previewURL(url).then((u) => fetch(u, { mode: 'cors' })).then((r) => {
        if (!r.ok) throw new Error('preview ' + r.status);
        return r.arrayBuffer();
      });
      p.catch(() => this.raw.delete(url));
      this.raw.set(url, p);
      if (this.raw.size > 10) this.raw.delete(this.raw.keys().next().value);
    }
    return this.raw.get(url);
  }
  prefetch(album, track = null) {
    if (!album || this.cache.size > 30) return;
    const t = track != null ? album.tracks[track] : album.tracks.find((x) => x.preview);
    if (t?.preview && !this.cache.has(t.preview)) this.fetchRaw(t.preview).catch(() => {});
  }
  load(url) {
    if (!this.cache.has(url)) {
      const p = this.fetchRaw(url)
        .then((ab) => {
          this.raw.delete(url);
          return this.ctx.decodeAudioData(ab);
        })
        .catch((e) => {
          this.cache.delete(url);
          throw e;
        });
      this.cache.set(url, p);
      if (this.cache.size > 14) this.cache.delete(this.cache.keys().next().value);
    }
    return this.cache.get(url);
  }
  reversed(buf) {
    if (buf._rev) return buf._rev;
    const r = this.ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const a = buf.getChannelData(c), b = r.getChannelData(c);
      for (let i = 0, n = a.length; i < n; i++) b[i] = a[n - 1 - i];
    }
    return (buf._rev = r);
  }

  // --------------------------------------------------------- transport
  async play(album, track = null, { at = 0, quiet = false } = {}) {
    if (!this.ensure()) return;
    const idx = track ?? Math.max(0, album.tracks.findIndex((t) => t.preview));
    const t = album.tracks[idx];
    if (!t?.preview) return this.next(album, idx);
    const token = ++this.token;
    this.stopSource();
    this.album = album;
    this.track = idx;
    this.buf = null;
    this.loading = true;
    this.playing = false;
    this.error = null;
    this.emit();
    this.fadeCrackle(0.16, 0.25);
    if (!quiet) this.drop();
    let buf;
    try {
      buf = await this.load(t.preview);
    } catch (e) {
      if (token !== this.token) return;
      this.loading = false;
      this.error = 'This preview did not load. Check your connection and try again.';
      this.fadeCrackle(0, 0.3);
      this.emit();
      return;
    }
    if (token !== this.token) return;
    this.buf = buf;
    this.loading = false;
    this.playing = true;
    this.dir = 1;
    this.start(Math.min(at * buf.duration, buf.duration - 0.2), this.baseRate());
    const g = this.music.gain, now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(1, now + 0.35);
    this.fadeCrackle(0.075, 1.5);
    this.updateMediaSession();
    this.emit();
  }
  start(from, rate) {
    const ctx = this.ctx;
    if (this.src) this.kill(this.src);
    const src = ctx.createBufferSource();
    const reversed = this.dir < 0;
    src.buffer = reversed ? this.reversed(this.buf) : this.buf;
    src.playbackRate.value = rate;
    this.wowDepth.connect(src.playbackRate);
    src.connect(this.music);
    const off = reversed ? this.buf.duration - from : from;
    src.start(0, Math.max(0, Math.min(this.buf.duration - 0.01, off)));
    src.onended = () => {
      if (this.src !== src || this.scratching) return;
      if (this.dir > 0 && this.pos() >= this.dur() - 0.25) this.next(this.album, this.track);
    };
    this.live.add(src);
    this.src = src;
    this.pos0 = from;
    this.t0 = ctx.currentTime;
    this.rate = rate;
  }
  kill(src) {
    try {
      this.wowDepth.disconnect(src.playbackRate);
    } catch {}
    src.onended = null;
    try {
      src.stop();
    } catch {}
    try {
      src.disconnect();
    } catch {}
    this.live.delete(src);
  }
  stopSource() {
    if (this.src) this.kill(this.src);
    this.src = null;
  }
  next(album, idx) {
    // the run-out between songs: a second of crackle, then the next track with a preview
    const n = album.tracks.findIndex((t, i) => i > idx && t.preview);
    if (n < 0) return this.stop();
    this.stopSource();
    this.playing = false;
    this.loading = true;
    this.track = n;
    this.emit();
    setTimeout(() => {
      if (this.album === album && this.track === n && !this.playing) this.play(album, n, { quiet: true });
    }, 900);
  }
  pause() {
    if (this.loading) {
      // still cueing: cancel it, so it cannot start a moment later
      this.token++;
      this.loading = false;
      this.fadeCrackle(0, 0.3);
      this.emit();
      return;
    }
    if (!this.playing) return;
    this.pos0 = this.pos();
    this.playing = false;
    const g = this.music.gain, now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + 0.18);
    const src = this.src;
    if (src) src.playbackRate.setTargetAtTime(0.0001, now, 0.12);
    setTimeout(() => {
      if (src) this.kill(src);
      if (this.src === src && !this.playing) this.src = null;
    }, 260);
    this.fadeCrackle(0, 0.3);
    this.lift();
    this.emit();
  }
  resume() {
    if (this.playing || !this.buf || !this.album) return this.album && this.play(this.album, this.track);
    this.ensure();
    this.playing = true;
    this.dir = 1;
    this.start(this.pos0, this.baseRate());
    const g = this.music.gain, now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(0, now);
    g.linearRampToValueAtTime(1, now + 0.25);
    this.fadeCrackle(0.075, 0.4);
    this.drop(0.5);
    this.emit();
  }
  toggle(album, track) {
    if (album && this.album?.id !== album.id) return this.play(album, track);
    if (this.playing || this.loading) return this.pause();
    return this.resume();
  }
  stop() {
    this.token++;
    if (this.playing && this.ctx) {
      const g = this.music.gain, now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(0, now + 0.2);
    }
    const all = [...this.live];
    this.src = null;
    setTimeout(() => all.forEach((x) => this.kill(x)), 240);
    this.fadeCrackle(0, 0.3);
    this.playing = false;
    this.loading = false;
    this.album = null;
    this.track = -1;
    this.buf = null;
    this.emit();
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
  }
  seek(fr) {
    if (!this.buf) return;
    const p = Math.max(0, Math.min(0.995, fr)) * this.buf.duration;
    if (!this.playing) return void (this.pos0 = p);
    this.stopSource();
    this.dir = 1;
    this.start(p, this.baseRate());
  }
  setRpm(r) {
    this.rpm = r;
    this.retime(this.baseRate(), 0.25);
    this.emit();
  }
  setPitch(p) {
    this.pitch = p;
    this.retime(this.baseRate(), 0.05);
    this.emit();
  }
  retime(rate, glide = 0.02) {
    if (!this.src || !this.playing) return;
    this.pos0 = this.pos();
    this.t0 = this.ctx.currentTime;
    this.rate = rate;
    this.src.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, glide);
  }

  // --------------------------------------------------------- the platter under your hand
  // k is the platter speed relative to normal: 1 is playing, 0 is held still, negative pulls back.
  scratch(k) {
    if (!this.playing || !this.buf) return;
    this.scratching = true;
    const want = k < -0.04 ? -1 : 1;
    const speed = Math.max(0.0001, Math.min(3.2, Math.abs(k))) * this.baseRate();
    if (want !== this.dir) {
      const p = this.pos();
      this.stopSource();
      this.dir = want;
      this.start(p, speed);
    } else this.retime(speed, 0.012);
  }
  release() {
    if (!this.scratching) return;
    this.scratching = false;
    if (!this.playing) return;
    if (this.dir < 0) {
      const p = this.pos();
      this.stopSource();
      this.dir = 1;
      this.start(p, this.baseRate() * 0.6);
    }
    this.retime(this.baseRate(), 0.08);
  }

  // --------------------------------------------------------- little sounds
  fadeCrackle(v, t) {
    if (!this.ctx) return;
    const g = this.crackle.gain, now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(v, now + t);
  }
  drop(k = 1) {
    // the stylus meeting vinyl: a soft low thump and a tick
    const ctx = this.ctx, now = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, now);
    o.frequency.exponentialRampToValueAtTime(38, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.32 * k, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    o.connect(g).connect(this.master);
    o.start(now);
    o.stop(now + 0.2);
  }
  lift() {
    if (!this.ctx) return;
    const ctx = this.ctx, now = ctx.currentTime;
    const b = ctx.createBuffer(1, 1200, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 140) * 0.25;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(this.master);
    s.start(now);
  }

  // --------------------------------------------------------- the phone's lock screen and media keys
  setupMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    ms.setActionHandler('play', () => this.resume());
    ms.setActionHandler('pause', () => this.pause());
    ms.setActionHandler('stop', () => this.stop());
    ms.setActionHandler('nexttrack', () => this.album && this.next(this.album, this.track));
    ms.setActionHandler('previoustrack', () => {
      if (!this.album) return;
      const prev = [...this.album.tracks].reverse().find((t) => t.i < this.track && t.preview);
      this.play(this.album, prev ? prev.i : this.track);
    });
  }
  updateMediaSession() {
    if (!('mediaSession' in navigator) || !this.album) return;
    const a = this.album, t = a.tracks[this.track];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title,
      artist: a.artist,
      album: `${a.title} · Deadwax`,
      artwork: [300, 600].map((s) => ({ src: a.art.replace(/\{s\}/g, s), sizes: `${s}x${s}`, type: 'image/jpeg' })),
    });
    navigator.mediaSession.playbackState = 'playing';
  }
}

export const audio = new Engine();
