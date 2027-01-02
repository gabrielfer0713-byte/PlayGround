// Sintetizador de áudio 100% procedural (WebAudio): trilha synthwave, SFX e loops.
// Nenhum arquivo externo é necessário; o contexto só nasce após o primeiro gesto do usuário.
const NOTE = (midi) => 440 * Math.pow(2, (midi - 69) / 12)

export class AudioEngine {
  constructor() {
    this.ctx = null
    this.musicOn = true
    this.paused = false
    this.musicBus = null
    this.sfxBus = null
    this.loops = {}
    this.step = 0
    this.nextStepTime = 0
    this.timer = null
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try {
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.9
      const comp = this.ctx.createDynamicsCompressor()
      comp.threshold.value = -16
      comp.ratio.value = 5
      this.master.connect(comp).connect(this.ctx.destination)
      this.musicBus = this.ctx.createGain()
      this.musicBus.gain.value = this.musicOn ? 0.3 : 0
      this.musicBus.connect(this.master)
      this.sfxBus = this.ctx.createGain()
      this.sfxBus.gain.value = 0.8
      this.sfxBus.connect(this.master)
      this.noiseBuf = this._makeNoise()
      this._startSequencer()
    } catch (err) {
      console.warn('Audio indisponível:', err)
      this.ctx = null
    }
  }

  _makeNoise() {
    const len = this.ctx.sampleRate * 1.2
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    return buf
  }

  setMusic(on) {
    this.musicOn = on
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime)
      this.musicBus.gain.linearRampToValueAtTime(on ? (this.paused ? 0.14 : 0.3) : 0, this.ctx.currentTime + 0.12)
    }
  }

  setPaused(paused) {
    this.paused = paused
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime)
      this.musicBus.gain.linearRampToValueAtTime(this.musicOn ? (paused ? 0.14 : 0.3) : 0, this.ctx.currentTime + 0.15)
    }
  }

  // ---------- primitivas ----------
  _osc(type, freq, when, dur, gain, { endFreq, attack = 0.008, filter, dest } = {}) {
    if (!this.ctx) return
    const t = Math.max(when ?? this.ctx.currentTime, this.ctx.currentTime)
    const o = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    let node = o
    if (filter) {
      const f = this.ctx.createBiquadFilter()
      f.type = filter.type || 'lowpass'
      f.frequency.value = filter.freq || 1200
      f.Q.value = filter.q || 0.7
      node.connect(f)
      node = f
    }
    node.connect(g).connect(dest || this.sfxBus)
    o.start(t)
    o.stop(t + dur + 0.03)
  }

  _noise(when, dur, gain, { type = 'bandpass', freq = 1200, endFreq, q = 0.8, attack = 0.006, dest } = {}) {
    if (!this.ctx || !this.noiseBuf) return
    const t = Math.max(when ?? this.ctx.currentTime, this.ctx.currentTime)
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    src.loop = true
    const f = this.ctx.createBiquadFilter()
    f.type = type
    f.frequency.setValueAtTime(freq, t)
    if (endFreq) f.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + dur)
    f.Q.value = q
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(dest || this.sfxBus)
    src.start(t, Math.random())
    src.stop(t + dur + 0.05)
  }

  // ---------- trilha ----------
  _startSequencer() {
    this.nextStepTime = this.ctx.currentTime + 0.08
    this.timer = setInterval(() => this._schedule(), 60)
  }

  _schedule() {
    if (!this.ctx) return
    const stepDur = 60 / 112 / 4
    while (this.nextStepTime < this.ctx.currentTime + 0.26) {
      if (!this.paused) this._musicStep(this.step, this.nextStepTime)
      this.nextStepTime += stepDur
      this.step = (this.step + 1) % 64
    }
  }

  _musicStep(step, t) {
    if (!this.musicBus) return
    const bar = Math.floor(step / 16) % 4
    const s = step % 16
    const roots = [40, 36, 43, 38] // E2, C2, G2, D2
    const chords = [
      [52, 55, 59, 64],
      [48, 52, 55, 60],
      [55, 59, 62, 67],
      [50, 54, 57, 62],
    ]
    const root = roots[bar]
    const chord = chords[bar]
    const dest = this.musicBus
    // Bumbo / caixa / chimbal
    if (s % 4 === 0) {
      this._osc('sine', 150, t, 0.22, 0.62, { endFreq: 44, dest })
      this._noise(t, 0.03, 0.16, { type: 'highpass', freq: 2400, dest })
    }
    if (s === 4 || s === 12) {
      this._noise(t, 0.14, 0.22, { type: 'bandpass', freq: 1900, q: 0.9, dest })
      this._osc('triangle', 190, t, 0.08, 0.1, { endFreq: 120, dest })
    }
    if (s % 2 === 1) this._noise(t, 0.035, 0.055, { type: 'highpass', freq: 7000, dest })
    // Baixo pulsante
    if ([0, 2, 3, 6, 8, 10, 11, 14].includes(s)) {
      const oct = s === 6 || s === 14 ? 12 : 0
      this._osc('sawtooth', NOTE(root + oct), t, 0.17, 0.2, {
        endFreq: NOTE(root + oct) * 0.98,
        filter: { type: 'lowpass', freq: 520, q: 4 },
        dest,
      })
      this._osc('square', NOTE(root + oct - 12), t, 0.18, 0.12, { filter: { type: 'lowpass', freq: 260 }, dest })
    }
    // Arpejo
    const arp = [0, 2, 1, 3, 2, 1, 3, 2]
    if (s % 2 === 0) {
      const n = chord[arp[(s / 2) % arp.length]] + 12
      this._osc('triangle', NOTE(n), t, 0.19, 0.075, { endFreq: NOTE(n) * 1.005, dest })
      this._osc('sawtooth', NOTE(n), t, 0.1, 0.022, { filter: { type: 'lowpass', freq: 2800 }, dest })
    }
    // Pad no início de cada compasso
    if (s === 0) {
      chord.forEach((n, i) => {
        this._osc('sawtooth', NOTE(n), t, 2.1, 0.032, {
          attack: 0.35,
          filter: { type: 'lowpass', freq: 900 + i * 120, q: 1.2 },
          dest,
        })
      })
    }
    // Motivo melódico a cada dois compassos
    if (step >= 32 && [0, 4, 7, 10, 12].includes(s)) {
      const mel = [chord[3] + 12, chord[2] + 12, chord[3] + 12, chord[1] + 12, chord[2] + 12]
      const n = mel[[0, 4, 7, 10, 12].indexOf(s)]
      this._osc('triangle', NOTE(n), t, 0.36, 0.09, { dest, attack: 0.02 })
    }
  }

  // ---------- efeitos ----------
  ui() {
    this._osc('triangle', 720, undefined, 0.07, 0.08, { endFreq: 980 })
  }
  punch(heavy = false) {
    this._noise(undefined, heavy ? 0.09 : 0.055, heavy ? 0.28 : 0.2, { type: 'bandpass', freq: heavy ? 900 : 1700, endFreq: 300, q: 1.2 })
    this._osc('sine', heavy ? 150 : 190, undefined, 0.09, 0.28, { endFreq: 55 })
  }
  hit(power = 1) {
    this._osc('triangle', 260 * power, undefined, 0.1, 0.2, { endFreq: 70 })
    this._noise(undefined, 0.08, 0.14, { type: 'highpass', freq: 1800 })
  }
  jump() {
    this._osc('sine', 220, undefined, 0.22, 0.16, { endFreq: 520 })
    this._noise(undefined, 0.12, 0.07, { type: 'highpass', freq: 2500 })
  }
  land() {
    this._osc('sine', 120, undefined, 0.25, 0.4, { endFreq: 40 })
    this._noise(undefined, 0.22, 0.24, { type: 'lowpass', freq: 900, endFreq: 180 })
  }
  boltCharge() {
    this._osc('sawtooth', 180, undefined, 0.32, 0.1, { endFreq: 880, filter: { type: 'bandpass', freq: 1200, q: 3 } })
    this._noise(undefined, 0.3, 0.07, { type: 'highpass', freq: 3000 })
  }
  boltFire() {
    this._osc('sawtooth', 1400, undefined, 0.24, 0.16, { endFreq: 180, filter: { type: 'bandpass', freq: 1600, q: 2 } })
    this._noise(undefined, 0.2, 0.26, { type: 'bandpass', freq: 2200, endFreq: 500, q: 1.5 })
  }
  zap() {
    this._noise(undefined, 0.16, 0.2, { type: 'highpass', freq: 2600 })
    this._osc('square', 860, undefined, 0.1, 0.08, { endFreq: 160 })
  }
  tornadoStart() {
    if (!this.ctx) return
    this.tornadoStop(0.05)
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    src.loop = true
    const f = this.ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 380
    f.Q.value = 1.8
    const lfo = this.ctx.createOscillator()
    const lfoGain = this.ctx.createGain()
    lfo.frequency.value = 7.5
    lfoGain.gain.value = 0.18
    lfo.connect(lfoGain).connect(f.frequency)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, this.ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.32, this.ctx.currentTime + 0.25)
    src.connect(f).connect(g).connect(this.sfxBus)
    src.start()
    lfo.start()
    this.loops.tornado = { src, lfo, gain: g }
    this._osc('sawtooth', 110, undefined, 0.5, 0.1, { endFreq: 260, filter: { type: 'lowpass', freq: 700 } })
  }
  tornadoStop(fade = 0.35) {
    const l = this.loops.tornado
    if (!l || !this.ctx) return
    const t = this.ctx.currentTime
    l.gain.gain.cancelScheduledValues(t)
    l.gain.gain.setValueAtTime(Math.max(0.0001, l.gain.gain.value), t)
    l.gain.gain.exponentialRampToValueAtTime(0.0001, t + fade)
    try { l.src.stop(t + fade + 0.05); l.lfo.stop(t + fade + 0.05) } catch {}
    this.loops.tornado = null
  }
  tornadoBurst() {
    this._noise(undefined, 0.7, 0.5, { type: 'lowpass', freq: 2400, endFreq: 140, q: 0.7 })
    this._osc('sine', 130, undefined, 0.55, 0.45, { endFreq: 34 })
    this._osc('triangle', 320, undefined, 0.4, 0.15, { endFreq: 60 })
  }
  phaseStart() {
    if (!this.ctx) return
    this.phaseStop(0.04)
    const t = this.ctx.currentTime
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.1, t + 0.08)
    const filt = this.ctx.createBiquadFilter()
    filt.type = 'bandpass'
    filt.frequency.value = 1300
    filt.Q.value = 1.1
    const oscs = []
    ;[61, 122, 183].forEach((freq, i) => {
      const o = this.ctx.createOscillator()
      o.type = i === 0 ? 'sawtooth' : 'square'
      o.frequency.value = freq
      const og = this.ctx.createGain()
      og.gain.value = i === 0 ? 0.5 : 0.22
      o.connect(og).connect(filt)
      o.start()
      oscs.push(o)
    })
    const trem = this.ctx.createOscillator()
    const tg = this.ctx.createGain()
    trem.type = 'square'
    trem.frequency.value = 34
    tg.gain.value = 0.045
    const amp = this.ctx.createGain()
    amp.gain.value = 0.055
    trem.connect(tg).connect(amp.gain)
    amp.connect(g)
    filt.connect(g).connect(this.sfxBus)
    trem.start()
    oscs.push(trem)
    this.loops.phase = { oscs, gain: g }
  }
  phaseStop(fade = 0.25) {
    const l = this.loops.phase
    if (!l || !this.ctx) return
    const t = this.ctx.currentTime
    l.gain.gain.cancelScheduledValues(t)
    l.gain.gain.setValueAtTime(Math.max(0.0001, l.gain.gain.value), t)
    l.gain.gain.exponentialRampToValueAtTime(0.0001, t + fade)
    l.oscs.forEach((o) => { try { o.stop(t + fade + 0.05) } catch {} })
    this.loops.phase = null
  }
  timeStopStart() {
    this._osc('sine', 180, undefined, 1.3, 0.6, { endFreq: 26, attack: 0.01 })
    this._osc('sawtooth', 1320, undefined, 0.7, 0.13, { endFreq: 110, filter: { type: 'lowpass', freq: 1600, q: 3 } })
    this._noise(undefined, 0.9, 0.38, { type: 'bandpass', freq: 3200, endFreq: 180, q: 1.1 })
    ;[72, 76, 79, 84].forEach((n, i) => this._osc('sine', NOTE(n), undefined, 1.4, 0.1, { attack: 0.02 + i * 0.01 }))
  }
  timeStopTick(urgent = false) {
    this._osc('square', urgent ? 1500 : 1100, undefined, 0.035, urgent ? 0.12 : 0.07, { endFreq: 700 })
  }
  timeStopRelease() {
    this._noise(undefined, 1.05, 0.62, { type: 'lowpass', freq: 4200, endFreq: 120, q: 0.6 })
    this._osc('sine', 90, undefined, 0.9, 0.65, { endFreq: 28 })
    this._osc('sawtooth', 220, undefined, 0.75, 0.22, { endFreq: 880, filter: { type: 'lowpass', freq: 2400, q: 2 } })
    ;[64, 67, 71, 76, 79].forEach((n, i) => this._osc('triangle', NOTE(n), undefined, 0.7, 0.12, { attack: 0.01 + i * 0.025 }))
  }
  targetDown() {
    this._osc('sawtooth', 560, undefined, 0.55, 0.14, { endFreq: 55, filter: { type: 'lowpass', freq: 900 } })
    this._noise(undefined, 0.35, 0.25, { type: 'bandpass', freq: 1200, endFreq: 150 })
  }
  targetReboot() {
    this._osc('sine', 180, undefined, 0.45, 0.12, { endFreq: 760 })
    this._osc('triangle', 760, undefined, 0.12, 0.08, { endFreq: 980 })
  }
  victory() {
    ;[60, 64, 67, 72, 76, 79].forEach((n, i) => this._osc('triangle', NOTE(n), this.ctx ? this.ctx.currentTime + i * 0.11 : undefined, 0.7, 0.16, { attack: 0.015 }))
  }
  defeat() {
    ;[57, 53, 50, 45].forEach((n, i) => this._osc('sawtooth', NOTE(n), this.ctx ? this.ctx.currentTime + i * 0.16 : undefined, 0.6, 0.14, { filter: { type: 'lowpass', freq: 900 } }))
  }
  stopAllLoops() {
    this.tornadoStop(0.12)
    this.phaseStop(0.12)
  }
}
