/**
 * input.js — Unified keyboard + virtual joystick + camera drag input.
 * Returns a single analog vector (x right, y forward, 0..1 intensity) that
 * drives locomotion, lean and the walk → jog → run → super-run blend tree.
 */

const KEY_FORWARD = ['KeyW', 'ArrowUp'];
const KEY_BACK = ['KeyS', 'ArrowDown'];
const KEY_LEFT = ['KeyA', 'ArrowLeft'];
const KEY_RIGHT = ['KeyD', 'ArrowRight'];

const POWER_KEYS = {
  KeyJ: 'p1', Digit1: 'p1',
  KeyK: 'p2', Digit2: 'p2',
  KeyL: 'p3', Digit3: 'p3',
  KeyI: 'p4', Digit4: 'p4',
  KeyU: 'ult', Digit0: 'ult', Enter: 'ult',
  Space: 'jump',
};

export class InputController {
  constructor({ joystickEl, knobEl, canvasEl, callbacks = {} }) {
    this.joystickEl = joystickEl;
    this.knobEl = knobEl;
    this.canvasEl = canvasEl;
    this.callbacks = callbacks;
    this.enabled = false;

    this.keys = new Set();
    this.analog = { x: 0, y: 0, magnitude: 0, pointerId: null };
    this.keyboardHold = 0;
    this.joyTravel = 42;
    this.runHeld = false;

    // Cached output, refreshed once per simulation frame.
    this.state = { x: 0, y: 0, intensity: 0, active: false, sprint: false };

    this._bindKeyboard();
    this._bindJoystick();
    this._bindCamera();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.reset();
  }

  reset() {
    this.keys.clear();
    this.keyboardHold = 0;
    this.runHeld = false;
    this._setAnalog(0, 0);
    this.analog.pointerId = null;
    this.joystickEl.classList.remove('active');
    this.knobEl.style.transform = 'translate3d(0,0,0)';
    this.callbacks.onJumpHeld?.(false);
    this.callbacks.onSprintHeld?.(false);
    this.callbacks.onFlightHeld?.('up', false);
    this.callbacks.onFlightHeld?.('down', false);
  }

  /** Held state of the on-screen run button (shift is read from keys). */
  setRunHeld(held) {
    this.runHeld = !!held && this.enabled;
  }

  /** True while sprint/run is being held via Shift or the run button. */
  get sprintActive() {
    return this.enabled && (this.runHeld || this.isDown('ShiftLeft') || this.isDown('ShiftRight'));
  }

  // ---------------------------------------------------------------- keyboard
  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        this.callbacks.onEscape?.();
        return;
      }
      if (e.code === 'KeyC' && !e.repeat) {
        // Character wheel can also be toggled from the keyboard.
        this.callbacks.onCharacterMenu?.();
        return;
      }
      if (!this.enabled) return;
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (e.code === 'KeyE' || e.code === 'KeyQ') {
        if (!e.repeat) this.callbacks.onFlightHeld?.(e.code === 'KeyE' ? 'up' : 'down', true);
        this.keys.add(e.code);
        return;
      }
      const power = POWER_KEYS[e.code];
      if (power) {
        if (!e.repeat) {
          this.callbacks.onPower?.(power);
          if (power === 'jump') this.callbacks.onJumpHeld?.(true);
        }
        // Power keys must not become "held" movement keys.
        this.keys.add(e.code);
        return;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.callbacks.onJumpHeld?.(false);
      if (e.code === 'KeyE' || e.code === 'KeyQ') {
        this.callbacks.onFlightHeld?.(e.code === 'KeyE' ? 'up' : 'down', false);
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.runHeld = false;
      this.analog.pointerId = null;
      this._setAnalog(0, 0);
      this.joystickEl.classList.remove('active');
      this.knobEl.style.transform = 'translate3d(0,0,0)';
      this.callbacks.onJumpHeld?.(false);
      this.callbacks.onSprintHeld?.(false);
      this.callbacks.onFlightHeld?.('up', false);
      this.callbacks.onFlightHeld?.('down', false);
    });
  }

  isDown(code) {
    return this.keys.has(code);
  }

  // ---------------------------------------------------------------- joystick
  _bindJoystick() {
    const base = this.joystickEl;

    const updateFromEvent = (e) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      this.joyTravel = rect.width * 0.31;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const len = Math.hypot(dx, dy);
      const max = this.joyTravel + rect.width * 0.12; // forgiving soft rim
      if (len > 0) {
        const clamped = Math.min(len, max);
        dx = (dx / len) * clamped;
        dy = (dy / len) * clamped;
      }
      this.knobEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      let nx = dx / max;
      let ny = -dy / max;
      const mag = Math.min(1, Math.hypot(nx, ny));
      if (mag < 0.09) {
        nx = 0;
        ny = 0;
      } else if (mag > 0) {
        nx /= Math.max(mag, 1);
        ny /= Math.max(mag, 1);
      }
      this._setAnalog(nx, ny, mag < 0.09 ? 0 : mag);
    };

    base.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      e.stopPropagation();
      this.analog.pointerId = e.pointerId;
      try { base.setPointerCapture(e.pointerId); } catch { /* noop */ }
      base.classList.add('active');
      updateFromEvent(e);
    });

    base.addEventListener('pointermove', (e) => {
      if (this.analog.pointerId !== e.pointerId) return;
      e.preventDefault();
      updateFromEvent(e);
    });

    const end = (e) => {
      if (this.analog.pointerId !== e.pointerId) return;
      this.analog.pointerId = null;
      base.classList.remove('active');
      this._setAnalog(0, 0);
      this.knobEl.style.transform = 'translate3d(0,0,0)';
    };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
    base.addEventListener('lostpointercapture', end);
  }

  _setAnalog(x, y, magnitude = 0) {
    this.analog.x = x;
    this.analog.y = y;
    this.analog.magnitude = magnitude;
  }

  // ------------------------------------------------------------- camera drag
  _bindCamera() {
    const el = this.canvasEl;
    let drag = null;
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled || e.button > 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { el.setPointerCapture(e.pointerId); } catch { /* noop */ }
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      this.callbacks.onCameraDrag?.(dx, dy);
    });
    const end = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      drag = null;
      el.classList.remove('dragging');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.callbacks.onCameraZoom?.(Math.sign(e.deltaY));
    }, { passive: false });
  }

  // --------------------------------------------------------------- per frame
  /**
   * Build the analog movement state for this frame.
   * Keyboard input ramps intensity while held (jog → run → super-run after
   * ~0.5s); SHIFT forces an immediate super-run. The virtual stick maps its
   * raw tilt directly, so a gentle tilt walks and a full tilt super-runs.
   */
  sample(dt) {
    if (!this.enabled) {
      this.state.x = 0;
      this.state.y = 0;
      this.state.intensity = 0;
      this.state.active = false;
      this.state.sprint = false;
      return this.state;
    }

    const sprint = this.sprintActive;
    const kx = (KEY_RIGHT.some((k) => this.keys.has(k)) ? 1 : 0) - (KEY_LEFT.some((k) => this.keys.has(k)) ? 1 : 0);
    const ky = (KEY_FORWARD.some((k) => this.keys.has(k)) ? 1 : 0) - (KEY_BACK.some((k) => this.keys.has(k)) ? 1 : 0);
    const keyActive = kx !== 0 || ky !== 0;

    if (keyActive) this.keyboardHold += dt;
    else this.keyboardHold = 0;

    let x = 0, y = 0, intensity = 0, active = false;
    if (this.analog.magnitude > 0.02) {
      const inv = 1 / Math.max(1e-5, Math.hypot(this.analog.x, this.analog.y));
      // Preserve raw stick direction even when magnitude < 1 (walking tilt).
      x = this.analog.x * inv;
      y = this.analog.y * inv;
      intensity = sprint ? 1 : this.analog.magnitude;
      active = true;
    } else if (keyActive) {
      const len = Math.hypot(kx, ky);
      x = kx / len;
      y = ky / len;
      intensity = sprint ? 1 : Math.min(1, 0.54 + this.keyboardHold * 0.62);
      active = true;
    }

    this.state.x = x;
    this.state.y = y;
    this.state.intensity = active ? intensity : 0;
    this.state.active = active;
    this.state.sprint = sprint;
    return this.state;
  }
}
