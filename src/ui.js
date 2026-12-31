import { LOCALES, DEFAULT_LOCALE, setLocale, applyTranslations, t, getLocale } from './i18n.js';

/**
 * ui.js — HUD, pause/settings menu, localization, orientation layouts,
 * touch power buttons and floating combat text.
 *
 * All hot-path DOM updates go through tiny caches so the 60fps loop only
 * touches the DOM when a displayed value actually changes.
 */

const SETTINGS_KEY = 'volt-phantom.settings.v1';

export function loadSettings() {
  const defaultOrientation = window.innerWidth < window.innerHeight ? 'portrait' : 'landscape';
  const settings = {
    lang: DEFAULT_LOCALE,
    orientation: defaultOrientation,
    orientationManual: false,
    music: true,
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (LOCALES.some((l) => l.code === saved.lang)) settings.lang = saved.lang;
      if (saved.orientation === 'portrait' || saved.orientation === 'landscape') settings.orientation = saved.orientation;
      if (typeof saved.orientationManual === 'boolean') settings.orientationManual = saved.orientationManual;
      if (typeof saved.music === 'boolean') settings.music = saved.music;
    }
  } catch { /* corrupted / blocked storage: fall back to defaults */ }
  return settings;
}

function saveSettings(settings) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}

const COOLDOWN_IDS = ['p1', 'p2', 'p3', 'p4', 'ult'];

export class UI {
  constructor({ game, stage, audio, settings }) {
    this.game = game;
    this.stage = stage;
    this.audio = audio;
    this.settings = settings;

    // ----- cached DOM references
    const $ = (id) => document.getElementById(id);
    this.body = document.body;
    this.hud = $('hud');
    this.scoreEl = $('score-value');
    this.bestEl = $('best-value');
    this.koEl = $('ko-value');
    this.comboCard = $('combo-card');
    this.comboValue = $('combo-value');
    this.comboFill = $('combo-bar-fill');
    this.timePill = $('time-pill');
    this.timeLeftEl = $('time-left');
    this.timeProgress = $('time-progress');
    this.retainedEl = $('retained-value');
    this.vibPill = $('vib-pill');
    this.vibLeftEl = $('vib-left');
    this.vibProgress = $('vib-progress');
    this.toastStack = $('toast-stack');
    this.floatLayer = $('float-layer');
    this.fxFlash = $('fx-flash');
    this.gearBtn = $('settings-open');
    this.modal = $('settings-modal');
    this.closeBtn = $('settings-close');
    this.langSeg = $('lang-seg');
    this.orientSeg = $('orient-seg');
    this.musicSeg = $('music-seg');
    this.resetBtn = $('reset-arena');
    this.resumeBtn = $('resume-btn');
    this.orientBtns = [...this.orientSeg.querySelectorAll('[data-orient]')];
    this.musicBtns = [...this.musicSeg.querySelectorAll('[data-music]')];

    this.powerBtns = new Map();
    document.querySelectorAll('.power-btn[data-power]').forEach((btn) => {
      this.powerBtns.set(btn.dataset.power, btn);
    });

    // ----- update caches
    this._textCache = new Map();
    this._styleCache = new WeakMap();
    this._classCache = new WeakMap();
    this._scorePopTimer = null;
    this._superOn = false;

    // ----- localization selector
    this._buildLanguageButtons();
    setLocale(this.settings.lang);
    applyTranslations(document);
    this._refreshSettingButtons();

    // ----- events
    this._bindEvents();
    this.applyOrientation();
  }

  // ============================================================ localization
  _buildLanguageButtons() {
    this.langBtns = [];
    for (const loc of LOCALES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn';
      btn.dataset.lang = loc.code;
      btn.textContent = loc.label;
      btn.lang = loc.code;
      btn.addEventListener('click', () => this.setLanguage(loc.code));
      this.langSeg.appendChild(btn);
      this.langBtns.push(btn);
    }
  }

  setLanguage(code) {
    if (!LOCALES.some((l) => l.code === code) || code === getLocale()) return;
    this.settings.lang = code;
    setLocale(code);
    applyTranslations(document);
    this._refreshSettingButtons();
    saveSettings(this.settings);
    // Dynamic strings (timers + suffixes) need to be recomputed in the new locale.
    this._textCache.clear();
    this.audio.ui();
  }

  setOrientation(value, manual = true) {
    if (value !== 'portrait' && value !== 'landscape') return;
    this.settings.orientation = value;
    if (manual) this.settings.orientationManual = true;
    applyTranslations(document); // no-op for orientation; keeps boot/HUD synced
    this.applyOrientation();
    this._refreshSettingButtons();
    saveSettings(this.settings);
    this.audio.ui();
  }

  applyOrientation() {
    const portrait = this.settings.orientation === 'portrait';
    this.body.classList.toggle('orientation-portrait', portrait);
    this.body.classList.toggle('orientation-landscape', !portrait);
  }

  _autoOrientation() {
    if (this.settings.orientationManual) return;
    const next = window.innerWidth < window.innerHeight ? 'portrait' : 'landscape';
    if (next !== this.settings.orientation) {
      this.settings.orientation = next;
      this.applyOrientation();
      this._refreshSettingButtons();
      saveSettings(this.settings);
    }
  }

  setMusic(on) {
    this.settings.music = !!on;
    this.audio.setMusic(!!on);
    this._refreshSettingButtons();
    saveSettings(this.settings);
    this.audio.ui();
  }

  _refreshSettingButtons() {
    this.langBtns.forEach((btn) => {
      const selected = btn.dataset.lang === this.settings.lang;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    this.orientBtns.forEach((btn) => {
      const selected = btn.dataset.orient === this.settings.orientation;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
    this.musicBtns.forEach((btn) => {
      const selected = (btn.dataset.music === 'true') === this.settings.music;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });
  }

  // =================================================================== events
  _bindEvents() {
    this.gearBtn.addEventListener('click', () => this.openSettings());
    this.closeBtn.addEventListener('click', () => this.closeSettings());
    this.resumeBtn.addEventListener('click', () => this.closeSettings());
    this.modal.addEventListener('pointerdown', (e) => {
      if (e.target === this.modal) this.closeSettings();
    });
    this.resetBtn.addEventListener('click', () => {
      this.game.resetArena();
      this.closeSettings();
    });

    this.orientBtns.forEach((btn) => {
      btn.addEventListener('click', () => this.setOrientation(btn.dataset.orient, true));
    });
    this.musicBtns.forEach((btn) => {
      btn.addEventListener('click', () => this.setMusic(btn.dataset.music === 'true'));
    });

    // Power buttons: pointerdown for instant response, click only for keyboard.
    for (const [id, btn] of this.powerBtns) {
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button > 0) return;
        e.preventDefault();
        this.audio.unlock();
        this.game.handlePower(id);
      });
      btn.addEventListener('click', (e) => {
        if (e.detail !== 0) return; // pointer clicks already handled on pointerdown
        this.audio.unlock();
        this.game.handlePower(id);
      });
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    window.addEventListener('resize', () => this._autoOrientation());
    window.addEventListener('orientationchange', () => this._autoOrientation());

    // Make sure the best score is persisted when leaving the page.
    window.addEventListener('pagehide', () => {
      try { localStorage.setItem('volt-phantom.best.v1', String(this.game.best)); } catch { /* ignore */ }
    });
  }

  // ============================================================ pause / modal
  openSettings() {
    if (this.modal.classList.contains('open')) return;
    this.game.setPaused(true);
    this.modal.classList.add('open');
    this.modal.setAttribute('aria-hidden', 'false');
    this.body.classList.add('modal-open');
    this._refreshSettingButtons();
    this.audio.ui();
    window.setTimeout(() => {
      if (this.modal.classList.contains('open')) {
        try { this.closeBtn.focus({ preventScroll: true }); } catch { /* noop */ }
      }
    }, 80);
  }

  closeSettings() {
    if (!this.modal.classList.contains('open')) return;
    this.modal.classList.remove('open');
    this.modal.setAttribute('aria-hidden', 'true');
    this.body.classList.remove('modal-open');
    this.game.setPaused(false);
    this.audio.ui();
    // Drop focus so Space/Enter go back to gameplay (jump / ultimate) instead
    // of re-activating the gear or a menu button.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  togglePause() {
    if (this.modal.classList.contains('open')) this.closeSettings();
    else this.openSettings();
  }

  // ============================================================== feedback FX
  toast(text, variant = '') {
    if (!this.toastStack) return;
    const el = document.createElement('div');
    el.className = `toast ${variant}`.trim();
    el.textContent = text;
    while (this.toastStack.children.length >= 3) this.toastStack.firstElementChild.remove();
    this.toastStack.appendChild(el);
    window.setTimeout(() => el.remove(), 1750);
  }

  flashScreen() {
    if (!this.fxFlash || typeof this.fxFlash.animate !== 'function') return;
    this.fxFlash.animate(
      [{ opacity: 0.82 }, { opacity: 0.35, offset: 0.25 }, { opacity: 0 }],
      { duration: 620, easing: 'ease-out' },
    );
  }

  spawnFloat(x, y, text, variant = '', suffix = '') {
    if (!this.floatLayer) return;
    while (this.floatLayer.children.length >= 34) this.floatLayer.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = `float-text ${variant}`.trim();
    el.style.left = `${x.toFixed(1)}px`;
    el.style.top = `${y.toFixed(1)}px`;
    const main = document.createElement('span');
    main.textContent = text;
    el.appendChild(main);
    if (suffix) {
      const small = document.createElement('small');
      small.textContent = suffix;
      el.appendChild(small);
    }
    this.floatLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 1050);
  }

  markPressed(id) {
    const btn = this.powerBtns.get(id);
    if (!btn) return;
    btn.classList.add('pressed');
    window.clearTimeout(btn._pressTimer);
    btn._pressTimer = window.setTimeout(() => btn.classList.remove('pressed'), 130);
  }

  denyPower(id) {
    const btn = this.powerBtns.get(id);
    if (!btn) return;
    btn.classList.remove('denied');
    // Force a reflow so the shake animation can restart immediately.
    void btn.offsetWidth;
    btn.classList.add('denied');
    window.clearTimeout(btn._denyTimer);
    btn._denyTimer = window.setTimeout(() => btn.classList.remove('denied'), 360);
  }

  bumpCombo() {
    if (!this.comboCard) return;
    this.comboCard.classList.remove('bump');
    void this.comboCard.offsetWidth;
    this.comboCard.classList.add('bump');
    window.clearTimeout(this._comboBumpTimer);
    this._comboBumpTimer = window.setTimeout(() => this.comboCard.classList.remove('bump'), 240);
  }

  onArenaReset() {
    this.floatLayer.replaceChildren();
    this.toastStack.replaceChildren();
    this._textCache.clear();
    this._styleCache = new WeakMap();
    this._classCache = new WeakMap();
    this._superOn = false;
    this.body.classList.remove('super-run');
    if (this.comboCard) this.comboCard.classList.remove('bump');
  }

  // ============================================================ DOM cache utils
  _setText(el, value) {
    if (!el) return;
    if (this._textCache.get(el) === value) return;
    this._textCache.set(el, value);
    el.textContent = value;
  }

  _setStyle(el, prop, value) {
    if (!el) return;
    let bag = this._styleCache.get(el);
    if (!bag) { bag = {}; this._styleCache.set(el, bag); }
    if (bag[prop] === value) return;
    bag[prop] = value;
    if (prop.startsWith('--')) el.style.setProperty(prop, value);
    else el.style[prop] = value;
  }

  _setClass(el, cls, on) {
    if (!el) return;
    let bag = this._classCache.get(el);
    if (!bag) { bag = {}; this._classCache.set(el, bag); }
    if (bag[cls] === on) return;
    bag[cls] = on;
    el.classList.toggle(cls, on);
  }

  // ================================================================ per frame
  update() {
    const g = this.game;
    const p = g.player;
    const ts = g.timeStop;

    // Score / best / KOs.
    const scoreStr = String(g.score);
    if (this._textCache.get(this.scoreEl) !== scoreStr) {
      this._setText(this.scoreEl, scoreStr);
      if (g.score > 0) {
        this.scoreEl.classList.remove('pop');
        void this.scoreEl.offsetWidth;
        this.scoreEl.classList.add('pop');
        window.clearTimeout(this._scorePopTimer);
        this._scorePopTimer = window.setTimeout(() => this.scoreEl.classList.remove('pop'), 230);
      }
    }
    this._setText(this.bestEl, String(g.best));
    this._setText(this.koEl, String(g.ko));

    // Combo.
    const comboActive = g.combo > 0;
    this._setClass(this.comboCard, 'active', comboActive);
    this._setText(this.comboValue, `x${g.combo}`);
    this._setStyle(
      this.comboFill, 'transform',
      `scaleX(${comboActive ? Math.max(0, Math.min(1, g.comboTimer / g.comboWindow)).toFixed(3) : 0})`,
    );

    // Time Stop pill.
    this._setClass(this.timePill, 'show', ts.active);
    if (ts.active) {
      this._setText(this.timeLeftEl, `${ts.timeLeft.toFixed(1)}${t('status.seconds')}`);
      this._setStyle(this.timeProgress, '--progress', (ts.timeLeft / ts.duration).toFixed(3));
      this._setText(this.retainedEl, String(Math.round(ts.retained)));
    }

    // Molecular Vibration pill.
    const vibActive = p.vibration.active;
    this._setClass(this.vibPill, 'show', vibActive);
    if (vibActive) {
      this._setText(this.vibLeftEl, `${Math.max(0, p.vibration.timeLeft).toFixed(1)}${t('status.seconds')}`);
      this._setStyle(this.vibProgress, '--progress', (Math.max(0, p.vibration.timeLeft) / p.vibration.duration).toFixed(3));
    }

    // Power buttons: cooling radial sweep or live active countdown.
    for (const id of COOLDOWN_IDS) {
      const btn = this.powerBtns.get(id);
      if (!btn) continue;
      const st = g.getPowerState(id);
      const timerEl = btn.querySelector('.power-timer');
      if (st.active) {
        this._setClass(btn, 'active', true);
        this._setClass(btn, 'cooling', false);
        this._setText(timerEl, Math.max(0, st.activeLeft).toFixed(1));
      } else if (st.cooldown > 0) {
        this._setClass(btn, 'active', false);
        this._setClass(btn, 'cooling', true);
        this._setStyle(btn, '--cd', Math.max(0, Math.min(1, st.cooldown / st.cooldownTotal)).toFixed(3));
        this._setText(timerEl, st.cooldown.toFixed(1));
      } else {
        this._setClass(btn, 'active', false);
        this._setClass(btn, 'cooling', false);
        this._setStyle(btn, '--cd', '0');
        this._setText(timerEl, '');
      }
    }

    // Super-run tag under the joystick.
    const superOn = p.speed > 15.8 && !p.action;
    if (superOn !== this._superOn) {
      this._superOn = superOn;
      this.body.classList.toggle('super-run', superOn);
    }
  }
}
