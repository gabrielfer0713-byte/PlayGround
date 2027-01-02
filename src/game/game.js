// Núcleo jogável: loop, física, poderes, Ultimate de parada temporal, câmera e FX.
import * as THREE from 'three'
import { buildWorld } from './world.js'
import { Hero } from './hero.js'
import { Dummy } from './dummy.js'
import { SparkSystem, RingFx, GhostPool, makeLightning, boltRibbon } from './fx.js'
import { angleLerp } from './humanoid.js'

const NEEDED = 8
const TRIAL_TIME = 120
const GRAVITY = 24
const JUMP_V = 8.2
const BOUNDS = 24.0

const _v1 = new THREE.Vector3()
const _v2 = new THREE.Vector3()
const _v3 = new THREE.Vector3()
const _q1 = new THREE.Quaternion()
const UP = new THREE.Vector3(0, 1, 0)
const clamp = THREE.MathUtils.clamp
const damp = (rate, dt) => 1 - Math.exp(-rate * dt)

// ---------------------------------------------------------------------------
// Pool de fantasmas de braço para a Rajada de Socos (afterimages translúcidos)
// ---------------------------------------------------------------------------
class ArmGhostPool {
  constructor(scene) {
    this.items = []
    this.scene = scene
    const upper = new THREE.CylinderGeometry(0.072, 0.06, 0.29, 6); upper.translate(0, -0.14, 0)
    const lower = new THREE.CylinderGeometry(0.062, 0.052, 0.27, 6); lower.translate(0, -0.13, 0)
    const fist = new THREE.IcosahedronGeometry(0.078, 0); fist.translate(0, -0.3, 0)
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffe04a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
      const a = new THREE.Mesh(upper, mat), b = new THREE.Mesh(lower, mat), c = new THREE.Mesh(fist, mat)
      for (const m of [a, b, c]) { m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false; scene.add(m) }
      this.items.push({ a, b, c, mat, life: 0, maxLife: 0.2, opacity: 0.5, active: false })
    }
    this.cursor = 0
  }
  spawn(upperMatrix, lowerMatrix, color = 0xffdf4a, opacity = 0.55, life = 0.16, scale = 1) {
    const it = this.items[this.cursor]
    this.cursor = (this.cursor + 1) % this.items.length
    it.a.matrix.copy(upperMatrix)
    it.b.matrix.copy(lowerMatrix)
    it.c.matrix.copy(lowerMatrix)
    if (scale !== 1) {
      _v1.set(0, -0.3, 0).applyMatrix4(lowerMatrix)
      _q1.setFromRotationMatrix(lowerMatrix)
      _v2.set(scale, scale, scale)
      it.c.matrix.compose(_v1, _q1, _v2)
    }
    for (const m of [it.a, it.b, it.c]) {
      m.visible = true
      m.matrixWorldNeedsUpdate = true
    }
    it.mat.color.set(color)
    it.mat.opacity = opacity
    it.life = it.maxLife = life
    it.opacity = opacity
    it.active = true
  }
  update(dt) {
    for (const it of this.items) {
      if (!it.active) continue
      it.life -= dt
      if (it.life <= 0) {
        it.active = false
        it.mat.opacity = 0
        it.a.visible = it.b.visible = it.c.visible = false
      } else {
        it.mat.opacity = it.opacity * (it.life / it.maxLife)
      }
    }
  }
  hideAll() {
    for (const it of this.items) { it.active = false; it.a.visible = it.b.visible = it.c.visible = false }
  }
}

// ---------------------------------------------------------------------------
// Funil de vento do Tornado de Vácuo (malha shader + partículas espirais)
// ---------------------------------------------------------------------------
class VortexFx {
  constructor(scene) {
    this.scene = scene
    this.group = new THREE.Group()
    this.group.visible = false
    scene.add(this.group)
    this.strength = 0
    this.target = 0
    this.uniforms = { uTime: { value: 0 }, uAlpha: { value: 0 }, uColorA: { value: new THREE.Color(0xffe45a) }, uColorB: { value: new THREE.Color(0x5fe9ff) } }
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: this.uniforms,
      vertexShader: `varying vec2 vUv; varying vec3 vPos;
        void main(){ vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform float uTime; uniform float uAlpha; uniform vec3 uColorA; uniform vec3 uColorB; varying vec2 vUv;
        void main(){
          float t = vUv.y;
          float streaks = sin(vUv.x * 37.699 + t * 26.0 - uTime * 16.0) * 0.5 + 0.5;
          float bands = pow(streaks, 4.0);
          float wisps = sin(vUv.x * 12.566 - t * 13.0 + uTime * 7.0) * 0.5 + 0.5;
          float a = (bands * 0.55 + wisps * 0.16) * smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.82, 1.0, t));
          vec3 col = mix(uColorA, uColorB, t);
          gl_FragColor = vec4(col * (0.7 + bands * 0.9), a * uAlpha);
        }`,
    })
    this.cone = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 0.38, 5.4, 28, 6, true), mat)
    this.cone.position.y = 2.72
    this.group.add(this.cone)
    const innerMat = mat.clone()
    innerMat.uniforms = this.uniforms
    this.inner = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 0.28, 4.6, 22, 4, true), innerMat)
    this.inner.position.y = 2.35
    this.group.add(this.inner)
    // Partículas espirais
    this.count = 120
    this.parts = []
    const pos = new Float32Array(this.count * 3)
    const col = new Float32Array(this.count * 3)
    for (let i = 0; i < this.count; i++) {
      this.parts.push({ ang: Math.random() * Math.PI * 2, y0: Math.random(), speed: 1.2 + Math.random() * 2.2, size: 0.6 + Math.random() * 0.8 })
      const c = new THREE.Color().lerpColors(new THREE.Color(0xffd84a), new THREE.Color(0x8ff2ff), Math.random())
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.17, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
    this.points.frustumCulled = false
    this.group.add(this.points)
  }
  start() { this.target = 1; this.group.visible = true }
  stop() { this.target = 0 }
  update(dt, center, t) {
    this.strength += (this.target - this.strength) * damp(this.target > this.strength ? 7 : 5, dt)
    this.uniforms.uTime.value = t
    this.uniforms.uAlpha.value = this.strength
    const s = Math.max(0.001, this.strength)
    this.group.position.set(center.x, 0, center.z)
    this.group.scale.set(0.55 + s * 0.45, 0.35 + s * 0.65, 0.55 + s * 0.45)
    this.cone.rotation.y = t * 6
    this.inner.rotation.y = -t * 9
    const arr = this.points.geometry.attributes.position.array
    for (let i = 0; i < this.count; i++) {
      const p = this.parts[i]
      const y = ((t * (1.9 + p.speed) + p.y0 * 5.4) % 5.3)
      const k = y / 5.3
      const r = 0.45 + k * 2.45 + Math.sin(t * 5 + i) * 0.08
      const ang = p.ang + t * (5 + p.speed * 2.4)
      arr[i * 3] = Math.cos(ang) * r
      arr[i * 3 + 1] = 0.15 + y
      arr[i * 3 + 2] = Math.sin(ang) * r
    }
    this.points.geometry.attributes.position.needsUpdate = true
    if (this.target === 0 && this.strength < 0.01) this.group.visible = false
  }
  reset() { this.target = 0; this.strength = 0; this.uniforms.uAlpha.value = 0; this.group.visible = false }
}

export class Game {
  constructor({ canvas, input, audio, ui }) {
    this.canvas = canvas
    this.input = input
    this.audio = audio
    this.ui = ui
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.12
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 420)
    this.camera.position.set(12, 6.5, -13)
    this.lookTarget = new THREE.Vector3(0, 1.6, 2)

    this.world = buildWorld(this.scene)
    this.hero = new Hero(this.scene)
    this.hero.syncTransform()
    this.hero.root.updateMatrixWorld(true)
    this.ghosts = new GhostPool(this.hero.root, this.scene, 12)
    this.ghosts.setAllVisible(false)
    this.armGhosts = new ArmGhostPool(this.scene)
    this.vortex = new VortexFx(this.scene)
    this.sparks = new SparkSystem(this.scene, 760, 0.12)
    this.sparksHero = new SparkSystem(this.scene, 520, 0.1)
    this.ringFx = new RingFx(this.scene, this.camera)

    this.dummies = this.world.targetSpawns.map((spawn, i) => new Dummy(this.scene, spawn, i, {
      onDown: (d) => this.onDummyDown(d),
      onRespawn: (d) => this.onDummyRespawn(d),
      onBounce: (d) => {
        this.sparks.emit({ pos: _v1.set(d.root.position.x, 0.2, d.root.position.z), count: 8, color: 0x9fe8ff, speed: 3, life: 0.3 })
        this.audio.hit(0.7)
      },
    }))

    this.time = 0
    this.state = 'menu'
    this.orientation = 'landscape'
    this.width = 1280; this.height = 720
    this.cameraYaw = 0
    this.cameraPitch = 0
    this.cameraDist = 7.2
    this.cameraHeight = 3.2
    this.shake = 0
    this.last = 0
    this.realTime = 0
    this.menuT = 0

    this.vel = new THREE.Vector3()
    this.moveInput = { x: 0, y: 0, mag: 0 }
    this.mode = 'Idle'

    this.arcs = []
    this.flashes = []
    this.projectiles = []
    this.powers = {
      p1: { cooldown: 0, active: false, time: 0, hitTimer: 0, hits: 0, popupTimer: 0 },
      p2: { cooldown: 0, casting: false, time: 0, fired: false },
      p3: { cooldown: 0, active: false, time: 0, tickTimer: 0, exploded: false, spin: 0, spinTime: 0 },
      p4: { cooldown: 0, active: false, time: 0 },
      ult: { cooldown: 0, phase: 'idle', castTime: 0, timeLeft: 0, fired: false, lock: 0 },
    }
    this.resetStats()
    this._bindResize()
    this._buildChargeOrb()
    this.last = performance.now()
    this._loop = this._loop.bind(this)
    requestAnimationFrame(this._loop)
  }

  resetStats() {
    this.kills = 0
    this.score = 0
    this.combo = 0
    this.bestCombo = 0
    this.comboTimer = 0
    this.totalDamage = 0
    this.retainedTotal = 0
    this.timeLeft = TRIAL_TIME
    this.finishPending = null
    this.heroFx = { runGhost: 0, runArc: 0, runSpark: 0, phaseGhost: 0, phaseArc: 0, idleArc: 0.6, tsArc: 0, step: 0, tsGhost: 0 }
    this.barragePopup = new Map()
    this.lastHitSound = 0
    this.grounded = true
    this.vy = 0
    this.jumpTime = 0
    this.landTimer = 0
    this.heroSpeed = 0
  }

  // -------------------------------------------------------------------------
  // Ciclo de vida, resize e UI
  // -------------------------------------------------------------------------
  _bindResize() {
    this.resize()
  }

  resize() {
    const shell = this.canvas.parentElement
    const w = Math.max(280, shell?.clientWidth || window.innerWidth)
    const h = Math.max(320, shell?.clientHeight || window.innerHeight)
    this.width = w; this.height = h
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  setOrientation(o) {
    this.orientation = o
    this.resize()
  }

  _buildChargeOrb() {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe36a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    this.chargeOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mat)
    this.chargeOrb.visible = false
    this.scene.add(this.chargeOrb)
    this.chargeLight = new THREE.PointLight(0xffd84a, 0, 9, 2)
    this.scene.add(this.chargeLight)
  }

  startGame() {
    this.audio.init()
    this.audio.stopAllLoops()
    this.clearTransient()
    this.resetStats()
    this.hero.reset()
    this.dummies.forEach((d) => d.resetInstant())
    this.powers = {
      p1: { cooldown: 0, active: false, time: 0, hitTimer: 0, hits: 0, popupTimer: 0 },
      p2: { cooldown: 0, casting: false, time: 0, fired: false },
      p3: { cooldown: 0, active: false, time: 0, tickTimer: 0, exploded: false, spin: 0, spinTime: 0 },
      p4: { cooldown: 0, active: false, time: 0 },
      ult: { cooldown: 0, phase: 'idle', castTime: 0, timeLeft: 0, fired: false, lock: 0 },
    }
    this.vel.set(0, 0, 0)
    this.cameraYaw = 0; this.cameraPitch = 0
    this.cameraDist = this.orientation === 'portrait' ? 7.8 : 7.1
    this.shake = 0
    this.state = 'playing'
    this.placeCameraInstant()
    this.ui.timeStop(false)
    this.ui.setPaused(false)
    this.ui.hideModalsForStart?.()
    this.input.setEnabled(true)
  }

  clearTransient() {
    for (const a of this.arcs) { this.scene.remove(a.mesh); disposeObject(a.mesh) }
    this.arcs.length = 0
    for (const f of this.flashes) { this.scene.remove(f.mesh); f.mesh.geometry.dispose(); f.mesh.material.dispose() }
    this.flashes.length = 0
    for (const p of this.projectiles) { this.scene.remove(p.group); disposeObject(p.group) }
    this.projectiles.length = 0
    this.sparks.clear(); this.sparksHero.clear()
    this.ringFx.clear()
    this.ghosts.setAllVisible(false)
    this.ghosts.update(999)
    this.armGhosts.hideAll()
    this.vortex.reset()
    this.chargeOrb.visible = false
    this.chargeLight.intensity = 0
    this.hero.spinAngle = 0
    this.hero.jitter.set(0, 0, 0)
  }

  placeCameraInstant() {
    const portrait = this.orientation === 'portrait'
    const dist = (portrait ? 8.0 : 7.2) + 0.0
    const height = 3.25 + this.cameraPitch
    _v1.set(Math.sin(this.cameraYaw), 0, Math.cos(this.cameraYaw))
    this.camera.position.set(this.hero.position.x - _v1.x * dist, height, this.hero.position.z - _v1.z * dist)
    this.lookTarget.set(this.hero.position.x + _v1.x * 1.2, 1.35, this.hero.position.z + _v1.z * 1.2)
    this.camera.lookAt(this.lookTarget)
    this.camera.fov = 56
    this.camera.updateProjectionMatrix()
  }

  pause() {
    if (this.state !== 'playing') return
    this.state = 'paused'
    this.input.setEnabled(false)
    this.audio.setPaused(true)
    this.audio.tornadoStop(0.08)
    this.audio.phaseStop(0.08)
    this.ui.setPaused(true)
  }

  resume() {
    if (this.state !== 'paused') return
    this.state = 'playing'
    this.input.setEnabled(true)
    this.audio.setPaused(false)
    if (this.powers.p3.active) this.audio.tornadoStart()
    if (this.powers.p4.active) this.audio.phaseStart()
    this.ui.setPaused(false)
    this.last = performance.now()
  }

  toMenu() {
    this.audio.stopAllLoops()
    this.audio.setPaused(false)
    this.clearTransient()
    this.state = 'menu'
    this.input.setEnabled(false)
    this.ui.timeStop(false)
    this.ui.setPaused(false)
    this.hero.reset()
    this.dummies.forEach((d) => d.resetInstant())
  }

  onDummyDown(d) {
    this.kills++
    this.score += 300
    d.boom = 1
    _v1.set(d.root.position.x, d.root.position.y + 1.2, d.root.position.z)
    this.sparks.emit({ pos: _v1, count: 34, color: 0x6fe8ff, speed: 7, spread: 0.8, life: 0.6, gravity: -9, jitter: 0.3 })
    this.sparks.emit({ pos: _v1, count: 20, color: 0xffc23d, speed: 6, spread: 0.8, life: 0.5, gravity: -8, jitter: 0.3 })
    this.ringFx.spawn(_v1, 0x6fe8ff, { radius: 3.4, duration: 0.5, thickness: 0.2, y: Math.max(0.08, d.root.position.y + 0.05), vertical: d.root.position.y > 0.7 })
    this.audio.targetDown()
    this.popupAt(_v1, { key: 'dummyDown', value: 300, kind: 'kill' })
    if (this.kills >= NEEDED) this.finishPending = 'victory'
  }

  onDummyRespawn(d) {
    _v1.copy(d.spawn); _v1.y = 0.15
    this.ringFx.spawn(_v1, 0x37dcff, { radius: 2.2, duration: 0.45, thickness: 0.22 })
    this.sparks.emit({ pos: _v1, count: 12, color: 0x37dcff, speed: 2.4, life: 0.42, gravity: 1 })
    this.audio.targetReboot()
  }

  /** Projeta um ponto do mundo para pixels relativos ao canvas. */
  project(pos) {
    _v3.copy(pos).project(this.camera)
    return { x: (_v3.x * 0.5 + 0.5) * this.width, y: (-_v3.y * 0.5 + 0.5) * this.height, behind: _v3.z > 1 }
  }

  popupAt(pos, payload, kind = 'dmg') {
    const p = this.project(pos)
    if (p.behind) return
    const data = typeof payload === 'string' ? { text: payload, kind } : payload
    this.ui.popup({ x: p.x, y: p.y, ...data })
  }

  _loop(now) {
    requestAnimationFrame(this._loop)
    const rawDt = Math.min(0.08, Math.max(0.001, (now - this.last) / 1000))
    this.last = now
    this.realTime += rawDt

    if (this.state === 'menu') {
      this.updateMenu(rawDt)
    } else if (this.state === 'playing') {
      this.update(rawDt)
    } else if (this.state === 'paused' || this.state === 'victory' || this.state === 'defeat') {
      // Congelado; apenas FX de UI/CSS e render.
      if (this.state !== 'paused' && this.state !== 'playing') this.updateEndFx(rawDt)
    }
    this.renderer.render(this.scene, this.camera)
    this.updateUi()
  }

  updateMenu(dt) {
    this.menuT += dt
    this.world.update(dt)
    this.hero.update(dt)
    this.hero.syncTransform()
    this.hero.root.updateMatrixWorld(true)
    this.dummies.forEach((d) => d.update(dt, this.hero.position))
    this.sparksHero.update(dt)
    // Câmera cinematográfica de atrações
    const a = this.menuT * 0.12 + 0.55
    const rad = 13.5
    this.camera.position.set(Math.sin(a) * rad + 1.5, 5.0 + Math.sin(this.menuT * 0.2) * 0.6, Math.cos(a) * rad - 2)
    this.lookTarget.set(0, 1.7, 2.5)
    this.camera.lookAt(this.lookTarget)
    if (Math.abs(this.camera.fov - 50) > 0.1) { this.camera.fov = 50; this.camera.updateProjectionMatrix() }
    this.ringFx.update(dt)
    this.updateTransientFx(dt)
    this.updateHeroFx(dt, dt)
    this.input.drainPressed()
  }

  updateEndFx(dt) {
    this.sparksHero.update(dt)
    this.sparks.update(dt)
    this.ringFx.update(dt)
    this.updateTransientFx(dt)
    this.ghosts.update(dt)
  }

  updateUi() {
    const p = this.powers
    const tsActive = p.ult.phase === 'active' || p.ult.phase === 'cast'
    this.ui.updateHUD({
      state: this.state,
      kills: this.kills,
      needed: NEEDED,
      timeLeft: this.timeLeft,
      score: this.score,
      combo: this.combo,
      comboTimer: this.comboTimer,
      bestCombo: this.bestCombo,
      totalDamage: this.totalDamage,
      retainedTotal: this.retainedTotal,
      mode: this.mode,
      speed: this.heroSpeed || 0,
      phaseActive: p.p4.active,
      phaseTime: p.p4.time,
      tsActive: tsActive,
      tsTime: p.ult.timeLeft,
      tsPending: this.totalPending(),
      cooldowns: { p1: p.p1.cooldown, p2: p.p2.cooldown, p3: p.p3.cooldown, p4: p.p4.active ? p.p4.time : p.p4.cooldown, ult: p.ult.phase === 'active' ? p.ult.timeLeft : (p.ult.phase === 'cast' ? 0 : p.ult.cooldown) },
      active: { p1: p.p1.active, p2: p.p2.casting, p3: p.p3.active, p4: p.p4.active, ult: p.ult.phase !== 'idle' },
      durations: { p4: p.p4.active ? 7 : (p.p4.cooldown ? 5 : 0), ult: p.ult.phase === 'active' ? 10 : (p.ult.cooldown || 0) },
    })
    // Etiquetas dos alvos
    const tags = []
    for (let i = 0; i < this.dummies.length; i++) {
      const d = this.dummies[i]
      _v1.copy(d.root.position); _v1.y += 2.35
      const s = this.project(_v1)
      tags.push({
        i, x: s.x, y: s.y, visible: !s.behind && s.x > -60 && s.x < this.width + 60 && s.y > -80 && s.y < this.height + 40 && this.state !== 'menu',
        hp: d.hp, maxHp: d.maxHp, pending: d.pending, dead: d.dead, state: d.state, active: d.state === 'active' && !d.dead,
      })
    }
    this.ui.updateTags(tags)
  }

  totalPending() {
    let n = 0
    for (const d of this.dummies) n += d.pending
    return Math.round(n)
  }

  // -------------------------------------------------------------------------
  // Loop de jogo
  // -------------------------------------------------------------------------
  get timeStopped() { return this.powers.ult.phase === 'active' }

  update(dt) {
    this.time += dt
    const p = this.powers
    this.heroSpeed = 0

    // 1) Entrada
    const pressed = this.input.drainPressed()
    for (const a of pressed) {
      if (a === 'jump') this.tryJump()
      else if (a === 'p1') this.tryPunch()
      else if (a === 'p2') this.tryBolt()
      else if (a === 'p3') this.tryTornado()
      else if (a === 'p4') this.tryVibration()
      else if (a === 'ult') this.tryUltimate()
    }
    const heldP1 = this.input.isHeld('p1')
    this.moveInput = this.input.getMoveVector()
    this.hero.update(dt)

    // 2) Temporizadores de recarga
    if (p.p1.cooldown > 0) p.p1.cooldown = Math.max(0, p.p1.cooldown - dt)
    if (p.p2.cooldown > 0) p.p2.cooldown = Math.max(0, p.p2.cooldown - dt)
    if (p.p3.cooldown > 0) p.p3.cooldown = Math.max(0, p.p3.cooldown - dt)
    if (p.p4.active) {
      p.p4.time -= dt
      if (p.p4.time <= 0) this.endVibration()
    } else if (p.p4.cooldown > 0) {
      p.p4.cooldown = Math.max(0, p.p4.cooldown - dt)
    }
    if (p.ult.phase === 'cooldown') {
      p.ult.cooldown = Math.max(0, p.ult.cooldown - dt)
      if (p.ult.cooldown <= 0) p.ult.phase = 'idle'
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt
      if (this.comboTimer <= 0) { this.comboTimer = 0; this.combo = 0 }
    }
    if (this.landTimer > 0) {
      this.landTimer -= dt
      if (this.landTimer <= 0 && this.hero.overrideName === 'Land') this.hero.overrideName = null
    }

    // 3) Habilidades em andamento
    this.processPunch(dt, heldP1)
    this.processBolt(dt)
    this.processTornado(dt)
    this.processUltimate(dt)

    // 4) Movimento e física do jogador
    this.updatePlayerMovement(dt)
    this.updateJump(dt)
    this.hero.syncTransform()
    this.hero.root.updateMatrixWorld(true)

    // 5) Tempo do mundo (zerado durante a parada temporal)
    const worldDt = p.ult.phase === 'active' ? 0 : dt
    this.worldDt = worldDt
    this.world.update(worldDt)
    this.updateDummies(worldDt)
    this.updateProjectiles(worldDt)
    this.updateChargeOrbVisual(dt)

    // 6) Relógio do treino
    if (this.timeLeft > 0) {
      this.timeLeft = Math.max(0, this.timeLeft - dt)
      if (this.timeLeft <= 0) {
        if (p.ult.phase === 'active') this.endTimeStop()
        if (p.ult.phase === 'cast') { p.ult.phase = 'cooldown'; p.ult.cooldown = 10; this.hero.overrideName = null }
        if (!this.finishPending) this.finishPending = this.kills >= NEEDED ? 'victory' : 'defeat'
      }
    }

    // 7) FX, câmera e animação
    this.updateHeroFx(dt, worldDt)
    this.updateTransientFx(dt)
    this.ringFx.update(dt)
    this.sparks.update(dt)
    this.sparksHero.update(dt)
    this.ghosts.update(dt)
    this.armGhosts.update(dt)
    this.vortex.update(dt, this.hero.position, this.time)
    this.updateCamera(dt)

    // 8) Fim de jogo
    if (this.finishPending && p.ult.phase !== 'active' && p.ult.phase !== 'cast') {
      // Pequeno atraso para o impacto final respirar.
      this.finishDelay = (this.finishDelay || 0) + dt
      if (this.finishDelay > 0.55) { this.finishGame(this.finishPending) }
    } else {
      this.finishDelay = 0
    }
  }

  blockedByAction() {
    const p = this.powers
    return p.p1.active || p.p2.casting || p.p3.active || p.ult.phase === 'cast' || p.ult.lock > 0 || this.landTimer > 0
  }

  movementFactor() {
    const p = this.powers
    if (p.ult.phase === 'cast' || p.ult.lock > 0) return 0
    if (p.p1.active) return 0
    if (p.p2.casting) return 0.12
    if (p.p3.active) return 0.3
    if (this.landTimer > 0) return 0.25
    return 1
  }

  updatePlayerMovement(dt) {
    const p = this.powers
    const input = this.moveInput
    const mag = input.mag
    const cf = Math.sin(this.cameraYaw), cz = Math.cos(this.cameraYaw)
    let dirX = 0, dirZ = 0
    if (mag > 0.08) {
      dirX = cf * input.y + cz * input.x
      dirZ = cz * input.y - cf * input.x
      const len = Math.hypot(dirX, dirZ) || 1
      dirX /= len; dirZ /= len
    }
    // Velocidade alvo por intensidade do analógico
    let targetSpeed = 0
    if (mag > 0.08) {
      if (mag < 0.38) targetSpeed = 1.3 + (mag / 0.38) * 1.2
      else if (mag < 0.82) targetSpeed = 2.5 + ((mag - 0.38) / 0.44) * 2.25
      else targetSpeed = 4.75 + ((mag - 0.82) / 0.18) * 5.0
    }
    targetSpeed *= this.movementFactor()
    if (p.p1.active || p.p2.casting) targetSpeed = 0
    const rate = targetSpeed > 0.1 ? (this.grounded ? 11 : 4.5) : (this.grounded ? 13 : 2.5)
    _v1.set(dirX * targetSpeed, 0, dirZ * targetSpeed)
    this.vel.lerp(_v1, damp(rate, dt))
    if (this.vel.lengthSq() < 0.0004) this.vel.set(0, 0, 0)
    this.hero.position.x += this.vel.x * dt
    this.hero.position.z += this.vel.z * dt
    this.resolveObstacles()
    const lim = BOUNDS - 0.44
    this.hero.position.x = clamp(this.hero.position.x, -lim, lim)
    this.hero.position.z = clamp(this.hero.position.z, -lim, lim)

    const speed = Math.hypot(this.vel.x, this.vel.z)
    this.heroSpeed = speed
    const lockedFacing = p.p1.active || p.p2.casting || p.ult.phase === 'cast' || p.ult.lock > 0 || (this.hero.overrideName === 'TimeStopCast')
    if (speed > 0.35 && !lockedFacing) {
      const targetYaw = Math.atan2(this.vel.x, this.vel.z)
      this.hero.yaw = angleLerp(this.hero.yaw, targetYaw, damp(15, dt))
    }
    let mode = 'Idle'
    if (speed > 0.35) mode = speed < 2.75 ? 'Walk' : speed < 6.4 ? 'Jog' : 'SuperRun'
    if (!this.grounded) mode = 'Fall'
    this.mode = mode

    // Locomoção só aparece quando não há ação de corpo inteiro em andamento
    if (!this.hero.overrideName) {
      let ts = 1
      if (mode === 'Walk') ts = clamp(speed / 2.9, 0.55, 1.35)
      else if (mode === 'Jog') ts = clamp(speed / 4.3, 0.75, 1.35)
      else if (mode === 'SuperRun') ts = clamp(speed / 6.8, 0.95, 1.5)
      this.hero.setLocomotion(mode, { timeScale: ts, fade: 0.1 })
    } else if (this.hero.overrideName === 'Tornado' || this.hero.overrideName === 'PunchBarrage') {
      // permite que o modo seja lido para FX mesmo com override
    }
  }

  resolveObstacles() {
    // Vibração Molecular: ignora obstáculos sólidos; apenas chão e limites do mapa permanecem.
    if (this.powers.p4.active) return
    const r = 0.44
    const pos = this.hero.position
    for (const c of this.world.colliders) {
      if (this.hero.position.y > c.height + 0.06) continue // pulo por cima de barreiras baixas
      const cx = clamp(pos.x, c.minX, c.maxX)
      const cz = clamp(pos.z, c.minZ, c.maxZ)
      let dx = pos.x - cx, dz = pos.z - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2)
        pos.x = cx + (dx / d) * r
        pos.z = cz + (dz / d) * r
      } else {
        // Centro dentro da caixa: empurra pelo lado mais próximo
        const left = pos.x - c.minX, right = c.maxX - pos.x
        const near = pos.z - c.minZ, far = c.maxZ - pos.z
        const m = Math.min(left, right, near, far)
        if (m === left) pos.x = c.minX - r
        else if (m === right) pos.x = c.maxX + r
        else if (m === near) pos.z = c.minZ - r
        else pos.z = c.maxZ + r
      }
      const vn = this.vel.x * dx + this.vel.z * dz
      if (vn < 0) { /* mantém o deslizamento */ }
    }
  }

  updateJump(dt) {
    if (this.grounded) return
    this.jumpTime += dt
    this.vy -= GRAVITY * dt
    this.hero.position.y += this.vy * dt
    if (this.hero.overrideName === 'Jump' && this.jumpTime > 0.2 && this.vy < 0.8) {
      this.hero.playAction('Fall', { once: false, fade: 0.12, restart: false, timeScale: 1 })
    }
    if (this.hero.position.y <= 0) {
      this.hero.position.y = 0
      const impact = -this.vy
      this.vy = 0; this.grounded = true
      this.hero.overrideName = null
      if (impact > 2) {
        this.landTimer = 0.27
        this.hero.playAction('Land', { once: true, fade: 0.06, restart: true })
        this.audio.land()
        this.shake = Math.max(this.shake, 0.3)
        _v1.copy(this.hero.position); _v1.y = 0.06
        this.ringFx.spawn(_v1, 0xffd84a, { radius: 2.9, duration: 0.36, thickness: 0.2 })
        this.sparksHero.emit({ pos: _v1.setY(0.12), count: 20, color: 0xffe14a, speed: 4.5, spread: 0.9, life: 0.36, gravity: -4, jitter: 0.35 })
        this.flashOrb(_v1.setY(0.22), 0xffe14a, 0.5, 0.16)
      }
      // Retoma locomoção no próximo quadro
      if (this.hero.overrideName === 'Fall') this.hero.overrideName = null
    }
  }

  updateDummies(worldDt) {
    if (worldDt <= 0) return
    const heroPos = this.hero.position
    for (const d of this.dummies) d.update(worldDt, heroPos)
  }

  updateCamera(dt) {
    const speedK = clamp((this.heroSpeed || 0) / 9.8, 0, 1)
    const portrait = this.orientation === 'portrait'
    const baseDist = portrait ? 7.9 : 7.1
    const desiredDist = baseDist + speedK * 2.3 + (this.powers.p3.active ? 0.8 : 0)
    const desiredHeight = 3.15 + this.cameraPitch + speedK * 0.75
    this.cameraDist += (desiredDist - this.cameraDist) * damp(3.4, dt)
    this.cameraHeight += (desiredHeight - this.cameraHeight) * damp(3.0, dt)
    const fx = Math.sin(this.cameraYaw), fz = Math.cos(this.cameraYaw)
    const hx = this.hero.position.x, hz = this.hero.position.z
    // A câmera acompanha o deslocamento rapidamente, mas com leve atraso elástico.
    _v1.set(hx - fx * this.cameraDist, this.cameraHeight + this.hero.position.y * 0.35, hz - fz * this.cameraDist)
    const lerp = damp(8.5, dt)
    this.camera.position.x += (_v1.x - this.camera.position.x) * lerp
    this.camera.position.y += (_v1.y - this.camera.position.y) * lerp
    this.camera.position.z += (_v1.z - this.camera.position.z) * lerp
    // Olha ligeiramente à frente do herói
    _v2.set(hx + fx * (0.9 + speedK * 0.6), 1.34, hz + fz * (0.9 + speedK * 0.6))
    this.lookTarget.lerp(_v2, damp(7.5, dt))
    // Tremor
    this.shake = Math.max(0, this.shake - dt * (1.4 + this.shake * 3.2))
    const sh = this.shake * 0.38
    this.camera.position.x += (Math.random() - 0.5) * sh
    this.camera.position.y += (Math.random() - 0.5) * sh
    this.camera.lookAt(this.lookTarget)
    // FOV mais amplo em alta velocidade
    const fovT = (portrait ? 58 : 56) + speedK * 8 + (this.powers.p3.active ? 3 : 0)
    if (Math.abs(this.camera.fov - fovT) > 0.02) {
      this.camera.fov += (fovT - this.camera.fov) * damp(4.0, dt)
      this.camera.updateProjectionMatrix()
    }
  }

  orbitCamera(dx, dy) {
    if (this.state !== 'playing') return
    this.cameraYaw -= dx * 0.0062
    this.cameraPitch = clamp(this.cameraPitch + dy * 0.012, -1.05, 2.2)
  }

  // -------------------------------------------------------------------------
  // Poder 1 — Rajada de Socos Super Velozes
  // -------------------------------------------------------------------------
  tryJump() {
    const p = this.powers
    if (!this.grounded) return
    if (p.p1.active || p.p2.casting || p.p3.active || p.ult.phase === 'cast' || p.ult.lock > 0 || this.landTimer > 0) return
    this.jumpTime = 0
    this.grounded = false
    this.vy = JUMP_V
    this.hero.playAction('Jump', { once: true, fade: 0.06, restart: true })
    this.audio.jump()
    _v1.copy(this.hero.position); _v1.y = 0.1
    this.sparksHero.emit({ pos: _v1, count: 12, color: 0xffe14a, speed: 4, spread: 0.9, life: 0.32, gravity: -5, jitter: 0.25 })
    this.ringFx.spawn(_v1, 0xffd84a, { radius: 1.4, duration: 0.28, thickness: 0.22, start: 0.25 })
  }

  tryPunch() {
    const p = this.powers
    if (p.p1.cooldown > 0 || p.p1.active || p.p2.casting || p.p3.active || p.ult.phase === 'cast' || p.ult.lock > 0 || this.landTimer > 0 || !this.grounded) return
    p.p1.active = true
    p.p1.time = 0
    p.p1.hitTimer = 0.05
    p.p1.hits = 0
    p.p1.popupTimer = 0
    this.aimAtNearest()
    this.hero.playAction('PunchBarrage', { once: false, fade: 0.07, restart: true, timeScale: 1 })
    this.audio.ui()
  }

  processPunch(dt, held) {
    const p1 = this.powers.p1
    if (!p1.active) return
    p1.time += dt
    if (p1.popupTimer > 0) p1.popupTimer -= dt
    p1.hitTimer += dt
    let guard = 0
    while (p1.hitTimer >= 0.05 && guard++ < 4) {
      p1.hitTimer -= 0.05
      this.punchStrike()
    }
    const wantsMore = held && p1.time < 2.2
    if (p1.time >= 2.2 || (p1.time >= 0.72 && !wantsMore)) this.endPunch()
  }

  endPunch() {
    const p1 = this.powers.p1
    if (!p1.active) return
    p1.active = false
    p1.cooldown = 1.05
    this.barragePopup.clear()
    if (this.hero.overrideName === 'PunchBarrage') this.hero.overrideName = null
  }

  punchStrike() {
    const p1 = this.powers.p1
    const side = p1.hits % 2 === 0 ? 'R' : 'L'
    p1.hits++
    const ua = this.hero.bones[`UpperArm${side}`]
    const la = this.hero.bones[`LowerArm${side}`]
    // Rastro fantasma do braço (afterimage)
    this.armGhosts.spawn(ua.matrixWorld, la.matrixWorld, 0xffdf4a, 0.55, 0.17)
    this.armGhosts.spawn(ua.matrixWorld, la.matrixWorld, 0xffffff, 0.3, 0.11, 0.86)
    const fwd = this.hero.forward(_v2)
    const hand = this.hero.boneWorld(`Hand${side}`, _v1)
    _v3.set(hand.x + fwd.x * 0.28, hand.y + 0.02, hand.z + fwd.z * 0.28)
    this.flashOrb(_v3, 0xffe45a, 0.28 + Math.random() * 0.14, 0.11)
    this.sparksHero.emit({ pos: _v3, count: 2, color: 0xffe45a, speed: 4.5, dir: fwd, bias: 1.8, spread: 0.5, life: 0.2, gravity: -2, jitter: 0.12 })

    const origin = this.hero.position
    let closest = null, closestD = 99, closestRes = null
    for (const d of this.dummies) {
      if (!d.targetable) continue
      const dx = d.root.position.x - origin.x, dz = d.root.position.z - origin.z
      const dist = Math.hypot(dx, dz)
      if (dist > 3.35) continue
      const dot = dist > 0.001 ? (dx * fwd.x + dz * fwd.z) / dist : 1
      if (dot < 0.12) continue
      _v1.set(d.root.position.x, d.root.position.y + 1.25 + (Math.random() - 0.5) * 0.5, d.root.position.z)
      const res = this.dealDamage(d, 13, fwd, { defer: this.timeStopped, silent: true })
      if (res && !res.ignored) {
        this.sparks.emit({ pos: _v1, count: 4, color: this.timeStopped ? 0x86ddff : 0xffd84a, speed: 4.5, dir: _v2.copy(fwd).multiplyScalar(-1), bias: 0.6, spread: 0.8, life: 0.26, gravity: -5, jitter: 0.22 })
        this.flashOrb(_v1, this.timeStopped ? 0x8fe6ff : 0xffe45a, 0.24, 0.09)
        if (dist < closestD) { closestD = dist; closest = d; closestRes = res }
      }
    }
    if (closest) {
      const shakeAmt = 0.07
      this.shake = Math.max(this.shake, shakeAmt)
      if (this.time - this.lastHitSound > 0.09) {
        this.lastHitSound = this.time
        this.audio.punch(p1.hits % 4 === 0)
      }
      if (p1.popupTimer <= 0) {
        p1.popupTimer = 0.1
        _v1.set(closest.root.position.x + (Math.random() - 0.5) * 0.5, closest.root.position.y + 1.9 + Math.random() * 0.3, closest.root.position.z)
        this.popupAt(_v1, { text: `+${closestRes.amount || 13}`, kind: this.timeStopped ? 'hold' : 'dmg', small: true })
      }
    }
  }

  // -------------------------------------------------------------------------
  // Dano, combo e pontuação
  // -------------------------------------------------------------------------
  dealDamage(target, amount, dir, opts = {}) {
    if (!target || target.state === 'recovering' || target.dead) return { ignored: true }
    if (opts.defer) {
      const res = target.takeDamage(amount, dir, { defer: true })
      if (!res || !res.deferred) return res || { ignored: true }
      _v1.set(target.root.position.x, target.root.position.y + 1.2, target.root.position.z)
      this.sparks.emit({ pos: _v1, count: 3, color: 0x86ddff, speed: 2.2, spread: 0.8, life: 0.3, gravity: 0.5, jitter: 0.25 })
      if (!opts.silent) {
        const anchor = this.anchorOf(target, new THREE.Vector3())
        this.popupAt(anchor, { text: `+${amount}`, kind: 'hold', small: opts.smallPopup })
      }
      return { amount, deferred: true }
    }
    const before = target.hp
    target.takeDamage(amount, dir, { ragdoll: opts.ragdoll, knock: opts.knock, reaction: opts.reaction })
    const applied = Math.min(before, amount)
    if (applied <= 0) return { amount: 0 }
    this.registerDamage(applied, target)
    if (!opts.silent) {
      const anchor = this.anchorOf(target, new THREE.Vector3())
      this.popupAt(anchor, { text: `+${applied}`, kind: 'dmg', small: opts.smallPopup })
    }
    return { amount: applied }
  }

  registerDamage(amount, target) {
    const applied = Math.max(0, Math.round(amount))
    if (!applied) return
    this.totalDamage += applied
    this.combo++
    this.comboTimer = 2.4
    this.bestCombo = Math.max(this.bestCombo, this.combo)
    const mult = 1 + Math.min(this.combo, 120) * 0.02
    this.score += Math.round(applied * 10 * mult)
  }

  anchorOf(d, out = new THREE.Vector3()) {
    return out.set(d.root.position.x, d.root.position.y + 1.28, d.root.position.z)
  }

  // -------------------------------------------------------------------------
  // Mira assistida
  // -------------------------------------------------------------------------
  pickAimTarget(maxDist = 24, minDot = -0.15, fallbackDist = 7) {
    const fwd = this.hero.forward(_v2)
    let best = null, bestScore = Infinity, fallback = null, fbDist = fallbackDist
    for (const d of this.dummies) {
      if (!d.targetable) continue
      const dx = d.root.position.x - this.hero.position.x
      const dz = d.root.position.z - this.hero.position.z
      const dist = Math.hypot(dx, dz)
      if (dist > maxDist) continue
      const dot = dist > 0.001 ? (dx * fwd.x + dz * fwd.z) / dist : 1
      if (dot >= minDot) {
        const score = dist - dot * 8
        if (score < bestScore) { bestScore = score; best = d }
      }
      if (dist < fbDist) { fbDist = dist; fallback = d }
    }
    return best || fallback
  }

  aimAtNearest() {
    const t = this.pickAimTarget(20, 0.0, 6.5)
    if (!t) return null
    const dx = t.root.position.x - this.hero.position.x
    const dz = t.root.position.z - this.hero.position.z
    if (Math.hypot(dx, dz) > 0.2) this.hero.yaw = Math.atan2(dx, dz)
    return t
  }

  // -------------------------------------------------------------------------
  // Poder 2 — Arremesso de Raio
  // -------------------------------------------------------------------------
  tryBolt() {
    const p = this.powers
    if (p.p2.cooldown > 0 || p.p2.casting || p.p1.active || p.p3.active || p.ult.phase === 'cast' || p.ult.lock > 0 || this.landTimer > 0 || !this.grounded) return
    p.p2.casting = true; p.p2.time = 0; p.p2.fired = false; p.p2.cooldown = 1.5
    this.boltAim = this.aimAtNearest()
    this.hero.playAction('Throw', { once: true, fade: 0.07, restart: true })
    this.audio.boltCharge()
    this.chargeOrb.visible = true
  }

  _boltOrigin(out = new THREE.Vector3()) {
    const fwd = this.hero.forward(_v2)
    const hand = this.hero.boneWorld('HandR', _v1)
    out.set(hand.x + fwd.x * 0.25, Math.max(1.2, hand.y + 0.28), hand.z + fwd.z * 0.25)
    return out
  }

  updateChargeOrbVisual(dt) {
    const p2 = this.powers.p2
    if (!p2.casting || p2.fired) {
      this.chargeOrb.visible = false
      this.chargeLight.intensity = 0
      return
    }
    const k = clamp(p2.time / 0.3, 0, 1)
    this._boltOrigin(_v1)
    this.chargeOrb.position.copy(_v1)
    this.chargeOrb.scale.setScalar(0.25 + k * 1.15 + Math.sin(this.time * 42) * 0.08)
    this.chargeOrb.rotation.y += dt * 9
    this.chargeOrb.material.opacity = 0.55 + k * 0.4
    this.chargeLight.position.copy(_v1)
    this.chargeLight.intensity = k * 26
    if (Math.random() < 0.6) {
      this.sparksHero.emit({ pos: _v1, count: 1, color: 0xffe45a, speed: 1.5 + k * 2.5, spread: 1, life: 0.24, gravity: 0.4, jitter: 0.18 })
    }
  }

  processBolt(dt) {
    const p2 = this.powers.p2
    if (!p2.casting) return
    p2.time += dt
    if (!p2.fired && p2.time >= 0.3) {
      p2.fired = true
      this.spawnBoltProjectile()
      this.audio.boltFire()
      this.shake = Math.max(this.shake, 0.24)
    }
    if (p2.time >= 0.58) {
      p2.casting = false
      if (this.hero.overrideName === 'Throw') this.hero.overrideName = null
      this.chargeOrb.visible = false
      this.chargeLight.intensity = 0
    }
  }

  _makeBoltMesh() {
    const group = new THREE.Group()
    const mkPts = () => {
      const pts = []
      for (let i = 0; i <= 9; i++) {
        const t = i / 9
        const edge = Math.sin(t * Math.PI)
        pts.push(new THREE.Vector3(
          (Math.random() - 0.5) * 0.3 * edge,
          (Math.random() - 0.5) * 0.26 * edge,
          -0.62 + t * 1.55,
        ))
      }
      return pts
    }
    const pa = mkPts(), pb = mkPts()
    group.add(boltRibbon(pa, 0xffd23a, 0.095, 0.9, new THREE.Vector3(4, 2.5, -2)))
    group.add(boltRibbon(pa, 0xfff8cf, 0.036, 0.95, new THREE.Vector3(4, 2.5, -2)))
    group.add(boltRibbon(pb, 0xffc531, 0.08, 0.75, new THREE.Vector3(-4, -2.5, -2)))
    group.add(boltRibbon(pb, 0xfff8cf, 0.03, 0.9, new THREE.Vector3(-4, -2.5, -2)))
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial({ color: 0xfff6c2, toneMapped: false, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }))
    core.scale.set(1, 1, 2.6)
    group.add(core)
    const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }))
    group.add(halo)
    const light = new THREE.PointLight(0xffd14a, 22, 8, 2)
    group.add(light)
    group.userData.core = core
    group.userData.halo = halo
    return group
  }

  spawnBoltProjectile() {
    const origin = this._boltOrigin(new THREE.Vector3())
    const fwd = this.hero.forward(new THREE.Vector3())
    let target = this.boltAim
    if (!target || !target.targetable) target = this.pickAimTarget(34, 0.3, 9)
    const dir = new THREE.Vector3()
    if (target) {
      this.anchorOf(target, _v1)
      dir.subVectors(_v1, origin).normalize()
    } else dir.copy(fwd)
    const group = this._makeBoltMesh()
    group.position.copy(origin)
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir)
    this.scene.add(group)
    const proj = { group, pos: origin.clone(), dir: dir.clone(), speed: 27, life: 2.4, target, frozen: false, markRelease: false, trailT: 0 }
    this.projectiles.push(proj)
    // Faíscas de lançamento
    this.sparksHero.emit({ pos: origin, count: 16, color: 0xffe14a, speed: 6, dir, bias: 1.2, spread: 0.7, life: 0.32, gravity: -3, jitter: 0.2 })
    this.flashOrb(origin, 0xffe45a, 0.5, 0.14)
    if (this.timeStopped) {
      proj.frozen = true
      if (target && target.targetable) {
        const res = target.takeDamage(48, dir, { defer: true })
        if (res && res.deferred) {
          proj.markRelease = true
          this.anchorOf(target, _v1)
          this.popupAt(_v1, { text: '+48', kind: 'hold', big: true })
          this.sparks.emit({ pos: _v1, count: 10, color: 0x8fe6ff, speed: 3.4, spread: 0.8, life: 0.35, gravity: 0.6, jitter: 0.3 })
        }
      }
    }
  }

  updateProjectiles(worldDt) {
    if (worldDt <= 0) return
    const arr = this.projectiles
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i]
      if (p.frozen) continue
      p.life -= worldDt
      if (p.life <= 0) { this.removeProjectile(i); continue }
      // Leve perseguição ao alvo para acertar alvos em movimento
      if (p.target && p.target.targetable) {
        this.anchorOf(p.target, _v1)
        _v2.subVectors(_v1, p.pos).normalize()
        p.dir.lerp(_v2, clamp(worldDt * 1.6, 0, 0.12)).normalize()
      }
      p.pos.addScaledVector(p.dir, p.speed * worldDt)
      p.group.position.copy(p.pos)
      p.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.dir)
      const pulse = 1 + Math.sin(this.time * 36) * 0.12
      p.group.userData.core.scale.set(pulse, pulse, 2.5)
      p.group.userData.halo.scale.setScalar(1 + Math.sin(this.time * 28) * 0.15)
      p.trailT += worldDt
      if (p.trailT > 0.018) {
        p.trailT = 0
        this.sparks.emit({ pos: p.pos, count: 1, color: 0xffd84a, speed: 1.4, dir: _v1.copy(p.dir).multiplyScalar(-1), bias: 0.5, spread: 1, life: 0.32, gravity: -1.5, jitter: 0.12 })
      }
      // Colisão com alvos
      let hit = false
      for (const d of this.dummies) {
        if (!d.targetable) continue
        _v1.set(d.root.position.x, d.root.position.y + 1.22, d.root.position.z)
        if (p.pos.distanceToSquared(_v1) < 1.12 * 1.12) {
          this.dealDamage(d, 48, p.dir, { reaction: 1.7 })
          this.flashOrb(_v1, 0xffe45a, 0.75, 0.2)
          this.ringFx.spawn(_v1, 0xffd84a, { radius: 2.3, duration: 0.32, start: 0.2, thickness: 0.3, y: _v1.y, vertical: true })
          this.sparks.emit({ pos: _v1, count: 22, color: 0xffe14a, speed: 7, spread: 1, life: 0.4, gravity: -5, jitter: 0.25 })
          this.sparks.emit({ pos: _v1, count: 10, color: 0xffffff, speed: 8, spread: 1, life: 0.25, gravity: -3, jitter: 0.2 })
          this.audio.zap()
          this.shake = Math.max(this.shake, 0.34)
          hit = true
          break
        }
      }
      if (hit) { this.removeProjectile(i); continue }
      // Colisão com cenário sólido
      let blocked = false
      for (const c of this.world.colliders) {
        if (p.pos.y < c.height + 0.15 && p.pos.x > c.minX - 0.1 && p.pos.x < c.maxX + 0.1 && p.pos.z > c.minZ - 0.14 && p.pos.z < c.maxZ + 0.14) { blocked = true; break }
      }
      if (blocked || Math.abs(p.pos.x) > 30 || Math.abs(p.pos.z) > 30) {
        this.flashOrb(p.pos, 0xffd84a, 0.55, 0.16)
        this.sparks.emit({ pos: p.pos, count: 14, color: 0xffe14a, speed: 5, spread: 1, life: 0.35, gravity: -5, jitter: 0.2 })
        this.audio.zap()
        this.removeProjectile(i)
      }
    }
  }

  removeProjectile(index) {
    const p = this.projectiles[index]
    if (!p) return
    this.scene.remove(p.group)
    disposeObject(p.group)
    this.projectiles.splice(index, 1)
  }

  /** Ao final da parada temporal, relâmpagos congelados em voo são liberados. */
  releaseFrozenProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]
      if (p.markRelease) {
        _v1.copy(p.pos)
        if (p.target) {
          this.anchorOf(p.target, _v1)
          this.sparks.emit({ pos: _v1, count: 14, color: 0x8fe6ff, speed: 5, spread: 1, life: 0.38, gravity: -4, jitter: 0.25 })
          this.flashOrb(_v1, 0x9fe8ff, 0.6, 0.2)
        }
        this.removeProjectile(i)
      } else if (p.frozen) {
        p.frozen = false
      }
    }
  }

  // -------------------------------------------------------------------------
  // Poder 3 — Tornado de Vácuo
  // -------------------------------------------------------------------------
  tryTornado() {
    const p = this.powers
    if (p.p3.cooldown > 0 || p.p3.active || p.p1.active || p.p2.casting || p.ult.phase === 'cast' || p.ult.lock > 0 || this.landTimer > 0 || !this.grounded) return
    p.p3.active = true; p.p3.time = 0; p.p3.tickTimer = 0.18; p.p3.exploded = false; p.p3.cooldown = 4.3
    p.p3.spin = 0; p.p3.spinTime = 0
    this.aimAtNearest()
    this.hero.playAction('Tornado', { once: true, fade: 0.08, restart: true })
    this.vortex.start()
    this.audio.tornadoStart()
    this.ui.toast('p3Full', 'power')
    this.shake = Math.max(this.shake, 0.14)
  }

  processTornado(dt) {
    const p3 = this.powers.p3
    if (!p3.active) return
    p3.time += dt
    // Rotação contínua de 6 voltas completas (termina em múltiplo de 2π para não saltar)
    if (p3.time > 0.08 && p3.time < 2.0) {
      p3.spinTime += dt
      const k = clamp(p3.spinTime / 1.92, 0, 1)
      this.hero.spinAngle = k * 6 * Math.PI * 2
    } else if (p3.time >= 2.0) {
      this.hero.spinAngle = 0
    }
    if (p3.time < 2.05) {
      p3.tickTimer -= dt
      let guard = 0
      while (p3.tickTimer <= 0 && guard++ < 3) {
        p3.tickTimer += 0.25
        this.tornadoTick()
      }
    }
    if (!p3.exploded && p3.time >= 2.06) {
      p3.exploded = true
      this.explodeTornado()
    }
    if (p3.time >= 2.34) {
      p3.active = false
      p3.spin = 0
      this.hero.spinAngle = 0
      this.vortex.stop()
      if (this.hero.overrideName === 'Tornado') this.hero.overrideName = null
      this.audio.tornadoStop(0.22)
    }
  }

  tornadoTick() {
    const ts = this.timeStopped
    const hx = this.hero.position.x, hz = this.hero.position.z
    for (const d of this.dummies) {
      if (!d.targetable) continue
      let dx = d.root.position.x - hx, dz = d.root.position.z - hz
      let dist = Math.hypot(dx, dz)
      if (dist > 7.6) continue
      if (dist < 0.01) { dx = 0; dz = 1; dist = 1 }
      const nx = dx / dist, nz = dz / dist
      const res = this.dealDamage(d, 7, _v2.set(nx, 0, nz), { defer: ts, silent: true })
      if (!ts) {
        // Sucção: puxa o alvo para perto do olho do tornado
        const room = Math.max(0, dist - 1.45)
        const step = Math.min(room, 0.62)
        d.root.position.x -= nx * step
        d.root.position.z -= nz * step
        d.tiltX += (-nz * 0.0) // mantém a mola apenas para golpes
      }
      if (res && !res.ignored) {
        _v1.set(d.root.position.x, d.root.position.y + 1.25 + (Math.random() - 0.5) * 0.6, d.root.position.z)
        this.sparks.emit({ pos: _v1, count: 5, color: ts ? 0x86ddff : 0xffd84a, speed: 4.5, dir: _v2.set(-nx, 0.4, -nz), bias: 0.8, spread: 0.9, life: 0.3, gravity: -1.5, jitter: 0.3 })
        this.popupAt(_v1.setY(d.root.position.y + 2.0), { text: '+7', kind: ts ? 'hold' : 'dmg', small: true })
      }
    }
  }

  explodeTornado() {
    const ts = this.timeStopped
    const hx = this.hero.position.x, hz = this.hero.position.z
    _v1.set(hx, 0.08, hz)
    this.ringFx.spawn(_v1, 0xffd84a, { radius: 7.6, duration: 0.62, start: 0.6, thickness: 0.13 })
    this.ringFx.spawn(_v1, 0x62e8ff, { radius: 6.0, duration: 0.55, start: 0.4, thickness: 0.17, delay: 0.06 })
    this.ringFx.spawn(_v1, 0xffffff, { radius: 4.2, duration: 0.4, start: 0.3, thickness: 0.08, delay: 0.02 })
    this.sparksHero.emit({ pos: _v1.setY(1.0), count: 46, color: 0xffd84a, speed: 13, spread: 1, life: 0.55, gravity: -3, drag: 2.2, jitter: 0.4 })
    this.sparksHero.emit({ pos: _v1, count: 26, color: 0x7fe9ff, speed: 10, spread: 1, life: 0.5, gravity: -1, drag: 2, jitter: 0.4 })
    this.flashOrb(_v1.setY(1.1), 0xffe45a, 1.3, 0.2)
    this.shake = Math.max(this.shake, 0.82)
    this.cameraShakeBurst = 0.6
    this.audio.tornadoBurst()
    this.ui.flash('gold')
    this.hero.spinAngle = 0
    this.vortex.stop()
    for (const d of this.dummies) {
      if (!d.targetable) continue
      let dx = d.root.position.x - hx, dz = d.root.position.z - hz
      const dist = Math.hypot(dx, dz)
      if (dist > 6.9) continue
      if (dist < 0.01) { dx = 0; dz = 1 }
      const l = Math.hypot(dx, dz)
      _v2.set(dx / l, 0, dz / l)
      this.dealDamage(d, 55, _v2, { defer: ts, ragdoll: !ts, knock: 1.35, reaction: 2 })
      _v1.set(d.root.position.x, d.root.position.y + 1.2, d.root.position.z)
      this.flashOrb(_v1, ts ? 0x8fe6ff : 0xffe45a, 0.7, 0.17)
      if (!ts) this.ringFx.spawn(_v1, 0xffd84a, { radius: 2.6, duration: 0.34, start: 0.2, thickness: 0.28, y: _v1.y, vertical: true })
    }
  }

  // -------------------------------------------------------------------------
  // Poder 4 — Vibração Molecular (7s)
  // -------------------------------------------------------------------------
  tryVibration() {
    const p = this.powers
    if (p.p4.active || p.p4.cooldown > 0 || p.p1.active || p.p2.casting || p.p3.active || p.ult.phase === 'cast' || p.ult.lock > 0 || this.landTimer > 0) return
    p.p4.active = true; p.p4.time = 7; p.p4.cooldown = 0
    this.hero.setVibration(true)
    this.audio.phaseStart()
    this.ui.toast('phaseOn', 'phase')
    _v1.copy(this.hero.position); _v1.y = 0.08
    this.ringFx.spawn(_v1, 0x74e9ff, { radius: 3.2, duration: 0.45, start: 0.25, thickness: 0.22 })
    this.sparksHero.emit({ pos: _v1.setY(1.0), count: 24, color: 0x86e8ff, speed: 6, spread: 1, life: 0.45, gravity: 0, jitter: 0.4 })
    this.shake = Math.max(this.shake, 0.15)
    this.ui.flash('cyan')
  }

  endVibration() {
    const p4 = this.powers.p4
    if (!p4.active) return
    p4.active = false; p4.time = 0; p4.cooldown = 5
    this.hero.setVibration(false)
    this.audio.phaseStop()
    this.ui.toast('phaseOff', 'phase')
    this.hero.jitter.set(0, 0, 0)
  }

  // -------------------------------------------------------------------------
  // Especial — Parar o Tempo (10s)
  // -------------------------------------------------------------------------
  tryUltimate() {
    const u = this.powers.ult
    if (u.phase !== 'idle' || u.cooldown > 0 || this.powers.p1.active || this.powers.p2.casting || this.powers.p3.active) return
    if (!this.grounded || this.landTimer > 0) return
    u.phase = 'cast'; u.castTime = 0; u.fired = false; u.lock = 0; u.timeLeft = 0
    this.aimAtNearest()
    this.vel.multiplyScalar(0.15)
    this.hero.playAction('TimeStopCast', { once: true, fade: 0.07, restart: true })
    this.audio.ui()
    this.ui.toast('ultCharging', 'timestop')
  }

  processUltimate(dt) {
    const u = this.powers.ult
    if (u.phase === 'cast') {
      u.castTime += dt
      if (!u.fired && u.castTime >= 0.42) {
        u.fired = true
        this.fireTimeStop()
      }
    } else if (u.phase === 'active') {
      const before = Math.ceil(u.timeLeft)
      u.timeLeft -= dt
      if (u.lock > 0) {
        u.lock -= dt
        if (u.lock <= 0) {
          if (this.hero.overrideName === 'TimeStopCast') this.hero.overrideName = null
        }
      }
      const after = Math.ceil(u.timeLeft)
      if (after !== before && after > 0 && after <= 3) this.audio.timeStopTick(true)
      if (u.timeLeft <= 0) this.endTimeStop()
    }
  }

  fireTimeStop() {
    const u = this.powers.ult
    u.phase = 'active'; u.timeLeft = 10; u.lock = 0.16
    // Projéteis já em voo congelam imediatamente
    for (const p of this.projectiles) { if (!p.frozen) p.frozen = true; p.markRelease = false }
    const hx = this.hero.position.x, hz = this.hero.position.z
    _v1.set(hx, 0.08, hz)
    // Onda de choque radial azul/dourada
    this.ringFx.spawn(_v1, 0x6fdcff, { radius: 17, duration: 1.05, start: 0.5, thickness: 0.085 })
    this.ringFx.spawn(_v1, 0xffd35a, { radius: 12.5, duration: 0.9, start: 0.4, thickness: 0.12, delay: 0.06 })
    this.ringFx.spawn(_v1, 0xffffff, { radius: 8.5, duration: 0.7, start: 0.3, thickness: 0.06, delay: 0.04 })
    // Anel vertical no peito
    _v1.set(hx, 1.25, hz)
    this.ringFx.spawn(_v1, 0x8fe8ff, { radius: 5.2, duration: 0.62, start: 0.4, thickness: 0.14, vertical: true, y: 1.25 })
    this.ringFx.spawn(_v1, 0xffd35a, { radius: 4.2, duration: 0.55, start: 0.3, thickness: 0.1, vertical: true, y: 1.25, delay: 0.06 })
    _v1.set(hx, 1.1, hz)
    this.sparksHero.emit({ pos: _v1, count: 70, color: 0x7fe4ff, speed: 15, spread: 1, life: 0.85, gravity: 0, drag: 2.6, jitter: 0.5 })
    this.sparksHero.emit({ pos: _v1, count: 45, color: 0xffd35a, speed: 11, spread: 1, life: 0.75, gravity: -1, drag: 2.2, jitter: 0.5 })
    this.flashOrb(_v1, 0xbfefff, 1.5, 0.35)
    this.shake = Math.max(this.shake, 0.95)
    this.audio.timeStopStart()
    this.ui.timeStop(true)
    this.ui.toast('tsStart', 'timestop')
    this.ui.flash('blue')
  }

  endTimeStop() {
    const u = this.powers.ult
    if (u.phase !== 'active') return
    u.phase = 'cooldown'; u.cooldown = 15; u.timeLeft = 0; u.lock = 0
    if (this.hero.overrideName === 'TimeStopCast') this.hero.overrideName = null
    const hx = this.hero.position.x, hz = this.hero.position.z
    let released = 0
    // Todo o dano retido nos alvos é aplicado simultaneamente
    for (const d of this.dummies) {
      const amt = d.pending
      if (amt <= 0) continue
      let dx = d.root.position.x - hx, dz = d.root.position.z - hz
      const l = Math.hypot(dx, dz) || 1
      _v2.set(dx / l, 0, dz / l)
      const got = d.releasePending({ dir: _v2 })
      if (got > 0) {
        released += got
        this.retainedTotal += got
        this.registerDamage(got, d)
        _v1.set(d.root.position.x, d.root.position.y + 1.25, d.root.position.z)
        this.popupAt(_v1, { text: `+${Math.round(got)}`, kind: 'release', big: true })
        this.ringFx.spawn(_v1, 0x6fdcff, { radius: 4.6, duration: 0.6, start: 0.35, thickness: 0.2, y: _v1.y, vertical: true })
        this.ringFx.spawn(_v1, 0xffd35a, { radius: 3.6, duration: 0.52, start: 0.25, thickness: 0.22, y: _v1.y, vertical: true, delay: 0.06 })
        this.flashOrb(_v1, 0xbfefff, 1.15, 0.3)
        this.flashOrb(_v1, 0xffd35a, 0.85, 0.26)
        this.sparks.emit({ pos: _v1, count: 26, color: 0x8fe6ff, speed: 9, spread: 1, life: 0.55, gravity: -4, jitter: 0.35 })
        this.sparks.emit({ pos: _v1, count: 16, color: 0xffd35a, speed: 7.5, spread: 1, life: 0.5, gravity: -4, jitter: 0.35 })
      }
    }
    this.releaseFrozenProjectiles()
    this.audio.timeStopRelease()
    _v1.set(hx, 0.09, hz)
    this.ringFx.spawn(_v1, 0x8fe8ff, { radius: 12, duration: 0.8, start: 0.5, thickness: 0.1 })
    this.ringFx.spawn(_v1, 0xffd35a, { radius: 8.5, duration: 0.65, start: 0.4, thickness: 0.13, delay: 0.05 })
    _v1.set(hx, 1.1, hz)
    this.sparksHero.emit({ pos: _v1, count: 48, color: 0x8fe6ff, speed: 11, spread: 1, life: 0.65, gravity: -2, drag: 2, jitter: 0.4 })
    this.flashOrb(_v1, 0xbff0ff, 1.2, 0.28)
    this.shake = Math.max(this.shake, 1.05)
    this.ui.flash('release')
    this.ui.timeStop(false)
    this.ui.toast(released > 0 ? 'tsEnd' : 'tsEndQuiet', 'timestop')
    if (released > 0) {
      _v1.set(hx, 2.5, hz)
      this.popupAt(_v1, { text: `+${Math.round(released)}`, kind: 'releasedTotal', big: true })
    }
  }

  finishGame(result) {
    if (this.state !== 'playing') return
    this.state = result
    this.input.setEnabled(false)
    this.audio.stopAllLoops()
    this.audio.setPaused(false)
    this.ui.timeStop(false)
    this.ui.setPaused(false)
    if (result === 'victory') this.audio.victory()
    else this.audio.defeat()
    this.ui.onGameEnd({
      result,
      score: Math.round(this.score),
      kills: this.kills,
      needed: NEEDED,
      timeLeft: this.timeLeft,
      bestCombo: this.bestCombo,
      totalDamage: Math.round(this.totalDamage),
      retainedTotal: Math.round(this.retainedTotal),
    })
  }
}

function disposeObject(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose()
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material]
      mats.forEach((m) => { if (m !== undefined) m.dispose?.() })
    }
  })
}

// ---------------------------------------------------------------------------
// FX do jogador, arcos elétricos e flashes (anexados à classe para manter o arquivo modular)
// ---------------------------------------------------------------------------
Object.assign(Game.prototype, {
  flashOrb(pos, color = 0xffe45a, size = 0.25, life = 0.16) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat)
    mesh.position.copy(pos)
    mesh.scale.setScalar(size * 0.4)
    this.scene.add(mesh)
    this.flashes.push({ mesh, life, maxLife: life, size, spin: (Math.random() - 0.5) * 6 })
  },

  heroArc(start, dir, length, color = 0xffe14a, opts = {}) {
    const s = _v1.copy(start)
    _v2.copy(dir).normalize()
    const end = s.clone().addScaledVector(_v2, length)
    if (end.y < 0.08) end.y = 0.08
    const life = opts.life ?? 0.14
    const mesh = makeLightning(s, end, {
      color, width: opts.width ?? 0.052, segments: opts.segments ?? 7,
      amp: opts.amp ?? 0.22, lookFrom: this.camera.position, branches: opts.branches ?? 1,
    })
    this.scene.add(mesh)
    const mats = mesh.userData.materials.map((m) => { m.userData.baseOpacity = m.opacity; return m })
    this.arcs.push({ mesh, life, maxLife: life, mats })
  },

  updateTransientFx(dt) {
    // Arcos
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i]
      a.life -= dt
      if (a.life <= 0) {
        this.scene.remove(a.mesh); disposeObject(a.mesh); this.arcs.splice(i, 1)
        continue
      }
      const k = a.life / a.maxLife
      for (const m of a.mats) m.opacity = m.userData.baseOpacity * k
    }
    // Flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i]
      f.life -= dt
      if (f.life <= 0) {
        this.scene.remove(f.mesh); f.mesh.geometry.dispose(); f.mesh.material.dispose(); this.flashes.splice(i, 1)
        continue
      }
      const k = 1 - f.life / f.maxLife
      const ease = 1 - Math.pow(1 - k, 2)
      f.mesh.scale.setScalar(f.size * (0.4 + ease * 1.9))
      f.mesh.material.opacity = 0.85 * (1 - k) * (1 - k)
      f.mesh.rotation.y += f.spin * dt
      f.mesh.rotation.x += f.spin * 0.5 * dt
    }
  },

  _randomBackDir(out, fwd, right, upBias = 0.2, sideBias = 0.35) {
    return out.set(
      -fwd.x + right.x * (Math.random() - 0.5) * 2 * sideBias,
      upBias + (Math.random() - 0.5) * 0.7,
      -fwd.z + right.z * (Math.random() - 0.5) * 2 * sideBias,
    ).normalize()
  },

  updateHeroFx(dt, worldDt) {
    const p = this.powers
    const fx = this.heroFx
    const hero = this.hero
    const fwd = hero.forward(new THREE.Vector3())
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x)
    const tsActive = p.ult.phase === 'active'

    // --- Vibração Molecular: jitter horizontal de altíssima frequência + fantasmas ---
    if (p.p4.active) {
      const t = this.time
      hero.jitter.set(Math.sin(t * 97) * 0.055 + Math.sin(t * 173) * 0.02, 0, Math.cos(t * 83) * 0.04)
      fx.phaseGhost -= dt
      let guard = 0
      while (fx.phaseGhost <= 0 && guard++ < 3) {
        fx.phaseGhost += 0.032
        this.ghosts.spawn({ color: 0x6fe8ff, opacity: 0.3, life: 0.21, fade: 1.5, offset: _v1.set((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.15), scale: 1 })
        this.ghosts.spawn({ color: 0xd4f7ff, opacity: 0.22, life: 0.16, fade: 1.4, offset: _v1.set((Math.random() - 0.5) * 0.2, 0, (Math.random() - 0.5) * 0.1), scale: 1.01 })
      }
      fx.phaseArc -= dt
      while (fx.phaseArc <= 0) {
        fx.phaseArc += 0.055
        const names = ['Chest', 'Head', 'LowerArmL', 'LowerArmR', 'UpperLegL', 'UpperLegR', 'HandL', 'HandR']
        const name = names[Math.floor(Math.random() * names.length)]
        const start = hero.boneWorld(name, new THREE.Vector3())
        const dir = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.3) * 1.4, (Math.random() - 0.5) * 2).normalize()
        this.heroArc(start, dir, 0.55 + Math.random() * 0.65, Math.random() < 0.5 ? 0x7fe9ff : 0xe6fbff, { width: 0.045, amp: 0.23, life: 0.12, branches: 1, segments: 6 })
      }
      this.sparksHero.emit({
        pos: _v1.set(hero.position.x + (Math.random() - 0.5) * 0.7, hero.position.y + 0.2 + Math.random() * 1.5, hero.position.z + (Math.random() - 0.5) * 0.7),
        count: 1, color: Math.random() < 0.5 ? 0x7fe9ff : 0xffe14a, speed: 2.2, spread: 1, life: 0.35, gravity: 0.8, jitter: 0.15, drag: 1.5,
      })
    } else {
      hero.jitter.multiplyScalar(Math.max(0, 1 - dt * 12))
      fx.phaseGhost = 0; fx.phaseArc = 0
    }

    // --- Super-Corrida: rastro contínuo de raios + fantasmas + faíscas ---
    if (this.mode === 'SuperRun' && this.grounded && !p.p2.casting && !p.p3.active && hero.overrideName !== 'PunchBarrage') {
      fx.runGhost -= dt
      if (fx.runGhost <= 0) {
        fx.runGhost = 0.048
        this.ghosts.spawn({ color: 0xffd23f, opacity: 0.33, life: 0.27, fade: 1.35 })
        if (p.p4.active) this.ghosts.spawn({ color: 0x7fe9ff, opacity: 0.25, life: 0.22, fade: 1.3 })
      }
      fx.runArc -= dt
      while (fx.runArc <= 0) {
        fx.runArc += 0.06
        const anchors = ['Chest', 'LowerArmL', 'LowerArmR', 'FootL', 'FootR']
        const name = anchors[Math.floor(Math.random() * anchors.length)]
        const start = hero.boneWorld(name, new THREE.Vector3())
        if (name === 'Chest') { start.addScaledVector(fwd, -0.18); start.y += 0.1 + Math.random() * 0.2 }
        const dir = this._randomBackDir(new THREE.Vector3(), fwd, right, 0.18, 0.45)
        this.heroArc(start, dir, 0.75 + Math.random() * 0.75, Math.random() < 0.3 ? 0xfff4b0 : 0xffd83a, { width: 0.06, amp: 0.25, life: 0.14, branches: 1 })
      }
      fx.runSpark -= dt
      while (fx.runSpark <= 0) {
        fx.runSpark += 0.022
        const names = ['Chest', 'LowerArmL', 'LowerArmR', 'FootL', 'FootR']
        const start = hero.boneWorld(names[Math.floor(Math.random() * names.length)], new THREE.Vector3())
        if (start.y < 0.1) start.y = 0.1
        this.sparksHero.emit({ pos: start, count: 1, color: Math.random() < 0.35 ? 0xfff6c0 : 0xffd43a, speed: 2.3, dir: _v2.set(-fwd.x, 0.25, -fwd.z), bias: 0.9, spread: 0.55, life: 0.42, gravity: -1.4, drag: 0.8, jitter: 0.12 })
      }
    } else {
      fx.runGhost = Math.max(0, fx.runGhost - dt); fx.runArc = Math.max(0, fx.runArc - dt); fx.runSpark = Math.max(0, fx.runSpark - dt)
    }

    // --- Parada temporal: arcos azuis/dourados e cópias fantasma do jogador ---
    if (tsActive) {
      fx.tsArc -= dt
      while (fx.tsArc <= 0) {
        fx.tsArc += 0.1
        const names = ['Chest', 'Head', 'LowerArmL', 'LowerArmR', 'FootL', 'FootR', 'HandL', 'HandR']
        const name = names[Math.floor(Math.random() * names.length)]
        const start = hero.boneWorld(name, new THREE.Vector3())
        const dir = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.25) * 1.3, (Math.random() - 0.5) * 2).normalize()
        this.heroArc(start, dir, 0.65 + Math.random() * 0.8, Math.random() < 0.55 ? 0x82e6ff : 0xffdf6a, { width: 0.05, amp: 0.25, life: 0.15, branches: 1 })
      }
      fx.tsGhost -= dt
      if (fx.tsGhost <= 0) {
        fx.tsGhost = 0.085
        this.ghosts.spawn({ color: 0x7fdcff, opacity: 0.18, life: 0.3, fade: 0.8, offset: _v1.set(0, 0, 0) })
      }
    } else {
      fx.tsArc = 0; fx.tsGhost = 0
    }

    // --- Faíscas ocasionais no Idle ---
    const idleish = this.mode === 'Idle' && !hero.overrideName && this.grounded
    if (idleish && !p.p4.active && !tsActive) {
      fx.idleArc -= dt
      if (fx.idleArc <= 0) {
        fx.idleArc = 0.5 + Math.random() * 0.75
        const spots = ['Chest', 'LowerArmL', 'LowerArmR', 'UpperLegL', 'UpperLegR', 'Head']
        const name = spots[Math.floor(Math.random() * spots.length)]
        const start = hero.boneWorld(name, new THREE.Vector3())
        const dir = new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2).normalize()
        this.heroArc(start, dir, 0.35 + Math.random() * 0.4, Math.random() < 0.7 ? 0xffdf4a : 0xfff3a8, { width: 0.036, amp: 0.16, life: 0.12, branches: 1, segments: 5 })
        this.sparksHero.emit({ pos: start, count: 2, color: 0xffe14a, speed: 1.3, spread: 1, life: 0.3, gravity: -0.8, drag: 1.6, jitter: 0.08 })
      }
    }

    // --- Faíscas de passada ---
    if (this.grounded && (this.mode === 'Walk' || this.mode === 'Jog' || this.mode === 'SuperRun') && !this.hero.overrideName) {
      fx.step -= dt * (this.mode === 'Walk' ? 1 : this.mode === 'Jog' ? 1.55 : 2.5)
      if (fx.step <= 0) {
        fx.step = 0.27
        const side = Math.random() < 0.5 ? 'FootL' : 'FootR'
        const start = hero.boneWorld(side, new THREE.Vector3()); start.y = 0.07
        this.sparksHero.emit({ pos: start, count: this.mode === 'SuperRun' ? 3 : 1, color: 0xffd84a, speed: 2.4, dir: _v2.set(-fwd.x, 0.6, -fwd.z), bias: 0.6, spread: 0.7, life: 0.3, gravity: -3, jitter: 0.14 })
      }
    }

    // --- Rajada de socos: cópia fantasma do corpo ---
    if (p.p1.active) {
      fx.punchGhost = (fx.punchGhost || 0) - dt
      if (fx.punchGhost <= 0) {
        fx.punchGhost = 0.11
        this.ghosts.spawn({ color: 0xffd84a, opacity: 0.17, life: 0.2, fade: 0.9 })
      }
    }

    // --- Carga do Ultimate: faíscas convergindo para as mãos ---
    if (p.ult.phase === 'cast') {
      const chest = hero.boneWorld('Chest', new THREE.Vector3()); chest.y += 0.1
      const a = this.time * 14
      _v1.set(chest.x + Math.cos(a) * 0.9, chest.y + Math.sin(a * 1.3) * 0.55, chest.z + Math.sin(a) * 0.9)
      this.sparksHero.emit({ pos: _v1, count: 2, color: Math.random() < 0.5 ? 0x8fe6ff : 0xffd35a, speed: 4, dir: _v2.subVectors(chest, _v1).normalize(), bias: 1.2, spread: 0.25, life: 0.28, gravity: 0, jitter: 0.05, drag: 0.4 })
    }
  },
})
