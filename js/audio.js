// ============================================================
//  AUDIO — Web Audio playback of the files in AUDIO_MANIFEST
//  (gapless music + ambience loops, low-latency effects).
//  Falls back to tiny synthesized beeps if a file is missing.
//  Sound modes: 'all' → 'sfx' (music off) → 'off'.
// ============================================================
const Sound = {
  ctx: null, raw: {}, buf: {}, loops: {}, master: null, musicBus: null, sfxBus: null,
  mode: localStorage.getItem('grandpour_sound') || 'all',
  get sfxOn() { return this.mode !== 'off'; },
  get musicOn() { return this.mode === 'all'; },
  set sfxOn(v) {}, set musicOn(v) {},          // kept for older callers

  // fetch the bytes up front (no AudioContext needed yet)
  async preload() {
    await Promise.all(Object.entries(AUDIO_MANIFEST).map(async ([k, src]) => {
      try { const r = await fetch(src); if (r.ok) this.raw[k] = await r.arrayBuffer(); } catch (e) {}
    }));
  },

  // browsers only allow audio after a click/key press
  unlock() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain(); this.musicBus.gain.value = 0; this.musicBus.connect(this.master);
      this.sfxBus = this.ctx.createGain(); this.sfxBus.gain.value = 0.8; this.sfxBus.connect(this.master);
      this.decodeAll().then(() => this.startLoops());
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  async decodeAll() {
    await Promise.all(Object.entries(this.raw).map(async ([k, ab]) => {
      try { this.buf[k] = await this.ctx.decodeAudioData(ab.slice(0)); } catch (e) {}
    }));
  },

  startLoops() {
    for (const [k, vol] of [['music', 0.42], ['ambience', 0.22]]) {
      if (!this.buf[k] || this.loops[k]) continue;
      const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
      src.buffer = this.buf[k]; src.loop = true; g.gain.value = vol;
      src.connect(g).connect(this.musicBus); src.start();
      this.loops[k] = { src, g };
    }
    this.applyMusic();
  },

  // fade music in/out; `duck` lowers it (paused, menus)
  applyMusic(duck = this.ducked) {
    this.ducked = duck;
    if (!this.ctx) return;
    const target = this.musicOn ? (duck ? 0.35 : 1) : 0, t = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(target, t, 0.4);
  },

  cycleMode() {
    this.mode = { all: 'sfx', sfx: 'off', off: 'all' }[this.mode];
    localStorage.setItem('grandpour_sound', this.mode);
    this.unlock(); this.applyMusic();
    return this.mode;
  },

  play(name, vol = 1, rate = 1) {
    if (!this.sfxOn || !this.ctx) return;
    const b = this.buf[name];
    if (b) {
      const src = this.ctx.createBufferSource(), g = this.ctx.createGain();
      src.buffer = b; src.playbackRate.value = rate * (0.97 + Math.random() * 0.06);   // tiny pitch variety
      g.gain.value = vol; src.connect(g).connect(this.sfxBus); src.start();
      return;
    }
    const s = this.synth[name]; if (s) s.call(this);
  },

  tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = null) {
    const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.02);
  },

  synth: {
    click()    { this.tone(900, 0.05, 'triangle', 0.08); },
    bell()     { this.tone(1320, 0.6, 'sine', 0.12); this.tone(1760, 0.5, 'sine', 0.08, 0.12); },
    serve()    { this.tone(2350, 0.9, 'sine', 0.12); },
    ding()     { this.tone(1046, 0.25, 'sine', 0.12); },
    cash()     { this.tone(1568, 0.08, 'square', 0.06); this.tone(2093, 0.25, 'square', 0.06, 0.08); },
    happy()    { [523, 659, 784].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.1, i * 0.08)); },
    fail()     { this.tone(300, 0.35, 'sawtooth', 0.06, 0, 140); },
    dayend()   { [784, 659, 523, 659, 784].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.09, i * 0.14)); },
  },
};
