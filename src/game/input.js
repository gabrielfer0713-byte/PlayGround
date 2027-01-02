// Entrada unificada: teclado, joystick virtual, botões de poder e órbita da câmera.
const KEY_ACTIONS = {
  KeyJ: 'p1', Digit1: 'p1',
  KeyK: 'p2', Digit2: 'p2',
  KeyL: 'p3', Digit3: 'p3',
  KeyI: 'p4', Digit4: 'p4',
  KeyQ: 'ult', KeyF: 'ult',
  Space: 'jump',
}

export class Input {
  constructor({ onPause, onOrbit, joystickEl, knobEl, canvas, buttons }) {
    this.enabled = false
    this.keys = new Set()
    this.held = new Set()
    this.queue = []
    this.joy = { x: 0, y: 0, mag: 0, pointerId: null, active: false }
    this.orbit = { pointerId: null, lastX: 0, lastY: 0 }
    this.onPause = onPause
    this.onOrbit = onOrbit
    this.knobEl = knobEl
    this.joystickEl = joystickEl
    this.buttons = buttons

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        e.preventDefault()
        this.onPause?.()
        return
      }
      if (!this.enabled) return
      const action = KEY_ACTIONS[e.code]
      if (action) {
        e.preventDefault()
        if (!e.repeat) this.press(action)
      }
      this.keys.add(e.code)
    })
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code)
      const action = KEY_ACTIONS[e.code]
      if (action) this.held.delete(action)
    })
    window.addEventListener('blur', () => this.clear())

    // ---- Joystick ----
    joystickEl.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.joy.pointerId !== null) return
      e.preventDefault()
      joystickEl.setPointerCapture?.(e.pointerId)
      this.joy.pointerId = e.pointerId
      this.joy.active = true
      this.updateJoystick(e)
    })
    joystickEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.joy.pointerId) return
      e.preventDefault()
      this.updateJoystick(e)
    })
    const endJoy = (e) => {
      if (e.pointerId !== this.joy.pointerId) return
      this.joy.pointerId = null; this.joy.active = false
      this.joy.x = this.joy.y = this.joy.mag = 0
      this.knobEl.style.transform = 'translate(-50%, -50%)'
      joystickEl.classList.remove('active')
    }
    joystickEl.addEventListener('pointerup', endJoy)
    joystickEl.addEventListener('pointercancel', endJoy)
    joystickEl.addEventListener('lostpointercapture', endJoy)

    // ---- Botões de ação ----
    buttons.forEach((btn) => {
      const action = btn.dataset.action
      btn.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return
        e.preventDefault(); e.stopPropagation()
        btn.setPointerCapture?.(e.pointerId)
        btn.classList.add('down')
        this.press(action)
      })
      const release = (e) => {
        e.preventDefault?.(); e.stopPropagation?.()
        btn.classList.remove('down')
        this.held.delete(action)
      }
      btn.addEventListener('pointerup', release)
      btn.addEventListener('pointercancel', release)
      btn.addEventListener('lostpointercapture', release)
      btn.addEventListener('contextmenu', (e) => e.preventDefault())
    })

    // ---- Órbita da câmera (arrastar no cenário) ----
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this.orbit.pointerId !== null) return
      this.orbit.pointerId = e.pointerId; this.orbit.lastX = e.clientX; this.orbit.lastY = e.clientY
      canvas.setPointerCapture?.(e.pointerId)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.orbit.pointerId) return
      const dx = e.clientX - this.orbit.lastX
      const dy = e.clientY - this.orbit.lastY
      this.orbit.lastX = e.clientX; this.orbit.lastY = e.clientY
      this.onOrbit?.(dx, dy)
    })
    const endOrbit = (e) => {
      if (e.pointerId !== this.orbit.pointerId) return
      this.orbit.pointerId = null
    }
    canvas.addEventListener('pointerup', endOrbit)
    canvas.addEventListener('pointercancel', endOrbit)
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  }

  updateJoystick(e) {
    const rect = this.joystickEl.getBoundingClientRect()
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2
    const maxR = rect.width * 0.31
    let dx = e.clientX - cx, dy = e.clientY - cy
    const len = Math.hypot(dx, dy)
    if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR }
    const kx = dx / maxR, ky = -dy / maxR
    this.joy.x = kx; this.joy.y = ky
    this.joy.mag = Math.min(1, Math.hypot(kx, ky))
    this.joystickEl.classList.add('active')
    this.knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`
  }

  press(action) {
    if (!this.enabled) return
    this.queue.push(action)
    this.held.add(action)
  }

  keyboardVector() {
    let x = 0, y = 0
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1
    const len = Math.hypot(x, y)
    if (len > 1) { x /= len; y /= len }
    return { x, y, mag: Math.min(1, len) }
  }

  getMoveVector() {
    const k = this.keyboardVector()
    if (this.joy.mag > 0.08) return { x: this.joy.x, y: this.joy.y, mag: this.joy.mag }
    return k
  }

  isHeld(action) { return this.held.has(action) || (action === 'p1' && this.keys.has('KeyJ')) || (action === 'p1' && this.keys.has('Digit1')) }
  drainPressed() { const q = this.queue.slice(); this.queue.length = 0; return q }

  clear() {
    this.keys.clear(); this.held.clear(); this.queue.length = 0
    this.joy.x = this.joy.y = this.joy.mag = 0; this.joy.pointerId = null; this.joy.active = false
    if (this.knobEl) this.knobEl.style.transform = 'translate(-50%, -50%)'
    this.buttons.forEach((b) => b.classList.remove('down'))
  }

  setEnabled(v) {
    this.enabled = v
    if (!v) this.clear()
  }
}
