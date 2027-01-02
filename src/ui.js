import { LOCALES, DEFAULT_LOCALE, setLocale, applyTranslations, t, getLocale } from './i18n.js';
import { CHARACTER_LIST, getCharacter, POWER_IDS, POWER_KEY_HINTS } from './characters.js';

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
    this.runBtn = $('run-btn');
    this.flightControls = $('flight-controls');
    this.flightBtns = [...document.querySelectorAll('.flight-btn[data-flight]')];

    // ----- character roster / status pills
    this.charTrigger = $('character-open');
    this.charTriggerFace = $('character-trigger-face');
    this.charTriggerName = $('character-trigger-name');
    this.charWheel = $('char-wheel');
    this.charWheelDial = $('char-wheel-dial');
    this.charWheelCenter = $('char-wheel-center');
    this.charWheelDetail = $('char-wheel-detail');
    this.charWheelClose = $('char-wheel-close');
    this.charWheelDone = $('char-wheel-done');
    this.freezePill = $('freeze-pill');
    this.freezeLeftEl = $('freeze-left');
    this.freezeProgress = $('freeze-progress');
    this.flightPill = $('flight-pill');
    this.flightAltEl = $('flight-alt');
    this.flightProgress = $('flight-progress');
    this.hintDesktop = document.querySelector('.hint-desktop');
    this.hintTouch = document.querySelector('.hint-touch');
    this.charBalls = new Map();
    this.charWheelOpen = false;
    this._detailCharId = null;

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
    this._buildCharacterWheel();
    this.applyOrientation();
    this.onCharacterChanged();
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
    this.onCharacterChanged();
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

    // Character roster trigger + wheel.
    this.charTrigger?.addEventListener('click', () => this.toggleCharacterMenu());
    this.charWheelClose?.addEventListener('click', () => this.closeCharacterMenu());
    this.charWheelDone?.addEventListener('click', () => this.closeCharacterMenu());
    this.charWheel?.addEventListener('pointerdown', (e) => {
      if (e.target === this.charWheel) this.closeCharacterMenu();
    });

    // Power buttons: pointerdown for instant response, click only for keyboard.
    for (const [id, btn] of this.powerBtns) {
      btn.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button > 0) return;
        e.preventDefault();
        this.audio.unlock();
        this.game.handlePower(id);
        if (id === 'jump') {
          this.game.setJumpHeld(true);
          try { btn.setPointerCapture(e.pointerId); } catch { /* noop */ }
        }
      });
      if (id === 'jump') {
        const releaseJump = () => this.game.setJumpHeld(false);
        btn.addEventListener('pointerup', releaseJump);
        btn.addEventListener('pointercancel', releaseJump);
        btn.addEventListener('lostpointercapture', releaseJump);
      }
      btn.addEventListener('click', (e) => {
        if (e.detail !== 0) return; // pointer clicks already handled on pointerdown
        this.audio.unlock();
        this.game.handlePower(id);
      });
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    // Hold-to-run button: sprint is active only while pressed.
    if (this.runBtn) {
      const pressRun = (e) => {
        if (e.button !== undefined && e.button > 0) return;
        e.preventDefault();
        this.audio.unlock();
        this.game.setSprintHeld(true);
        this.runBtn.classList.add('pressed');
        try { this.runBtn.setPointerCapture(e.pointerId); } catch { /* noop */ }
      };
      const releaseRun = () => {
        this.game.setSprintHeld(false);
        this.runBtn.classList.remove('pressed');
      };
      this.runBtn.addEventListener('pointerdown', pressRun);
      this.runBtn.addEventListener('pointerup', releaseRun);
      this.runBtn.addEventListener('pointercancel', releaseRun);
      this.runBtn.addEventListener('lostpointercapture', releaseRun);
      this.runBtn.addEventListener('contextmenu', (e) => e.preventDefault());
      this.runBtn.addEventListener('keydown', (e) => {
        if (e.code !== 'Space' && e.code !== 'Enter') return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) this.game.setSprintHeld(true);
        this.runBtn.classList.add('pressed');
      });
      this.runBtn.addEventListener('keyup', (e) => {
        if (e.code !== 'Space' && e.code !== 'Enter') return;
        e.preventDefault();
        e.stopPropagation();
        this.game.setSprintHeld(false);
        this.runBtn.classList.remove('pressed');
      });
      this.runBtn.addEventListener('blur', releaseRun);
    }

    // Hold-to-climb / hold-to-descend buttons, revealed while flying.
    for (const btn of this.flightBtns) {
      const dir = btn.dataset.flight;
      const pressFlight = (e) => {
        if (e.button !== undefined && e.button > 0) return;
        e.preventDefault();
        this.audio.unlock();
        this.game.setFlightHeld(dir, true);
        btn.classList.add('pressed');
        try { btn.setPointerCapture(e.pointerId); } catch { /* noop */ }
      };
      const releaseFlight = () => {
        this.game.setFlightHeld(dir, false);
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', pressFlight);
      btn.addEventListener('pointerup', releaseFlight);
      btn.addEventListener('pointercancel', releaseFlight);
      btn.addEventListener('lostpointercapture', releaseFlight);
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
    if (this.charWheelOpen) this._hideCharacterWheel();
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

  /** Escape closes whichever overlay is open before falling back to pause. */
  handleEscape() {
    if (this.charWheelOpen) {
      this.closeCharacterMenu();
      return;
    }
    this.togglePause();
  }

  // ========================================================== character menu
  _faceSvg(avatarId) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="#${avatarId}" /></svg>`;
  }

  _buildCharacterWheel() {
    if (!this.charWheelDial) return;
    // Keep the decorative rings and centre; rebuild the selectable balls.
    this.charWheelDial.querySelectorAll('.char-ball').forEach((el) => el.remove());
    this.charBalls.clear();
    const total = CHARACTER_LIST.length;
    CHARACTER_LIST.forEach((entry, index) => {
      const angle = -Math.PI / 2 + (index / total) * Math.PI * 2;
      const x = 50 + Math.cos(angle) * 35.5;
      const y = 50 + Math.sin(angle) * 35.5;
      const ball = document.createElement('button');
      ball.type = 'button';
      ball.className = 'char-ball';
      ball.dataset.char = entry.id;
      ball.style.left = `${x.toFixed(2)}%`;
      ball.style.top = `${y.toFixed(2)}%`;
      ball.style.setProperty('--ball-rgb', entry.accentRgb || '120, 170, 255');
      const locked = !!entry.locked;
      const flag = locked
        ? '<span class="char-ball-flag" aria-hidden="true"><svg class="icon"><use href="#i-lock" /></svg></span>'
        : '<span class="char-ball-flag" aria-hidden="true"><svg class="icon"><use href="#i-check" /></svg></span>';
      ball.innerHTML = `
        <span class="char-ball-orb">
          <span class="char-ball-face">${this._faceSvg(entry.avatar)}</span>
          ${flag}
        </span>
        <span class="char-ball-name">${t(entry.nameKey)}</span>
        <span class="char-ball-role">${t(entry.roleKey)}</span>
      `;
      ball.addEventListener('click', () => this._selectCharacter(entry.id));
      ball.addEventListener('pointerenter', () => this._showCharacterDetail(entry.id));
      ball.addEventListener('focus', () => this._showCharacterDetail(entry.id));
      ball.addEventListener('pointerleave', () => {
        if (this._detailCharId !== this.game.player.characterId) {
          this._showCharacterDetail(this.game.player.characterId);
        }
      });
      ball.addEventListener('blur', () => {
        if (this._detailCharId !== this.game.player.characterId) {
          this._showCharacterDetail(this.game.player.characterId);
        }
      });
      this.charWheelDial.appendChild(ball);
      this.charBalls.set(entry.id, ball);
    });
    this._refreshCharacterWheel();
    this._showCharacterDetail(this.game.player.characterId);
  }

  _refreshCharacterWheel() {
    const activeId = this.game.player.characterId;
    for (const [id, ball] of this.charBalls) {
      const entry = getCharacter(id);
      const active = id === activeId;
      ball.classList.toggle('active', active);
      ball.classList.toggle('locked', !!entry.locked);
      ball.classList.toggle('detail-focus', this._detailCharId === id);
      const flag = ball.querySelector('.char-ball-flag');
      if (flag) {
        const locked = !!entry.locked;
        // Available, inactive heroes keep the check badge hidden.
        flag.style.display = locked || active ? '' : 'none';
        const use = flag.querySelector('use');
        if (use) use.setAttribute('href', locked ? '#i-lock' : '#i-check');
      }
      const label = t(entry.nameKey);
      ball.setAttribute('aria-label', entry.locked
        ? `${label} · ${t('char.locked.badge')}`
        : active
          ? `${label} · ${t('char.inUse')}`
          : `${t('char.select')}: ${label}`);
      ball.setAttribute('aria-pressed', String(active));
    }
    if (this.charWheelCenter) {
      const detail = getCharacter(this._detailCharId || activeId);
      this.charWheelCenter.innerHTML = this._faceSvg(detail.avatar);
      this.charWheelCenter.style.borderColor = `rgba(${detail.accentRgb || '255, 210, 63'}, 0.8)`;
    }
  }

  _showCharacterDetail(id) {
    const entry = getCharacter(id);
    this._detailCharId = entry.id;
    this._refreshCharacterWheel();
    if (!this.charWheelDetail) return;
    const activeId = this.game.player.characterId;
    const active = entry.id === activeId;
    const locked = !!entry.locked;
    this.charWheelDetail.style.setProperty('--detail-rgb', entry.accentRgb || '255, 210, 63');
    const badge = locked
      ? `<span class="char-detail-badge is-locked">${t('char.locked.badge')}</span>`
      : active
        ? `<span class="char-detail-badge is-active">${t('char.active.badge')}</span>`
        : `<span class="char-detail-badge">${t('char.unlocked.badge')}</span>`;

    let abilitiesHtml = '';
    if (!locked) {
      const items = [];
      if (entry.jump) items.push({ key: '␣', meta: entry.jump });
      for (const id of POWER_IDS) {
        const meta = entry.powers?.[id];
        if (meta) items.push({ key: POWER_KEY_HINTS[id] || id.toUpperCase(), meta });
      }
      abilitiesHtml = `
        <div class="char-detail-abilities" aria-label="${t('char.abilities')}">
          ${items.map(({ key, meta }) => `
            <div class="char-ability" style="--ab-rgb:${meta.accentRgb || '140, 200, 255'}">
              <span class="char-ability-icon" aria-hidden="true"><svg class="icon"><use href="#${meta.icon}" /></svg></span>
              <span class="char-ability-copy">
                <span class="char-ability-top">
                  <span class="char-ability-name">${t(meta.nameKey)}</span>
                  <span class="char-ability-key">${key}</span>
                </span>
                <span class="char-ability-desc">${t(meta.descKey)}</span>
              </span>
            </div>`).join('')}
        </div>`;
    }

    this.charWheelDetail.innerHTML = `
      <div class="char-detail-head">
        <span class="char-detail-avatar" aria-hidden="true">${this._faceSvg(entry.avatar)}</span>
        <span class="char-detail-titles">
          <span class="char-detail-name">${t(entry.nameKey)}</span>
          <span class="char-detail-role">${t(entry.roleKey)}</span>
        </span>
        ${badge}
      </div>
      <p class="char-detail-bio">${t(entry.bioKey)}</p>
      ${abilitiesHtml}
      <p class="char-detail-note">${t(entry.noteKey)}${entry.flightTipKey ? ` · ${t(entry.flightTipKey)}` : ''}</p>
    `;
  }

  _selectCharacter(id) {
    const entry = getCharacter(id);
    if (entry.locked) {
      const ball = this.charBalls.get(id);
      if (ball) {
        ball.classList.remove('denied');
        void ball.offsetWidth;
        ball.classList.add('denied');
        window.setTimeout(() => ball.classList.remove('denied'), 360);
      }
      this._showCharacterDetail(id);
      this.audio.ui();
      this.toast(t('char.locked.deny'), 'toast--info');
      return;
    }
    const current = this.game.player.characterId;
    if (id === current) {
      this.closeCharacterMenu();
      return;
    }
    const ok = this.game.setCharacter(id);
    if (ok || this.game.player.characterId === id) {
      this._detailCharId = id;
      this._refreshCharacterWheel();
      if (this.charWheelOpen) window.setTimeout(() => this.closeCharacterMenu(), 120);
    }
  }

  openCharacterMenu() {
    if (this.charWheelOpen) return;
    if (this.modal.classList.contains('open')) this.closeSettings();
    this.charWheelOpen = true;
    this.game.setPaused(true);
    this.body.classList.add('char-wheel-open');
    this.charWheel?.classList.add('open');
    this.charWheel?.setAttribute('aria-hidden', 'false');
    this._detailCharId = this.game.player.characterId;
    this._buildCharacterWheel();
    this.audio.ui();
    window.setTimeout(() => {
      if (this.charWheelOpen) {
        try { this.charWheelClose?.focus({ preventScroll: true }); } catch { /* noop */ }
      }
    }, 80);
  }

  _hideCharacterWheel() {
    this.charWheelOpen = false;
    this.body.classList.remove('char-wheel-open');
    this.charWheel?.classList.remove('open');
    this.charWheel?.setAttribute('aria-hidden', 'true');
  }

  closeCharacterMenu() {
    if (!this.charWheelOpen) return;
    this._hideCharacterWheel();
    if (!this.modal.classList.contains('open')) this.game.setPaused(false);
    this.audio.ui();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  toggleCharacterMenu() {
    if (this.charWheelOpen) this.closeCharacterMenu();
    else this.openCharacterMenu();
  }

  /** Re-render hero-specific HUD, power buttons, hints and roster state. */
  onCharacterChanged() {
    const entry = getCharacter(this.game.player.characterId);
    const accentRgb = entry.accentRgb || '255, 210, 63';

    // Body theme classes.
    for (const el of [...this.body.classList]) {
      if (el.startsWith('hero-')) this.body.classList.remove(el);
    }
    this.body.classList.add(`hero-${entry.id}`);

    // Corner trigger.
    if (this.charTriggerFace) this.charTriggerFace.innerHTML = this._faceSvg(entry.avatar);
    this._setText(this.charTriggerName, t(entry.nameKey));

    // Power cluster: icons, labels, accessibility names and accent colours.
    const updatePower = (id, meta) => {
      const btn = this.powerBtns.get(id);
      if (!btn || !meta) return;
      btn.style.setProperty('--accent', meta.accent || '#ffd23f');
      btn.style.setProperty('--accent-rgb', meta.accentRgb || '255, 210, 63');
      const use = btn.querySelector('.power-icon use');
      if (use) use.setAttribute('href', `#${meta.icon}`);
      const label = btn.querySelector('.power-label');
      if (label) {
        label.dataset.i18n = meta.shortKey;
        label.textContent = t(meta.shortKey);
      }
      const fullName = t(meta.nameKey);
      btn.dataset.i18nAria = meta.nameKey;
      btn.dataset.i18nTitle = meta.nameKey;
      btn.setAttribute('aria-label', fullName);
      btn.setAttribute('title', fullName);
    };
    for (const id of POWER_IDS) updatePower(id, entry.powers?.[id]);
    if (entry.jump) updatePower('jump', entry.jump);

    // Control hints.
    if (this.hintDesktop && entry.hintDesktop) {
      this.hintDesktop.dataset.i18n = entry.hintDesktop;
      this.hintDesktop.textContent = t(entry.hintDesktop);
    }
    if (this.hintTouch && entry.hintTouch) {
      this.hintTouch.dataset.i18n = entry.hintTouch;
      this.hintTouch.textContent = t(entry.hintTouch);
    }

    // Roster wheel labels/detail need to pick up the active hero + locale.
    this._buildCharacterWheel();
    this._detailCharId = entry.id;
    this._showCharacterDetail(entry.id);
    // Sync status pills right away (switching heroes clears vibration/flight/time stop).
    this.update();
    void accentRgb;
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

    // Frozen targets pill (Superman's Freezing Breath).
    const freeze = g.getFreezeState();
    const freezeActive = freeze.count > 0;
    this._setClass(this.freezePill, 'show', freezeActive);
    if (freezeActive) {
      this._setText(this.freezeLeftEl, `${Math.max(0, freeze.timeLeft).toFixed(1)}${t('status.seconds')}`);
      this._setStyle(this.freezeProgress, '--progress', (freeze.timeLeft / Math.max(0.1, freeze.total)).toFixed(3));
    }

    // Flight pill + on-screen altitude controls (Superman double-jump).
    const flightActive = !!p.flying;
    this._setClass(this.flightPill, 'show', flightActive);
    this._setClass(this.flightControls, 'show', flightActive);
    if (this.flightControls) {
      const hidden = String(!flightActive);
      if (this.flightControls.getAttribute('aria-hidden') !== hidden) {
        this.flightControls.setAttribute('aria-hidden', hidden);
      }
    }
    if (flightActive) {
      this._setText(this.flightAltEl, `${Math.max(0, p.y).toFixed(1)}${t('unit.m')}`);
      this._setStyle(this.flightProgress, '--progress', Math.max(0, Math.min(1, p.y / Math.max(1, p.flightMaxY))).toFixed(3));
    }
    for (const btn of this.flightBtns) {
      const dir = btn.dataset.flight;
      const held = dir === 'up' ? (p.flightUpHeld || p.jumpHeld) : p.flightDownHeld;
      this._setClass(btn, 'active', flightActive && held);
    }

    // Hold-to-run button state mirrors Shift or the HUD button.
    const sprintActive = g.isSprintActive();
    this._setClass(this.runBtn, 'active', sprintActive);
    if (this.runBtn) {
      const pressed = String(sprintActive);
      if (this.runBtn.getAttribute('aria-pressed') !== pressed) {
        this.runBtn.setAttribute('aria-pressed', pressed);
      }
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

    // Super-run tag under the joystick (Flash's speedster signature).
    const superOn = p.characterId === 'flash' && p.speed > 15.8 && !p.action;
    if (superOn !== this._superOn) {
      this._superOn = superOn;
      this.body.classList.toggle('super-run', superOn);
    }
  }
}
