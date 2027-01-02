// O velocista: rig esquelético, acessórios emissivos, mixer com crossfade 0.1s,
// camada aditiva de vibração e leitura de posições dos ossos para FX.
import * as THREE from 'three'
import { buildHumanoid, createHeroClips } from './humanoid.js'

const HERO_PALETTE = {
  primary: 0xd51e30, secondary: 0x981426, dark: 0x171c29, accent: 0xffc31f, skin: 0xd99a6c,
}

function boltShape() {
  const s = new THREE.Shape()
  const pts = [[-0.015, 0.125], [0.085, 0.125], [0.024, 0.028], [0.09, 0.028], [-0.04, -0.14], [-0.012, -0.028], [-0.09, -0.028]]
  s.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1])
  s.closePath()
  return new THREE.ShapeGeometry(s)
}

export class Hero {
  constructor(scene) {
    this.scene = scene
    this.rig = buildHumanoid({ palette: HERO_PALETTE, roughness: 0.42, metalness: 0.38, emissive: 0x000000 })
    this.root = this.rig.rig
    this.bones = this.rig.bones
    this.baseMat = this.rig.material
    this.root.position.set(0, 0, -6.8)
    this.position = this.root.position
    this.yaw = 0
    this.spinAngle = 0
    this.jitter = new THREE.Vector3()
    scene.add(this.root)

    this._buildAccessories()
    this._buildAnimations()

    this.baseName = 'Idle'
    this.overrideName = null
    this.vibTarget = 0
    this.vibWeight = 0
    this.phaseMix = 0
    this.phaseTarget = 0
    this.lookYaw = 0
  }

  _buildAccessories() {
    const b = this.bones
    this.glow = new THREE.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false, side: THREE.DoubleSide })
    this.glowPale = new THREE.MeshBasicMaterial({ color: 0xfff3b0, toneMapped: false })
    this.darkGlow = new THREE.MeshBasicMaterial({ color: 0x24120f, toneMapped: false })
    this.extras = []
    const add = (mesh, parent, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
      mesh.position.set(...pos); mesh.rotation.set(...rot); mesh.scale.set(...scale)
      parent.add(mesh); this.extras.push(mesh); return mesh
    }
    const shape = boltShape()
    // Emblema no peito e nas costas
    add(new THREE.Mesh(shape, this.glow), b.Chest, [0, 0.22, 0.172], [0, 0, 0], [0.82, 0.82, 0.82])
    add(new THREE.Mesh(shape, this.glow), b.Chest, [0, 0.22, -0.172], [0, Math.PI, 0], [0.95, 0.95, 0.95])
    // Olhos / viseira
    add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.022, 0.026), this.glowPale), b.Head, [0.045, 0.122, 0.102], [0, 0, -0.16])
    add(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.022, 0.026), this.glowPale), b.Head, [-0.045, 0.122, 0.102], [0, 0, 0.16])
    // Raios laterais do capacete
    for (const s of [-1, 1]) {
      add(new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.15, 4), this.glow), b.Head, [s * 0.13, 0.15, -0.02], [0, 0, s * -Math.PI / 2], [1, 1, 0.55])
    }
    // Cintos, braceletes e nadadeiras nos cotovelos
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1
      add(new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.018, 5, 10), this.glow), b[`LowerArm${side}`], [0, -0.195, 0], [Math.PI / 2, 0, 0], [1, 1, 1])
      add(new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.17, 4), this.glow), b[`LowerArm${side}`], [0, 0.03, -0.065], [-1.05, 0, 0], [1, 1, 0.55])
      // Asas nos calcanhares
      add(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.17, 4), this.glow), b[`Foot${side}`], [s * 0.065, 0.02, -0.09], [-1.15, 0, s * -0.45], [1, 1, 0.5])
      add(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.035, 0.03), this.glow), b[`Foot${side}`], [0, -0.012, -0.108])
      // Faixa dourada no bíceps
      add(new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.014, 5, 10), this.glow), b[`UpperArm${side}`], [0, -0.06, 0], [Math.PI / 2, 0, 0], [1, 1, 1])
    }
    // Detalhes laterais do tronco
    for (const s of [-1, 1]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.05), this.glow), b.Chest, [s * 0.215, 0.2, 0.02], [0, 0, s * 0.12])
    }
    // Faixa dourada na cintura
    add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 5, 8), this.glow), b.Hips, [0, 0.075, 0], [Math.PI / 2, 0, 0], [1, 0.7, 1])
    // "Relâmpago" nas costas: duas fitas luminosas presas ao tronco
    add(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 4), this.glow), b.Spine, [0.07, 0.07, -0.13], [-0.95, 0, -0.5], [1, 1, 0.45])
    add(new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 4), this.glow), b.Spine, [-0.07, 0.04, -0.13], [-0.95, 0, 0.5], [1, 1, 0.45])
  }

  _buildAnimations() {
    this.clips = createHeroClips()
    this.mixer = new THREE.AnimationMixer(this.root)
    this.actions = {}
    for (const [name, clip] of Object.entries(this.clips)) {
      const action = this.mixer.clipAction(clip)
      action.enabled = true
      if (name === 'VibrateOverlay') {
        action.blendMode = THREE.AdditiveAnimationBlendMode
        action.setLoop(THREE.LoopRepeat, Infinity)
      }
      this.actions[name] = action
    }
    this.vibAction = this.actions.VibrateOverlay
    this.vibAction.setEffectiveWeight(0)
    this.current = null
    this._playBase('Idle', { fade: 0, timeScale: 1 })
  }

  _playBase(name, { fade = 0.1, timeScale = 1, once = false, restart = false } = {}) {
    const next = this.actions[name]
    if (!next) return
    if (this.current === next && !restart) {
      next.setEffectiveTimeScale(timeScale)
      return
    }
    const prev = this.current
    next.reset()
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity)
    next.clampWhenFinished = once
    next.enabled = true
    next.setEffectiveTimeScale(timeScale)
    next.setEffectiveWeight(1)
    next.play()
    if (prev && prev !== next && fade > 0) next.crossFadeFrom(prev, fade, false)
    else if (prev && prev !== next) prev.stop()
    this.current = next
    this.baseName = name
  }

  /** Locomoção contínua (Idle, Walk, Jog, SuperRun, Fall) com crossfade rápido. */
  setLocomotion(name, { timeScale = 1, fade = 0.1 } = {}) {
    if (this.overrideName) return
    this._playBase(name, { fade, timeScale })
  }

  /** Ação de corpo inteiro (Salto, Land, Throw, Tornado, TimeStopCast, PunchBarrage). */
  playAction(name, { timeScale = 1, fade = 0.1, restart = true, once = true } = {}) {
    this.overrideName = name
    this._playBase(name, { fade, timeScale, once, restart })
  }

  clearOverride(returnTo = 'Idle', timeScale = 1) {
    if (!this.overrideName) return
    this.overrideName = null
    this._playBase(returnTo, { fade: 0.1, timeScale })
  }

  /** Liga/desliga camada aditiva de vibração molecular. */
  setVibration(active) {
    this.vibTarget = active ? 1 : 0
    this.phaseTarget = active ? 1 : 0
    if (active) {
      this.vibAction.reset().play()
    }
  }

  update(dt) {
    // Camada aditiva com rampa de peso
    if (this.vibWeight !== this.vibTarget) {
      const dir = this.vibTarget > this.vibWeight ? 1 : -1
      this.vibWeight = THREE.MathUtils.clamp(this.vibWeight + dir * dt * 9, 0, 1)
      this.vibAction.setEffectiveWeight(this.vibWeight)
      if (this.vibWeight <= 0 && this.vibTarget === 0) this.vibAction.stop()
    }
    // Transparência fantasmagórica
    if (this.phaseMix !== this.phaseTarget) {
      const dir = this.phaseTarget > this.phaseMix ? 1 : -1
      this.phaseMix = THREE.MathUtils.clamp(this.phaseMix + dir * dt * 7, 0, 1)
    }
    const p = this.phaseMix
    const transparent = p > 0.02
    if (this.baseMat.transparent !== transparent) {
      this.baseMat.transparent = transparent
      this.baseMat.needsUpdate = true
    }
    this.baseMat.opacity = 1 - p * 0.38
    this.baseMat.depthWrite = p < 0.65
    this.baseMat.emissive.setRGB(0.04 * p, 0.24 * p, 0.55 * p)
    this.baseMat.emissiveIntensity = 0.25 + p * 0.55
    for (const m of this.extras) {
      if (m.material.transparent !== transparent) {
        m.material.transparent = transparent
        m.material.needsUpdate = true
      }
      m.material.opacity = 1 - p * 0.18
    }
    this.mixer.update(dt)
  }

  /** Copia posição/facing + spin + jitter para o rig antes de ler ossos. */
  syncTransform() {
    this.root.position.copy(this.position).add(this.jitter)
    this.root.rotation.set(0, this.yaw + this.spinAngle, 0)
  }

  boneWorld(name, out = new THREE.Vector3()) {
    this.bones[name].getWorldPosition(out)
    return out
  }

  /** Direção "para frente" do personagem no espaço do mundo. */
  forward(out = new THREE.Vector3()) {
    return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw))
  }

  reset() {
    this.position.set(0, 0, -6.8)
    this.yaw = 0; this.spinAngle = 0
    this.jitter.set(0, 0, 0)
    this.vibTarget = 0; this.vibWeight = 0; this.vibAction.stop()
    this.phaseTarget = 0; this.phaseMix = 0
    this.overrideName = null
    this._playBase('Idle', { fade: 0, timeScale: 1, restart: true })
    this.syncTransform()
    this.root.updateMatrixWorld(true)
  }
}
