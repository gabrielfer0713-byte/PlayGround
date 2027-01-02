/**
 * audio.js — Fully procedural WebAudio sound engine.
 * No external audio files are needed: music, electric loops, impacts and
 * time-stop ambience are synthesized at runtime. The AudioContext is created
 * lazily on the first user gesture to satisfy mobile browser autoplay rules.
 */

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioEngine {
  constructor({ musicOn = true } = {}) {
    this.musicOn = musicOn;
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.musicFilter = null;
    this.musicBus = null;
    this.noiseBuffer = null;
    this.loops = {};
    this.schedulerId = null;
    this.step = 0;
    this.nextStepTime = 0;
    this.tempo = 106;
    this.visible = true;
    this._unlocked = false;
  }

  /** Call from any user gesture. Safe to call repeatedly. */
  unlock() {
    if (!this.ctx) this._build();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.ctx && !this.schedulerId) {
      this.nextStepTime = this.ctx.currentTime + 0.08;
      this.schedulerId = window.setInterval(() => this._schedule(), 60);
    }
  }

  _build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.72;
      this.master.connect(ctx.destination);

      this.sfxGain = ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);

      // Music chain: bus -> lowpass (ducked in time stop) -> volume -> master
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.9;
      this.musicFilter = ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 2400;
      this.musicFilter.Q.value = 0.5;
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0;
      this.musicBus.connect(this.musicFilter);
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.master);

      // One second of white noise reused by every percussion / wind voice.
      const len = ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;

      this._buildLoops();
      this.setMusic(this.musicOn, true);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (err) {
      // Audio is a progressive enhancement — never break gameplay if blocked.
      console.warn('[audio] unavailable', err);
      this.ctx = null;
    }
  }

  _buildLoops() {
    const ctx = this.ctx;
    const makeBus = (gainValue = 0) => {
      const g = ctx.createGain();
      g.gain.value = gainValue;
      g.connect(this.sfxGain);
      return g;
    };
    // --- Vacuum Tornado: filtered noise + modulated howling resonance ---
    {
      const out = makeBus(0);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 520;
      bp.Q.value = 0.8;
      src.connect(bp).connect(out);
      const howl = ctx.createOscillator();
      howl.type = 'sawtooth';
      howl.frequency.value = 92;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 3.1;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 26;
      lfo.connect(lfoGain).connect(howl.frequency);
      const hg = ctx.createGain();
      hg.gain.value = 0.08;
      const hf = ctx.createBiquadFilter();
      hf.type = 'bandpass';
      hf.frequency.value = 310;
      hf.Q.value = 2.2;
      howl.connect(hf).connect(hg).connect(out);
      src.start();
      howl.start();
      lfo.start();
      this.loops.tornado = { gain: out, target: 0 };
    }
    // --- Molecular Vibration: high-frequency electric buzz ---
    {
      const out = makeBus(0);
      const buzzA = ctx.createOscillator();
      buzzA.type = 'sawtooth';
      buzzA.frequency.value = 62;
      const hpA = ctx.createBiquadFilter();
      hpA.type = 'highpass';
      hpA.frequency.value = 520;
      const gA = ctx.createGain();
      gA.gain.value = 0.55;
      buzzA.connect(hpA).connect(gA).connect(out);

      const buzzB = ctx.createOscillator();
      buzzB.type = 'square';
      buzzB.frequency.value = 186;
      const bpB = ctx.createBiquadFilter();
      bpB.type = 'bandpass';
      bpB.frequency.value = 2900;
      bpB.Q.value = 3;
      const gB = ctx.createGain();
      gB.gain.value = 0.22;
      buzzB.connect(bpB).connect(gB).connect(out);

      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      n.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 4200;
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.value = 0.16;
      n.connect(bp).connect(ng).connect(out);

      // A tiny LFO makes the arc feel unstable.
      const flick = ctx.createOscillator();
      flick.type = 'square';
      flick.frequency.value = 27;
      const fg = ctx.createGain();
      fg.gain.value = 0.18;
      const amp = ctx.createGain();
      amp.gain.value = 0.8;
      flick.connect(fg).connect(amp.gain);
      gA.disconnect();
      gA.connect(amp).connect(out);

      buzzA.start();
      buzzB.start();
      n.start();
      flick.start();
      this.loops.vibration = { gain: out, target: 0 };
    }
    // --- Time stop: oppressive sub drone ---
    {
      const out = makeBus(0);
      [46, 69.5, 92.5].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'sine' : 'triangle';
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = [0.55, 0.14, 0.08][i];
        o.connect(g).connect(out);
        o.start();
      });
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      n.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 140;
      f.Q.value = 3;
      const ng = ctx.createGain();
      ng.gain.value = 0.2;
      n.connect(f).connect(ng).connect(out);
      n.start();
      this.loops.timeHum = { gain: out, target: 0 };
    }
    // --- Heat vision: searing high-energy beam loop ---
    {
      const out = makeBus(0);
      const saw = ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.value = 112;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 680;
      bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.value = 0.42;
      saw.connect(bp).connect(g).connect(out);

      const sq = ctx.createOscillator();
      sq.type = 'square';
      sq.frequency.value = 238;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1900;
      hp.Q.value = 2.4;
      const sg = ctx.createGain();
      sg.gain.value = 0.13;
      sq.connect(hp).connect(sg).connect(out);

      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      n.loop = true;
      const nbp = ctx.createBiquadFilter();
      nbp.type = 'bandpass';
      nbp.frequency.value = 2800;
      nbp.Q.value = 0.8;
      const ng = ctx.createGain();
      ng.gain.value = 0.22;
      n.connect(nbp).connect(ng).connect(out);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 17;
      const lg = ctx.createGain();
      lg.gain.value = 18;
      lfo.connect(lg).connect(saw.frequency);

      saw.start(); sq.start(); n.start(); lfo.start();
      this.loops.laser = { gain: out, target: 0 };
    }
    // --- Freezing breath: icy rushing hiss ---
    {
      const out = makeBus(0);
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      n.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1700;
      bp.Q.value = 0.65;
      const ng = ctx.createGain();
      ng.gain.value = 0.55;
      n.connect(bp).connect(ng).connect(out);

      const n2 = ctx.createBufferSource();
      n2.buffer = this.noiseBuffer;
      n2.loop = true;
      n2.playbackRate.value = 1.37;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3600;
      const ng2 = ctx.createGain();
      ng2.gain.value = 0.26;
      n2.connect(hp).connect(ng2).connect(out);

      const whistle = ctx.createOscillator();
      whistle.type = 'triangle';
      whistle.frequency.value = 2350;
      const wg = ctx.createGain();
      wg.gain.value = 0.035;
      const trem = ctx.createOscillator();
      trem.frequency.value = 8.5;
      const tg = ctx.createGain();
      tg.gain.value = 0.025;
      trem.connect(tg).connect(wg.gain);
      whistle.connect(wg).connect(out);

      n.start(); n2.start(); whistle.start(); trem.start();
      this.loops.freeze = { gain: out, target: 0 };
    }
  }

  _loop(name, active, volume, ramp = 0.08) {
    if (!this.ctx || !this.loops[name]) return;
    const loop = this.loops[name];
    loop.gain.gain.setTargetAtTime(active ? volume : 0, this.ctx.currentTime, ramp);
  }

  setTornado(active) { this._loop('tornado', active, 0.42, active ? 0.06 : 0.12); }
  setVibration(active) { this._loop('vibration', active, 0.2, 0.035); }
  setTimeHum(active) { this._loop('timeHum', active, 0.4, 0.15); }
  setLaser(active, mega = false) { this._loop('laser', active, mega ? 0.52 : 0.32, active ? 0.05 : 0.1); }
  setFreeze(active) { this._loop('freeze', active, 0.34, active ? 0.05 : 0.16); }

  setMusic(on, immediate = false) {
    this.musicOn = !!on;
    if (!this.ctx) return;
    const v = this.musicOn ? 0.34 : 0;
    this.musicGain.gain.setTargetAtTime(v, this.ctx.currentTime, immediate ? 0.01 : 0.1);
  }

  /** Duck all audio while the pause/settings menu is open. */
  setPaused(paused) {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(paused ? 0.22 : 0.72, this.ctx.currentTime, 0.08);
  }

  /** Low-pass the soundtrack and lower it during the time freeze. */
  setTimeStopDuck(active) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicFilter.frequency.setTargetAtTime(active ? 260 : 2400, now, 0.12);
    const v = this.musicOn ? (active ? 0.2 : 0.34) : 0;
    this.musicGain.gain.setTargetAtTime(v, now, 0.12);
  }

  // ---------------------------------------------------------------- primitives
  _env(gainNode, when, attack, hold, release, peak) {
    const g = gainNode.gain;
    g.cancelScheduledValues(when);
    g.setValueAtTime(0.0001, when);
    g.exponentialRampToValueAtTime(Math.max(0.0001, peak), when + attack);
    g.setValueAtTime(Math.max(0.0001, peak), when + attack + hold);
    g.exponentialRampToValueAtTime(0.0001, when + attack + hold + release);
  }

  tone({ freq = 440, endFreq = null, dur = 0.2, type = 'sine', gain = 0.12, when = 0, bus = null, attack = 0.006 }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
    const g = ctx.createGain();
    this._env(g, t0, attack, Math.max(0, dur * 0.35), Math.max(0.02, dur * 0.65), gain);
    osc.connect(g).connect(bus || this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.08);
  }

  noise({ dur = 0.2, gain = 0.12, filter = 'bandpass', freq = 1000, endFreq = null, Q = 0.9, when = 0, bus = null, attack = 0.008 }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t0);
    if (endFreq != null) f.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    f.Q.value = Q;
    const g = ctx.createGain();
    this._env(g, t0, attack, Math.max(0, dur * 0.25), Math.max(0.03, dur * 0.75), gain);
    src.connect(f).connect(g).connect(bus || this.sfxGain);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.1);
  }

  // ------------------------------------------------------------------- one-shots
  ui() { this.tone({ freq: 740, endFreq: 980, dur: 0.08, type: 'sine', gain: 0.07 }); }

  jump() {
    this.tone({ freq: 190, endFreq: 520, dur: 0.2, type: 'triangle', gain: 0.1 });
    this.noise({ dur: 0.16, gain: 0.06, filter: 'highpass', freq: 1100, endFreq: 2400 });
  }

  land() {
    this.tone({ freq: 130, endFreq: 42, dur: 0.22, type: 'sine', gain: 0.24 });
    this.noise({ dur: 0.2, gain: 0.15, filter: 'lowpass', freq: 900, endFreq: 180 });
    this.noise({ dur: 0.12, gain: 0.07, filter: 'bandpass', freq: 3200, when: 0.02 });
  }

  punchTick(index = 0) {
    const p = (index % 2) * 0.05;
    this.noise({ dur: 0.07, gain: 0.11, filter: 'bandpass', freq: 760 + (index % 4) * 130, Q: 1.2, when: p });
    this.tone({ freq: 170 + (index % 3) * 20, endFreq: 70, dur: 0.08, type: 'sine', gain: 0.1, when: p });
  }

  punchHit(index = 0, big = false) {
    this.punchTick(index);
    this.noise({ dur: 0.11, gain: big ? 0.25 : 0.17, filter: 'lowpass', freq: 2600, endFreq: 500, when: 0.012 });
    this.tone({ freq: 1250 + (index % 3) * 140, endFreq: 620, dur: 0.05, type: 'square', gain: 0.04, when: 0.012 });
  }

  thunderChargeCharge() {
    this.tone({ freq: 90, endFreq: 420, dur: 0.36, type: 'sawtooth', gain: 0.055 });
    this.tone({ freq: 180, endFreq: 840, dur: 0.36, type: 'square', gain: 0.022 });
    this.noise({ dur: 0.36, gain: 0.07, filter: 'bandpass', freq: 1400, endFreq: 5200, Q: 2.4 });
  }

  thunderThrow() {
    this.noise({ dur: 0.34, gain: 0.24, filter: 'bandpass', freq: 3200, endFreq: 420, Q: 0.8 });
    this.tone({ freq: 880, endFreq: 110, dur: 0.26, type: 'sawtooth', gain: 0.1 });
    this.noise({ dur: 0.09, gain: 0.18, filter: 'highpass', freq: 2600 });
  }

  thunderHit() {
    this.noise({ dur: 0.32, gain: 0.3, filter: 'lowpass', freq: 1800, endFreq: 160 });
    this.tone({ freq: 105, endFreq: 36, dur: 0.38, type: 'sine', gain: 0.3 });
    this.noise({ dur: 0.2, gain: 0.14, filter: 'bandpass', freq: 3600, endFreq: 1200, when: 0.02 });
    this.tone({ freq: 1400, endFreq: 240, dur: 0.13, type: 'square', gain: 0.045, when: 0.01 });
  }

  tornadoBurst() {
    this.noise({ dur: 0.55, gain: 0.34, filter: 'bandpass', freq: 380, endFreq: 2600, Q: 0.7 });
    this.tone({ freq: 75, endFreq: 30, dur: 0.5, type: 'sine', gain: 0.28 });
    this.noise({ dur: 0.35, gain: 0.15, filter: 'highpass', freq: 1800, when: 0.03 });
  }

  vibrationToggle(on) {
    this.tone({ freq: on ? 130 : 1200, endFreq: on ? 1600 : 140, dur: 0.2, type: 'sawtooth', gain: 0.07 });
    this.noise({ dur: 0.18, gain: 0.09, filter: 'bandpass', freq: on ? 3600 : 1900, endFreq: on ? 1200 : 500, Q: 2 });
  }

  timeCast() {
    this.tone({ freq: 42, endFreq: 180, dur: 0.5, type: 'sawtooth', gain: 0.16 });
    this.tone({ freq: 110, endFreq: 1760, dur: 0.52, type: 'sine', gain: 0.07 });
    this.noise({ dur: 0.5, gain: 0.12, filter: 'bandpass', freq: 240, endFreq: 4200, Q: 2.5 });
  }

  timeStopStart() {
    this.tone({ freq: 68, endFreq: 27, dur: 1.3, type: 'sine', gain: 0.42 });
    this.noise({ dur: 0.9, gain: 0.24, filter: 'lowpass', freq: 1800, endFreq: 120 });
    this.tone({ freq: 1580, endFreq: 880, dur: 0.8, type: 'sine', gain: 0.035 });
    this.tone({ freq: 2360, endFreq: 1320, dur: 0.7, type: 'sine', gain: 0.022, when: 0.04 });
  }

  timeStopEnd() {
    this.tone({ freq: 62, endFreq: 24, dur: 1.4, type: 'sine', gain: 0.5 });
    this.noise({ dur: 0.7, gain: 0.36, filter: 'lowpass', freq: 4200, endFreq: 140 });
    this.noise({ dur: 0.16, gain: 0.24, filter: 'highpass', freq: 2400 });
    [220, 329.6, 440, 659.3].forEach((f, i) => {
      this.tone({ freq: f, dur: 1.0, type: 'triangle', gain: 0.055, when: 0.03 + i * 0.025 });
    });
  }

  knockback() {
    this.noise({ dur: 0.24, gain: 0.2, filter: 'lowpass', freq: 1700, endFreq: 240 });
    this.tone({ freq: 150, endFreq: 48, dur: 0.26, type: 'triangle', gain: 0.22 });
  }

  ko() {
    this.tone({ freq: 620, endFreq: 130, dur: 0.35, type: 'square', gain: 0.06 });
    this.noise({ dur: 0.3, gain: 0.16, filter: 'bandpass', freq: 1600, endFreq: 400 });
  }

  respawn() {
    this.tone({ freq: 260, endFreq: 880, dur: 0.28, type: 'sine', gain: 0.07 });
    this.noise({ dur: 0.22, gain: 0.05, filter: 'highpass', freq: 2400, endFreq: 5200 });
  }

  dashBurst() {
    this.noise({ dur: 0.22, gain: 0.12, filter: 'bandpass', freq: 700, endFreq: 3000, Q: 1.1 });
    this.tone({ freq: 240, endFreq: 680, dur: 0.16, type: 'triangle', gain: 0.05 });
  }

  // ------------------------------------------------------------- Superman SFX
  laserStart() {
    this.tone({ freq: 980, endFreq: 260, dur: 0.16, type: 'sawtooth', gain: 0.08 });
    this.noise({ dur: 0.14, gain: 0.12, filter: 'bandpass', freq: 3200, endFreq: 1700, Q: 1.4 });
  }

  laserTick() {
    this.tone({ freq: 1320 + Math.random() * 260, endFreq: 520, dur: 0.05, type: 'square', gain: 0.025 });
  }

  megaLaserCharge() {
    this.tone({ freq: 64, endFreq: 520, dur: 0.86, type: 'sawtooth', gain: 0.11 });
    this.tone({ freq: 128, endFreq: 1040, dur: 0.86, type: 'square', gain: 0.035 });
    this.noise({ dur: 0.86, gain: 0.12, filter: 'bandpass', freq: 320, endFreq: 4800, Q: 2.6 });
  }

  megaLaserFire() {
    this.tone({ freq: 150, endFreq: 42, dur: 0.9, type: 'sawtooth', gain: 0.3 });
    this.tone({ freq: 70, endFreq: 28, dur: 1.2, type: 'sine', gain: 0.36 });
    this.noise({ dur: 1.1, gain: 0.3, filter: 'lowpass', freq: 5200, endFreq: 420 });
    this.noise({ dur: 0.24, gain: 0.2, filter: 'highpass', freq: 2400 });
  }

  freezeBreath() {
    this.noise({ dur: 1.15, gain: 0.2, filter: 'bandpass', freq: 3600, endFreq: 900, Q: 0.7 });
    this.noise({ dur: 0.8, gain: 0.13, filter: 'highpass', freq: 1800, endFreq: 5200 });
    this.tone({ freq: 1900, endFreq: 620, dur: 0.9, type: 'sine', gain: 0.035 });
  }

  iceShatter() {
    for (let i = 0; i < 5; i++) {
      const f = 1800 + Math.random() * 2600;
      this.tone({ freq: f, endFreq: f * 0.45, dur: 0.12 + Math.random() * 0.1, type: 'triangle', gain: 0.045, when: i * 0.035 });
    }
    this.noise({ dur: 0.26, gain: 0.16, filter: 'highpass', freq: 2600, endFreq: 1200 });
  }

  superPunchWindup() {
    this.tone({ freq: 86, endFreq: 240, dur: 0.34, type: 'triangle', gain: 0.13 });
    this.noise({ dur: 0.34, gain: 0.1, filter: 'bandpass', freq: 420, endFreq: 1800, Q: 1.4 });
  }

  superPunchHit() {
    this.tone({ freq: 118, endFreq: 28, dur: 0.48, type: 'sine', gain: 0.42 });
    this.tone({ freq: 320, endFreq: 26, dur: 0.22, type: 'sawtooth', gain: 0.14 });
    this.noise({ dur: 0.42, gain: 0.34, filter: 'lowpass', freq: 3800, endFreq: 180 });
    this.noise({ dur: 0.2, gain: 0.18, filter: 'bandpass', freq: 2200, endFreq: 700 });
  }

  flightOn() {
    this.tone({ freq: 180, endFreq: 760, dur: 0.34, type: 'triangle', gain: 0.13 });
    this.tone({ freq: 360, endFreq: 1520, dur: 0.3, type: 'sine', gain: 0.06, when: 0.03 });
    this.noise({ dur: 0.32, gain: 0.14, filter: 'bandpass', freq: 900, endFreq: 3800, Q: 0.8 });
  }

  flightOff() {
    this.tone({ freq: 420, endFreq: 120, dur: 0.22, type: 'triangle', gain: 0.08 });
    this.noise({ dur: 0.18, gain: 0.08, filter: 'bandpass', freq: 1600, endFreq: 500 });
  }

  characterSwitch() {
    this.tone({ freq: 420, endFreq: 860, dur: 0.14, type: 'triangle', gain: 0.085 });
    this.tone({ freq: 630, endFreq: 1260, dur: 0.18, type: 'sine', gain: 0.07, when: 0.06 });
    this.noise({ dur: 0.22, gain: 0.07, filter: 'bandpass', freq: 1200, endFreq: 4200, Q: 1.1 });
  }

  // -------------------------------------------------------------------- music
  _schedule() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const stepDur = 60 / this.tempo / 4; // sixteenth note
    while (this.nextStepTime < this.ctx.currentTime + 0.18) {
      this._playStep(this.step, this.nextStepTime);
      this.step = (this.step + 1) % 64;
      this.nextStepTime += stepDur;
    }
  }

  _musicTone(freq, t, dur, type, gain, attack = 0.01, filterFreq = null) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (filterFreq) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = filterFreq;
      f.Q.value = 1.2;
      osc.connect(f);
      node = f;
    }
    node.connect(g).connect(this.musicBus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _musicNoise(t, dur, gain, filterType, freq, Q = 0.9) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    f.Q.value = Q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.musicBus);
    src.start(t, Math.random() * 0.6);
    src.stop(t + dur + 0.03);
  }

  _playStep(step, t) {
    const sixteenth = step % 16;
    const bar = Math.floor(step / 16); // 4-bar progression: Am, F, C, G
    const roots = [33, 29, 36, 31]; // A1, F1, C2, G1
    const chords = [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [48, 52, 55, 59], // Cmaj7
      [55, 59, 62, 66], // Gmaj7-ish
    ];
    const root = roots[bar];
    const stepDur = 60 / this.tempo / 4;

    // Kick: four-on-the-floor with a pickup.
    if (sixteenth % 4 === 0 || sixteenth === 14) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
      g.gain.setValueAtTime(sixteenth === 14 ? 0.3 : 0.55, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(this.musicBus);
      o.start(t);
      o.stop(t + 0.25);
    }
    // Snare on 2 and 4.
    if (sixteenth === 4 || sixteenth === 12) {
      this._musicNoise(t, 0.16, 0.24, 'bandpass', 1900, 0.8);
      this._musicTone(190, t, 0.1, 'triangle', 0.11, 0.002);
    }
    // Hats on eighths / sixteenths.
    if (sixteenth % 2 === 0) {
      this._musicNoise(t, 0.045, sixteenth % 4 === 0 ? 0.055 : 0.085, 'highpass', 7200);
    }
    if (sixteenth % 4 === 3) this._musicNoise(t, 0.03, 0.04, 'highpass', 8200);

    // Driving synth bass: pattern of semitone offsets (0, 0, 12, 0, 7, ...).
    const bassPattern = [0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 10, 0, 7, 0, 12, 7];
    const offset = bassPattern[sixteenth];
    const bassFreq = midi(root + offset + 12);
    this._musicTone(bassFreq, t, stepDur * 1.65, 'sawtooth', 0.21, 0.008, 520 + (sixteenth % 4) * 90);
    this._musicTone(bassFreq * 0.5, t, stepDur * 1.7, 'square', 0.09, 0.01, 320);

    // Lush pad at every bar start.
    if (sixteenth === 0) {
      chords[bar].forEach((n, i) => {
        const f = midi(n);
        this._musicTone(f, t, stepDur * 16, 'sawtooth', 0.036, 0.45, 1250);
        this._musicTone(f * 1.005, t + 0.01, stepDur * 16, 'sawtooth', 0.026, 0.5, 1100);
        this._musicTone(f * 0.5, t, stepDur * 16, 'triangle', 0.04, 0.4, 900);
      });
    }

    // Shimmering arpeggio in the second half of each bar.
    const arp = [0, 7, 12, 15, 19, 15, 12, 7, 0, 10, 12, 19, 22, 19, 12, 10];
    if (sixteenth >= 4) {
      const n = chords[bar][1] + 12 + arp[(step + bar * 3) % arp.length];
      const f = midi(n);
      this._musicTone(f, t, stepDur * 1.4, 'triangle', 0.038, 0.012);
      this._musicTone(f * 2, t + stepDur * 0.5, stepDur * 1.2, 'sine', 0.018, 0.012);
    }
  }
}
