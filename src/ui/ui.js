// Controlador de interface: HUD reativo, etiquetas de alvo, popups de dano,
// telas de menu/pausa/configurações/resultado, idiomas e orientação.
import { LANGS, translate, applyTranslations, formatNumber } from '../i18n.js'

const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel))
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const STORAGE_KEY = 'volt-runner.prefs.v1'

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const data = JSON.parse(raw)
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  }
}

function savePrefs(prefs) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)) } catch { /* modo privado */ }
}

function fmtCooldown(v) {
  if (v <= 0.05) return ''
  if (v >= 10) return Math.ceil(v).toString()
  if (v >= 3) return Math.ceil(v).toString()
  return v.toFixed(1)
}

const COOLDOWN_DURATIONS = { p1: 1.05, p2: 1.5, p3: 4.3, p4: 5, ult: 15 }

export class UIController {
  constructor(audio, callbacks = {}) {
    this.audio = audio
    this.callbacks = callbacks
    this.prefs = loadPrefs()

    const validLang = LANGS.some((l) => l.id === this.prefs.lang) ? this.prefs.lang : 'pt'
    this.lang = validLang
    this.orientation = this.prefs.orientation === 'portrait' ? 'portrait' : 'landscape'
    this.musicOn = this.prefs.music !== false
    this.state = 'menu'
    this.settingsMode = null
    this.timeStopActive = false
    this.resultData = null
    this.resultVisible = false
    this._resultToken = 0
    this._popupCount = 0
    this._tagEls = []
    this._tagCache = []
    this._frameCache = {}
    this._toasts = []
    this._buildResultSparks()

    // Elementos principais
    this.shell = $('#shell')
    this.canvas = $('#game-canvas')
    this.loading = $('#loading-screen')
    this.startScreen = $('#start-screen')
    this.hud = $('#hud')
    this.settingsModal = $('#settings-modal')
    this.resultModal = $('#result-modal')
    this.tsOverlay = $('#fx-timestop')
    this.tsCount = $('#ts-count')
    this.tsPending = $('#ts-pending')
    this.flashEl = $('#fx-flash')
    this.tagsLayer = $('#target-tags')
    this.damageLayer = $('#damage-layer')
    this.toastsLayer = $('#toasts')
    this.comboCard = $('#combo-card')
    this.phaseBanner = $('#phase-banner')
    this.locomotionChip = $('#locomotion-chip')
    this.objPips = $('#obj-pips')
    this.timerCard = $('#timer-card')

    this.buttons = {}
    $$('.act-btn', this.hud).forEach((btn) => { this.buttons[btn.dataset.slot] = btn })

    // Pips do objetivo
    this.objPips.innerHTML = ''
    this._pips = []
    for (let i = 0; i < 8; i++) {
      const pip = document.createElement('i')
      this.objPips.appendChild(pip)
      this._pips.push(pip)
    }

    this._applyBasePrefs()
    this._bindEvents()
    this._buildTags()
    this._refreshStaticTexts()
    this.setState('menu')
    window.addEventListener('resize', () => this._scheduleResize(), { passive: true })
    window.visualViewport?.addEventListener('resize', () => this._scheduleResize(), { passive: true })
    window.addEventListener('orientationchange', () => this._scheduleResize())
  }

  // -------------------------------------------------------------------------
  // Preferências e texto
  // -------------------------------------------------------------------------
  _applyBasePrefs() {
    applyTranslations(this.lang)
    document.documentElement.dataset.orientation = this.orientation
    this.shell.dataset.orientation = this.orientation
    this._syncSegmented()
    this._updateMusicUI()
  }

  _refreshStaticTexts() {
    this._updateOrientationNote()
    this._updateMusicNote()
    const timerLabel = $('.timer-card .card-label')
    if (timerLabel) timerLabel.textContent = translate(this.lang, 'timeLabel')
    const scoreLabel = $('.score-card .card-label')
    if (scoreLabel) scoreLabel.textContent = translate(this.lang, 'scoreLabel')
    const hintDesktop = $('.menu-hint')
    if (hintDesktop) hintDesktop.textContent = translate(this.lang, this._isTouch() ? 'hintTouch' : 'hintDesktop')
    const foot = $('.hud-footnote')
    if (foot) foot.textContent = translate(this.lang, this._isTouch() ? 'hintTouch' : 'hintDesktop')
    this._tagEls.forEach((el) => {
      const name = $('.tag-name', el)
      if (name) name.textContent = translate(this.lang, 'targetName')
    })
    this._tagCache = this._tagCache.map(() => ({}))
  }

  _isTouch() {
    return window.matchMedia?.('(hover: none), (pointer: coarse)').matches || 'ontouchstart' in window
  }

  _scheduleResize() {
    if (this._resizeRaf) cancelAnimationFrame(this._resizeRaf)
    this._resizeRaf = requestAnimationFrame(() => {
      this._resizeRaf = 0
      this.callbacks.resize?.()
    })
  }

  _persist() {
    this.prefs = { lang: this.lang, orientation: this.orientation, music: this.musicOn }
    savePrefs(this.prefs)
  }

  setLanguage(lang) {
    if (!LANGS.some((l) => l.id === lang) || lang === this.lang) return
    this.lang = lang
    this._persist()
    applyTranslations(lang)
    this._refreshStaticTexts()
    this._syncSegmented()
    this._updateSettingsModeText()
    this._refreshResultTexts()
    this._frameCache = {}
    this.callbacks.language?.(lang)
  }

  setOrientation(o, notify = true) {
    if (o !== 'portrait' && o !== 'landscape') return
    this.orientation = o
    document.documentElement.dataset.orientation = o
    this.shell.dataset.orientation = o
    this._syncSegmented()
    this._updateOrientationNote()
    this._persist()
    if (notify) {
      this.callbacks.orientation?.(o)
      this._scheduleResize()
      setTimeout(() => this.callbacks.resize?.(), 340)
      setTimeout(() => this.callbacks.resize?.(), 700)
    }
  }

  setMusic(on) {
    this.musicOn = !!on
    this._updateMusicUI()
    this._persist()
    this.audio?.setMusic?.(this.musicOn)
    this.callbacks.music?.(this.musicOn)
  }

  _updateMusicUI() {
    const btn = $('#music-toggle')
    if (!btn) return
    btn.setAttribute('aria-checked', String(this.musicOn))
    btn.classList.toggle('on', this.musicOn)
    btn.classList.toggle('off', !this.musicOn)
    const state = $('#music-state')
    if (state) state.textContent = translate(this.lang, this.musicOn ? 'yes' : 'no')
    this._updateMusicNote()
  }

  _updateMusicNote() {
    const note = $('.music-note')
    if (note) note.textContent = translate(this.lang, 'musicNote')
  }

  _updateOrientationNote() {
    const note = $('#orient-note')
    if (note) note.textContent = translate(this.lang, this.orientation === 'portrait' ? 'orientNotePortrait' : 'orientNoteLandscape')
  }

  _syncSegmented() {
    $$('#lang-seg button').forEach((b) => {
      const on = b.dataset.lang === this.lang
      b.classList.toggle('active', on)
      b.setAttribute('aria-pressed', String(on))
    })
    $$('#orient-seg button').forEach((b) => {
      const on = b.dataset.orient === this.orientation
      b.classList.toggle('active', on)
      b.setAttribute('aria-pressed', String(on))
    })
  }

  // -------------------------------------------------------------------------
  // Eventos de interface
  // -------------------------------------------------------------------------
  _bindEvents() {
    const click = (sel, fn) => {
      const el = typeof sel === 'string' ? $(sel) : sel
      if (!el) return
      el.addEventListener('click', (e) => {
        e.preventDefault()
        this.audio?.ui?.()
        fn(e)
      })
    }

    click('#btn-start', () => this.callbacks.start?.())
    click('#btn-menu-settings', () => this.openSettings('menu'))
    click('#btn-menu-gear', () => this.openSettings('menu'))
    click('#btn-gear', () => this.callbacks.pause?.())
    click('#btn-settings-close', () => this._closeSettingsRequest())
    click('#btn-resume', () => this._closeSettingsRequest())
    click('#btn-restart', () => this.callbacks.restart?.())
    click('#btn-result-menu', () => this.callbacks.menu?.())
    click('#btn-result-again', () => this.callbacks.restart?.())

    $$('#lang-seg button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio?.ui?.()
        this.setLanguage(btn.dataset.lang)
      })
    })
    $$('#orient-seg button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio?.ui?.()
        this.setOrientation(btn.dataset.orient, true)
      })
    })
    click('#music-toggle', () => this.setMusic(!this.musicOn))

    // Clique no fundo escuro dos modais
    this.settingsModal?.addEventListener('pointerdown', (e) => {
      if (e.target === this.settingsModal) this._closeSettingsRequest()
    })
    this.resultModal?.addEventListener('pointerdown', (e) => {
      if (e.target === this.resultModal) return
    })
    // Bloqueia gestos de rolagem/zoom dentro do shell
    this.shell?.addEventListener('touchmove', (e) => {
      if (e.target === this.canvas) e.preventDefault()
    }, { passive: false })
    this.shell?.addEventListener('gesturestart', (e) => e.preventDefault())
    // Detecta toque para aplicar dicas/estilos
    window.addEventListener('touchstart', () => {
      this.shell.classList.add('is-touch')
      this._refreshStaticTexts()
    }, { once: true, passive: true })
  }

  _closeSettingsRequest() {
    if (this.settingsMode === 'pause') this.callbacks.resume?.()
    else this.closeSettings()
  }

  openSettings(mode = 'menu') {
    this.settingsMode = mode
    // Reforça traduções estáticas antes de aplicar os textos específicos do modo.
    applyTranslations(this.lang)
    this._updateSettingsModeText()
    this.settingsModal?.classList.remove('hidden')
    this.settingsModal?.setAttribute('aria-hidden', 'false')
    this.shell.classList.add('modal-open')
    this._syncSegmented()
    this._updateMusicUI()
    this._refreshStaticTexts()
  }

  closeSettings() {
    if (this.settingsMode === 'pause') {
      // Garante que o jogo volte a rodar se o modal for fechado por código.
      this.callbacks.resume?.()
    }
    this.settingsMode = null
    this.settingsModal?.classList.add('hidden')
    this.settingsModal?.setAttribute('aria-hidden', 'true')
    this.shell.classList.remove('modal-open')
  }

  /** Chamado pelo jogo em pause()/resume(). */
  setPaused(paused) {
    if (paused) {
      if (this.state === 'playing') this.setState('paused')
      if (!this.settingsMode) this.openSettings('pause')
    } else {
      if (this.settingsMode === 'pause') {
        this.settingsMode = null
        this.settingsModal?.classList.add('hidden')
        this.settingsModal?.setAttribute('aria-hidden', 'true')
        this.shell.classList.remove('modal-open')
      }
      if (this.state === 'paused') this.setState('playing')
    }
  }

  _updateSettingsModeText() {
    if (!this.settingsMode) return
    const title = $('#settings-title')
    const sub = $('.modal-head-text p')
    const resumeLabel = $('#btn-resume span')
    if (title) title.textContent = translate(this.lang, this.settingsMode === 'pause' ? 'pauseTitle' : 'settings')
    if (sub) sub.textContent = translate(this.lang, this.settingsMode === 'pause' ? 'pauseSub' : 'settingsSub')
    if (resumeLabel) resumeLabel.textContent = translate(this.lang, this.settingsMode === 'pause' ? 'resume' : 'close')
  }

  // -------------------------------------------------------------------------
  // Estados de tela
  // -------------------------------------------------------------------------
  setState(state) {
    this.state = state
    this.shell.dataset.state = state
    document.body.dataset.state = state
    const inGame = state !== 'menu'
    this.hud?.setAttribute('aria-hidden', String(!inGame))
    this.startScreen?.setAttribute('aria-hidden', String(inGame))
    this.shell.classList.toggle('in-game', inGame)
    this.shell.classList.toggle('in-menu', !inGame)
    if (state === 'menu') {
      this.shell.classList.remove('is-superrun', 'is-vibrating', 'is-timestop', 'is-casting')
    }
  }

  hideModalsForStart() {
    this._resultToken++
    this.resultVisible = false
    this.resultModal?.classList.add('hidden')
    this.resultModal?.setAttribute('aria-hidden', 'true')
    this.settingsMode = null
    this.settingsModal?.classList.add('hidden')
    this.settingsModal?.setAttribute('aria-hidden', 'true')
    this.shell.classList.remove('modal-open')
    this.timeStop(false)
    this._frameCache = {}
    this.setState('playing')
  }

  // -------------------------------------------------------------------------
  // HUD por quadro
  // -------------------------------------------------------------------------
  updateHUD(info) {
    const lang = this.lang
    const cache = this._frameCache

    // Objetivo e pips
    const countTxt = `${info.kills}/${info.needed}`
    if (cache.count !== countTxt) {
      cache.count = countTxt
      const el = $('#obj-count')
      if (el) el.textContent = countTxt
      this._pips.forEach((p, i) => p.classList.toggle('done', i < info.kills))
    }

    // Tempo
    const totalSec = Math.max(0, Math.ceil(info.timeLeft))
    const timeTxt = `${String(Math.floor(totalSec / 60)).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`
    if (cache.timeTxt !== timeTxt) {
      cache.timeTxt = timeTxt
      const el = $('#timer-digits')
      if (el) el.textContent = timeTxt
    }
    const low = info.timeLeft <= 20
    const critical = info.timeLeft <= 10
    if (cache.low !== low) { cache.low = low; this.timerCard?.classList.toggle('is-low', low) }
    if (cache.critical !== critical) { cache.critical = critical; this.timerCard?.classList.toggle('is-critical', critical) }

    // Pontuação
    const scoreTxt = formatNumber(info.score)
    if (cache.score !== scoreTxt) {
      cache.score = scoreTxt
      const el = $('#score-digits')
      if (el) el.textContent = scoreTxt
    }

    // Combo
    const comboShow = info.combo >= 2 && info.comboTimer > 0 && info.state === 'playing'
    if (cache.comboShow !== comboShow) {
      cache.comboShow = comboShow
      this.comboCard?.classList.toggle('show', comboShow)
    }
    if (comboShow) {
      if (cache.combo !== info.combo) {
        cache.combo = info.combo
        const v = $('#combo-value')
        if (v) v.textContent = String(info.combo)
      }
      const mult = (1 + Math.min(info.combo, 120) * 0.02).toFixed(1)
      if (cache.mult !== mult) {
        cache.mult = mult
        const m = $('#combo-mult')
        if (m) m.textContent = `x${mult}`
      }
      const fill = clamp01(info.comboTimer / 2.4)
      const rounded = Math.round(fill * 100)
      if (cache.comboFill !== rounded) {
        cache.comboFill = rounded
        const bar = $('#combo-bar-fill')
        if (bar) bar.style.width = `${rounded}%`
      }
    }

    // Poderes / botões
    this._updateSlot('p1', { cd: info.cooldowns.p1, max: COOLDOWN_DURATIONS.p1, active: info.active.p1 })
    this._updateSlot('p2', { cd: info.cooldowns.p2, max: COOLDOWN_DURATIONS.p2, active: info.active.p2 })
    this._updateSlot('p3', { cd: info.cooldowns.p3, max: COOLDOWN_DURATIONS.p3, active: info.active.p3 })
    this._updateSlot('p4', {
      cd: info.cooldowns.p4,
      max: info.active.p4 ? 7 : 5,
      active: info.active.p4,
      showTime: true,
    })
    this._updateSlot('ult', {
      cd: info.cooldowns.ult,
      max: info.active.ult && info.tsActive ? 10 : 15,
      active: info.active.ult && info.tsActive,
      casting: info.active.ult && !info.tsActive,
      showTime: info.active.ult && info.tsActive,
    })

    // Banner da vibração
    const phaseShow = !!info.phaseActive
    if (cache.phaseShow !== phaseShow) {
      cache.phaseShow = phaseShow
      this.phaseBanner?.classList.toggle('show', phaseShow)
      this.shell.classList.toggle('is-vibrating', phaseShow)
    }
    if (phaseShow) {
      const pTxt = `${Math.max(0, info.phaseTime).toFixed(1)}s`
      if (cache.phaseTxt !== pTxt) {
        cache.phaseTxt = pTxt
        const el = $('#phase-time')
        if (el) el.textContent = pTxt
      }
    }

    // Locomoção
    const modeMap = { Walk: 'walk', Jog: 'jog', SuperRun: 'superRun' }
    const modeKey = modeMap[info.mode]
    const locShow = !!modeKey && info.state === 'playing'
    if (cache.locShow !== locShow) {
      cache.locShow = locShow
      this.locomotionChip?.classList.toggle('show', locShow)
    }
    const superRun = info.state === 'playing' && info.mode === 'SuperRun'
    if (cache.superRun !== superRun) {
      cache.superRun = superRun
      this.shell.classList.toggle('is-superrun', superRun)
    }
    if (locShow) {
      const modeTxt = translate(lang, modeKey)
      if (cache.modeTxt !== modeTxt) {
        cache.modeTxt = modeTxt
        const el = $('#locomotion-text')
        if (el) el.textContent = modeTxt
      }
      const fast = info.mode === 'SuperRun' ? 'super' : info.mode === 'Jog' ? 'jog' : 'walk'
      if (cache.locFast !== fast) {
        cache.locFast = fast
        this.locomotionChip.dataset.mode = fast
      }
    }

    // Overlay da parada temporal
    const tsTxt = Math.max(0, info.tsTime).toFixed(1)
    if (cache.tsTxt !== tsTxt) {
      cache.tsTxt = tsTxt
      if (this.tsCount) this.tsCount.textContent = tsTxt
    }
    const pendTxt = formatNumber(info.tsPending)
    if (cache.pendTxt !== pendTxt) {
      cache.pendTxt = pendTxt
      if (this.tsPending) this.tsPending.textContent = pendTxt
    }
  }

  _updateSlot(slot, { cd = 0, max = 1, active = false, casting = false, showTime = false }) {
    const btn = this.buttons[slot]
    if (!btn) return
    const remaining = Math.max(0, cd)
    const cooling = !active && !casting && remaining > 0.05
    let ratio = 0
    if (cooling) ratio = clamp01(remaining / max)
    else if (active && showTime) ratio = clamp01(remaining / max)

    const stateKey = `${active ? 1 : 0}${cooling ? 1 : 0}${casting ? 1 : 0}`
    if (btn.dataset._state !== stateKey) {
      btn.dataset._state = stateKey
      btn.classList.toggle('is-active', active)
      btn.classList.toggle('is-cooling', cooling)
      btn.classList.toggle('is-ready', !active && !cooling && !casting)
      btn.classList.toggle('is-casting', casting)
    }
    const ratioStr = ratio.toFixed(3)
    if (btn.dataset._ratio !== ratioStr) {
      btn.dataset._ratio = ratioStr
      btn.style.setProperty('--cd', ratioStr)
    }
    const label = active || casting ? (showTime ? fmtCooldown(remaining) : '') : cooling ? fmtCooldown(remaining) : ''
    if (btn.dataset._label !== label) {
      btn.dataset._label = label
      const cdEl = btn.querySelector('.act-cd')
      if (cdEl) cdEl.textContent = label
    }
    btn.setAttribute('aria-disabled', String(cooling || casting))
  }

  // -------------------------------------------------------------------------
  // Etiquetas dos alvos
  // -------------------------------------------------------------------------
  _buildTags() {
    if (!this.tagsLayer) return
    for (let i = 0; i < 8; i++) {
      const el = document.createElement('div')
      el.className = 'target-tag'
      el.innerHTML = `
        <span class="tag-name"></span>
        <div class="tag-bar"><i class="tag-pending"></i><b class="tag-fill"></b></div>
      `
      this.tagsLayer.appendChild(el)
      this._tagEls.push(el)
      this._tagCache.push({})
    }
  }

  updateTags(tags) {
    for (let i = 0; i < this._tagEls.length; i++) {
      const el = this._tagEls[i]
      const t = tags[i]
      if (!t) {
        if (this._tagCache[i].visible !== false) {
          el.classList.remove('visible')
          this._tagCache[i].visible = false
        }
        continue
      }
      const c = this._tagCache[i]
      if (c.visible !== !!t.visible) {
        c.visible = !!t.visible
        el.classList.toggle('visible', !!t.visible)
      }
      if (!t.visible) continue
      const pos = `${t.x.toFixed(1)},${t.y.toFixed(1)}`
      if (c.pos !== pos) {
        c.pos = pos
        el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) translate(-50%, -100%)`
      }
      const dead = !!t.dead || t.state === 'recovering'
      if (c.dead !== dead) {
        c.dead = dead
        el.classList.toggle('dead', dead)
        const name = el.querySelector('.tag-name')
        if (name) name.textContent = dead ? translate(this.lang, 'resetting') : translate(this.lang, 'targetName')
      }
      const hpPct = Math.round(clamp01(t.hp / t.maxHp) * 100)
      if (c.hpPct !== hpPct) {
        c.hpPct = hpPct
        const fill = el.querySelector('.tag-fill')
        if (fill) fill.style.width = `${hpPct}%`
      }
      const pendPct = Math.round(clamp01(t.pending / t.maxHp) * 100)
      if (c.pendPct !== pendPct) {
        c.pendPct = pendPct
        const pend = el.querySelector('.tag-pending')
        if (pend) pend.style.width = `${pendPct}%`
        el.classList.toggle('has-pending', pendPct > 0)
      }
    }
  }

  // -------------------------------------------------------------------------
  // Popups de dano e toasts
  // -------------------------------------------------------------------------
  popup(data) {
    if (!this.damageLayer) return
    const el = document.createElement('div')
    const kind = data.kind || 'dmg'
    el.className = `popup popup-${kind}${data.small ? ' small' : ''}${data.big ? ' big' : ''}`
    let text = ''
    if (data.key === 'dummyDown') text = `${translate(this.lang, 'dummyDown')}  +${data.value ?? 0}`
    else if (data.key === 'releasedTotal') text = `${translate(this.lang, 'released')}  +${data.value ?? 0}`
    else if (data.key) text = translate(this.lang, data.key)
    else text = data.text ?? ''
    el.textContent = text
    const jitter = (Math.random() - 0.5) * 30
    el.style.left = `${data.x + jitter}px`
    el.style.top = `${data.y}px`
    el.style.setProperty('--rot', `${(Math.random() - 0.5) * 8}deg`)
    this.damageLayer.appendChild(el)
    this._popupCount++
    const remove = () => {
      if (el.isConnected) { el.remove(); this._popupCount-- }
    }
    el.addEventListener('animationend', remove, { once: true })
    setTimeout(remove, 1250)
    // Limita a quantidade de elementos simultâneos
    while (this.damageLayer.children.length > 36) {
      this.damageLayer.firstElementChild?.remove()
      this._popupCount = Math.max(0, this._popupCount - 1)
    }
  }

  toast(key, type = 'power') {
    if (!this.toastsLayer) return
    const iconId = type === 'timestop' ? '#i-clock' : type === 'phase' ? '#i-wave' : '#i-tornado'
    const el = document.createElement('div')
    el.className = `toast toast-${type}`
    el.innerHTML = `<span class="toast-ico"><svg><use href="${iconId}"/></svg></span><span class="toast-text"></span>`
    el.querySelector('.toast-text').textContent = translate(this.lang, key)
    this.toastsLayer.appendChild(el)
    this._toasts.push(el)
    while (this._toasts.length > 3) {
      const old = this._toasts.shift()
      old.remove()
    }
    requestAnimationFrame(() => el.classList.add('show'))
    setTimeout(() => {
      el.classList.remove('show')
      el.classList.add('hide')
      setTimeout(() => {
        el.remove()
        const idx = this._toasts.indexOf(el)
        if (idx >= 0) this._toasts.splice(idx, 1)
      }, 320)
    }, 1900)
  }

  flash(color = 'gold') {
    if (!this.flashEl) return
    this.flashEl.dataset.flash = color
    this.flashEl.classList.remove('go')
    // Força o reinício da animação CSS.
    void this.flashEl.offsetWidth
    this.flashEl.classList.add('go')
  }

  timeStop(on) {
    this.timeStopActive = !!on
    this.tsOverlay?.classList.toggle('active', !!on)
    this.shell.classList.toggle('is-timestop', !!on)
    if (on) {
      this.uiTick = performance.now()
    }
  }

  // -------------------------------------------------------------------------
  // Fim de jogo
  // -------------------------------------------------------------------------
  _buildResultSparks() {
    const burst = $('.result-burst')
    if (!burst) return
    burst.innerHTML = ''
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i')
      s.className = 'r-spark'
      const a = (360 / 18) * i + (i % 3) * 4
      const d = 74 + (i % 5) * 14
      s.style.setProperty('--a', `${a}deg`)
      s.style.setProperty('--d', `${d}px`)
      s.style.animationDelay = `${(i % 6) * 0.08}s`
      burst.appendChild(s)
    }
  }

  _refreshResultTexts() {
    if (!this.resultData) return
    const d = this.resultData
    const win = d.result === 'victory'
    const title = $('#result-title')
    const sub = $('#result-sub')
    if (title) title.textContent = translate(this.lang, win ? 'victory' : 'defeat')
    if (sub) sub.textContent = translate(this.lang, win ? 'victorySub' : 'defeatSub')
    this._fillResultStats(d)
  }

  _fillResultStats(d) {
    const set = (id, text) => { const el = $(id); if (el) el.textContent = text }
    set('#stat-score', formatNumber(d.score))
    set('#stat-time', `${Math.max(0, Math.ceil(d.timeLeft))}s`)
    set('#stat-combo', String(d.bestCombo))
    set('#stat-damage', formatNumber(d.totalDamage))
    set('#stat-retained', formatNumber(d.retainedTotal))
    set('#stat-kills', `${d.kills}/${d.needed}`)
  }

  onGameEnd(data) {
    this.resultData = data
    const win = data.result === 'victory'
    this.setState(data.result)
    this.resultVisible = false
    const card = $('.result-card')
    const badge = $('#result-badge')
    const kicker = $('.result-kicker')
    card?.classList.toggle('win', win)
    card?.classList.toggle('lose', !win)
    if (badge) {
      const use = badge.querySelector('use')
      if (use) use.setAttribute('href', win ? '#i-trophy' : '#i-clock')
    }
    if (kicker) kicker.textContent = translate(this.lang, 'trialTag')
    this._refreshResultTexts()
    this.flash(win ? 'release' : 'red')
    this._resultToken++
    const token = this._resultToken
    setTimeout(() => {
      if (token !== this._resultToken) return
      this.resultVisible = true
      this.resultModal?.classList.remove('hidden')
      this.resultModal?.setAttribute('aria-hidden', 'false')
      this.shell.classList.add('result-open')
    }, 420)
  }

  // -------------------------------------------------------------------------
  // Carregamento
  // -------------------------------------------------------------------------
  finishLoading() {
    if (!this.loading) return
    this.loading.classList.add('done')
    setTimeout(() => { this.loading?.remove() }, 900)
  }

  showLoadError(message) {
    if (!this.loading) return
    this.loading.classList.add('error')
    const text = $('.loader-text')
    if (text) text.textContent = message
  }
}
