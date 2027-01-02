// Boneco de pancadas "Sentinela": rig low-poly, mola de reação ao golpe,
// ragdoll temporário, queda e reinicialização suave na posição inicial.
import * as THREE from 'three'
import { buildHumanoid } from './humanoid.js'

const DUMMY_PALETTE = {
  primary: 0xff7a1c, secondary: 0xe4e0d6, dark: 0x242a3a, accent: 0x37dcff, skin: 0xd8d4cc,
}

const _q = new THREE.Quaternion()
const _v = new THREE.Vector3()
const _e = new THREE.Euler()

export class Dummy {
  constructor(scene, spawn, index, callbacks = {}) {
    this.scene = scene
    this.spawn = spawn.clone()
    this.index = index
    this.callbacks = callbacks
    this.maxHp = 680
    this.hp = this.maxHp
    this.pending = 0
    this.state = 'active' // active | ragdoll | recovering
    this.dead = false
    this.downTimer = 0
    this.R = 0.62

    this.root = new THREE.Group()
    this.root.position.copy(spawn)
    this.baseYaw = Math.atan2(-spawn.x, -6.8 - spawn.z)
    this.baseQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, this.baseYaw, 0))
    this.root.quaternion.copy(this.baseQuat)
    scene.add(this.root)

    this.tilt = new THREE.Group()
    this.root.add(this.tilt)

    this.rig = buildHumanoid({ palette: DUMMY_PALETTE, roughness: 0.45, metalness: 0.35, emissive: 0x000000 })
    const { rig, bones, material } = this.rig
    rig.scale.setScalar(1.03)
    this.tilt.add(rig)
    this.material = material
    this.bones = bones
    this.phase = index * 2.31

    // Acessórios: alvo no peito, viseira, antena e luvas de boxe.
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x37dcff, toneMapped: false })
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x121826, toneMapped: false })
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.12, 20), ringMat)
    ring.position.set(0, 0.23, 0.168); bones.Chest.add(ring)
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.05, 16), ringMat)
    ring2.position.set(0, 0.23, 0.17); bones.Chest.add(ring2)
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), darkMat)
    disc.position.set(0, 0.23, 0.167); bones.Chest.add(disc)
    // Viseira
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.045, 0.035), new THREE.MeshBasicMaterial({ color: 0x6ff0ff, toneMapped: false }))
    visor.position.set(0, 0.125, 0.098); bones.Head.add(visor)
    // Antena
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 5), darkMat)
    mast.position.set(0.065, 0.265, -0.02); bones.Head.add(mast)
    this.beacon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.036, 0), new THREE.MeshBasicMaterial({ color: 0xffb23f, toneMapped: false }))
    this.beacon.position.set(0.065, 0.375, -0.02); bones.Head.add(this.beacon)
    // Luvas
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x232a3a, roughness: 0.5, metalness: 0.3 })
    const gloveAccent = new THREE.MeshStandardMaterial({ color: 0x37dcff, roughness: 0.35, metalness: 0.3, emissive: 0x0d5d78, emissiveIntensity: 0.7 })
    for (const s of ['L', 'R']) {
      const glove = new THREE.Mesh(new THREE.IcosahedronGeometry(0.092, 1), gloveMat)
      glove.position.set(0, -0.06, 0.02); glove.scale.set(1, 1.15, 1.05); glove.castShadow = true; bones[`Hand${s}`].add(glove)
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 5, 10), gloveAccent)
      band.rotation.x = Math.PI / 2; band.position.set(0, -0.025, 0); bones[`Hand${s}`].add(band)
    }

    // Estado físico / mola
    this.tiltX = 0; this.tiltZ = 0; this.velX = 0; this.velZ = 0
    this.ragVel = new THREE.Vector3()
    this.ragAng = new THREE.Vector3()
    this.ragTime = 0
    this.recoverT = 0
    this.flash = 0
    this.hitPulse = 0
    this.idleT = 0
    this.recoverFromPos = new THREE.Vector3()
    this.recoverFromQuat = new THREE.Quaternion()
    this.lookYaw = 0
    this.downCounted = false
  }

  get alive() { return !this.dead }
  get targetable() { return this.state === 'active' && !this.dead }

  /** Aplica dano. Se defer=true (tempo parado), apenas acumula. */
  takeDamage(amount, hitDir, opts = {}) {
    if (this.dead && opts.defer) { this.pending += amount; return { deferred: true } }
    if (this.state === 'recovering') return { ignored: true }
    if (opts.defer) {
      this.pending += amount
      return { deferred: true }
    }
    if (this.dead) return { ignored: true }
    this.hp = Math.max(0, this.hp - amount)
    this.flash = Math.min(1, this.flash + 0.55)
    const dir = hitDir ? _v.copy(hitDir).normalize() : _v.set(0, 0, 0)
    // Direção no espaço local do alvo (frente = +Z local)
    _q.copy(this.baseQuat).invert()
    const local = dir.clone().applyQuaternion(_q)
    const strength = Math.min(2.6, 0.35 + amount / 38)
    this.velX += (local.z * 4.2 + (Math.random() - 0.5) * 0.6) * strength * (opts.reaction ?? 1)
    this.velZ += (-local.x * 4.2 + (Math.random() - 0.5) * 0.6) * strength * (opts.reaction ?? 1)
    this.hitPulse = 1
    if (opts.ragdoll) {
      const k = opts.knock ?? 1
      this.startRagdoll(
        new THREE.Vector3(dir.x * 6.5 * k + (Math.random() - 0.5), 6.2 + Math.random() * 2.2 * k, dir.z * 6.5 * k + (Math.random() - 0.5)),
        new THREE.Vector3((Math.random() - 0.5) * 9 * k, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 9 * k),
      )
    }
    if (this.hp <= 0 && !this.dead) this.knockOut(dir, opts)
    return { hp: this.hp, dead: this.dead }
  }

  knockOut(dir, opts = {}) {
    this.dead = true
    this.downCounted = true
    const k = Math.max(1, opts.knock ?? 1.4)
    if (this.state !== 'ragdoll') {
      this.startRagdoll(
        new THREE.Vector3(dir.x * 8 * k + (Math.random() - 0.5) * 2, 7.4 + Math.random() * 2, dir.z * 8 * k + (Math.random() - 0.5) * 2),
        new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 10),
      )
    } else {
      this.ragVel.x += dir.x * 3; this.ragVel.z += dir.z * 3; this.ragVel.y += 2.5
    }
    this.pending = 0
    this.callbacks.onDown?.(this)
  }

  startRagdoll(vel, ang) {
    this.state = 'ragdoll'
    this.ragTime = 0
    this.ragVel.copy(vel)
    this.ragAng.copy(ang)
    this.tiltX = this.tiltZ = this.velX = this.velZ = 0
  }

  /** Aplica o dano retido durante o tempo parado em uma única explosão. */
  releasePending(opts = {}) {
    const amount = this.pending
    this.pending = 0
    if (amount <= 0) return 0
    if (this.state === 'recovering') return 0
    const dir = opts.dir ? opts.dir.clone() : new THREE.Vector3(0, 0, 1)
    // Se já está caído, o dano extra apenas reforça o arremesso.
    if (this.dead) {
      this.ragVel.x += dir.x * 3.5; this.ragVel.z += dir.z * 3.5; this.ragVel.y += 3.2
      this.ragAng.x += 4; this.ragAng.z += 3
      return amount
    }
    this.takeDamage(amount, dir, { ragdoll: true, knock: 1.1 + Math.min(1.2, amount / 500), reaction: 2.2 })
    return amount
  }

  /** Atualiza animação e física. dt já vem zerado quando o tempo está parado. */
  update(dt, playerPos) {
    if (dt <= 0) return
    this.idleT += dt
    // Flash de impacto
    this.flash = Math.max(0, this.flash - dt * 4.5)
    this.hitPulse = Math.max(0, this.hitPulse - dt * 5)
    this.material.emissive.setRGB(this.flash * 0.9, this.flash * 0.55 + this.hitPulse * 0.12, this.flash * 0.2 + this.hitPulse * 0.25)
    this.material.emissiveIntensity = 0.35 + this.flash * 1.6

    if (this.state === 'active') {
      this.updateSpring(dt)
      this.animateIdle(dt, playerPos)
      this.beacon.material.color.setHex(Math.sin(this.idleT * 5 + this.phase) > 0.3 ? 0xffb23f : 0x7a4510)
    } else if (this.state === 'ragdoll') {
      this.updateRagdoll(dt)
    } else if (this.state === 'recovering') {
      this.updateRecover(dt)
    }
  }

  updateSpring(dt) {
    const k = 105, c = 10.5
    // Integração semi-implícita com subpassos para estabilidade.
    const steps = Math.max(1, Math.ceil(dt / 0.008))
    const h = dt / steps
    for (let i = 0; i < steps; i++) {
      this.velX += (-k * this.tiltX - c * this.velX) * h
      this.velZ += (-k * this.tiltZ - c * this.velZ) * h
      this.tiltX += this.velX * h
      this.tiltZ += this.velZ * h
    }
    this.tiltX = THREE.MathUtils.clamp(this.tiltX, -0.75, 0.75)
    this.tiltZ = THREE.MathUtils.clamp(this.tiltZ, -0.6, 0.6)
    this.tilt.rotation.set(this.tiltX, 0, this.tiltZ)
    // Compressão elástica ao apanhar
    const squash = Math.min(0.12, Math.abs(this.tiltX) * 0.08 + this.hitPulse * 0.03)
    this.tilt.position.y = -squash
    this.tilt.scale.set(1 + squash * 0.5, 1 - squash * 0.8, 1 + squash * 0.5)
  }

  animateIdle(dt, playerPos) {
    const t = this.idleT + this.phase
    const b = this.bones
    // Olhar acompanha o jogador
    if (playerPos) {
      const dx = playerPos.x - this.root.position.x, dz = playerPos.z - this.root.position.z
      const ang = Math.atan2(dx, dz) - this.baseYaw
      const wrapped = Math.atan2(Math.sin(ang), Math.cos(ang))
      this.lookYaw += (THREE.MathUtils.clamp(wrapped, -0.75, 0.75) - this.lookYaw) * Math.min(1, dt * 5)
    }
    const sway = Math.sin(t * 1.9), sway2 = Math.sin(t * 3.8)
    b.Hips.position.y = 0.96 + sway2 * 0.012
    b.Hips.rotation.set(0.045, sway * 0.06, sway * 0.025)
    b.Spine.rotation.set(0.06 + sway2 * 0.02, -sway * 0.04, 0)
    b.Chest.rotation.set(0.01, -sway * 0.05, sway * 0.03)
    b.Neck.rotation.set(-0.04, this.lookYaw * 0.35, 0)
    b.Head.rotation.set(-0.02 + sway2 * 0.015, this.lookYaw * 0.65, 0)
    // Guarda de boxe
    b.UpperArmL.rotation.set(-0.62 + sway * 0.07, 0, 0.32)
    b.LowerArmL.rotation.set(-1.35 + sway2 * 0.08, 0, 0)
    b.HandL.rotation.set(-0.1, 0, 0)
    b.UpperArmR.rotation.set(-0.72 - sway * 0.07, 0, -0.32)
    b.LowerArmR.rotation.set(-1.42 - sway2 * 0.08, 0, 0)
    b.HandR.rotation.set(-0.1, 0, 0)
    b.UpperLegL.rotation.set(-0.2 + sway * 0.025, 0, 0.1)
    b.LowerLegL.rotation.set(0.4, 0, 0)
    b.FootL.rotation.set(-0.2, 0, 0)
    b.UpperLegR.rotation.set(-0.2 - sway * 0.025, 0, -0.1)
    b.LowerLegR.rotation.set(0.4, 0, 0)
    b.FootR.rotation.set(-0.2, 0, 0)
    this.root.position.y = 0
    this.tilt.visible = true
    this.rig.rig.rotation.set(0, 0, 0)
  }

  updateRagdoll(dt) {
    this.ragTime += dt
    this.tilt.visible = false
    const G = 23
    this.ragVel.y -= G * dt
    this.root.position.addScaledVector(this.ragVel, dt)
    // Limita ao quadro da arena
    const lim = 25.5
    if (Math.abs(this.root.position.x) > lim) { this.root.position.x = Math.sign(this.root.position.x) * lim; this.ragVel.x *= -0.45 }
    if (Math.abs(this.root.position.z) > lim) { this.root.position.z = Math.sign(this.root.position.z) * lim; this.ragVel.z *= -0.45 }
    if (this.root.position.y < 0.38) {
      this.root.position.y = 0.38
      if (this.ragVel.y < -1.2) {
        this.ragVel.y *= -0.36
        this.ragVel.x *= 0.72; this.ragVel.z *= 0.72
        this.ragAng.multiplyScalar(0.72)
        this.callbacks.onBounce?.(this)
      } else {
        this.ragVel.y = 0
        this.ragVel.x *= Math.max(0, 1 - 5 * dt); this.ragVel.z *= Math.max(0, 1 - 5 * dt)
        this.ragAng.multiplyScalar(Math.max(0, 1 - 4 * dt))
      }
    }
    // Integra rotação livre
    const w = this.ragAng, ang = w.length()
    if (ang > 0.001) {
      _q.setFromAxisAngle(_v.copy(w).normalize(), ang * dt)
      this.root.quaternion.premultiply(_q).normalize()
    }
    // Pose "boneco mole"
    const t = this.ragTime * 11
    const b = this.bones
    b.Hips.position.y = 0.98
    b.Hips.rotation.set(0, 0, 0)
    b.Spine.rotation.set(Math.sin(t) * 0.2, 0, Math.cos(t * 0.8) * 0.18)
    b.Chest.rotation.set(Math.sin(t * 1.2) * 0.15, 0, 0)
    b.Neck.rotation.set(Math.sin(t * 1.3) * 0.3, 0, 0)
    b.Head.rotation.set(Math.sin(t * 1.1) * 0.25, 0, 0)
    b.UpperArmL.rotation.set(-1.2 + Math.sin(t) * 0.7, 0, 1.15 + Math.sin(t * 0.8) * 0.3)
    b.LowerArmL.rotation.set(-0.5 + Math.sin(t * 1.4) * 0.4, 0, 0)
    b.UpperArmR.rotation.set(-1.3 + Math.cos(t) * 0.7, 0, -1.2 + Math.cos(t * 0.9) * 0.3)
    b.LowerArmR.rotation.set(-0.5 + Math.cos(t * 1.2) * 0.4, 0, 0)
    b.UpperLegL.rotation.set(0.45 + Math.sin(t * 1.1) * 0.55, 0, 0.25)
    b.LowerLegL.rotation.set(0.7 + Math.cos(t) * 0.4, 0, 0)
    b.UpperLegR.rotation.set(0.45 + Math.cos(t * 1.2) * 0.55, 0, -0.25)
    b.LowerLegR.rotation.set(0.7 + Math.sin(t * 0.9) * 0.4, 0, 0)
    // Fim do ragdoll
    const calm = this.ragVel.length() < 1.05 && this.root.position.y <= 0.39 && this.ragTime > 0.75
    if (calm || this.ragTime > 2.8) this.beginRecover()
  }

  beginRecover() {
    this.state = 'recovering'
    this.recoverT = 0
    this.recoverDur = this.dead ? 1.55 : 1.15
    this.recoverFromPos.copy(this.root.position)
    this.recoverFromQuat.copy(this.root.quaternion)
    this.recoverFromY = this.root.position.y
    // Garante que o reset caia no piso
    this.root.position.y = Math.max(0.38, this.root.position.y)
  }

  updateRecover(dt) {
    this.recoverT += dt
    const k = Math.min(1, this.recoverT / this.recoverDur)
    const e = k * k * (3 - 2 * k)
    this.root.position.lerpVectors(this.recoverFromPos, this.spawn, e)
    this.root.position.y += Math.sin(e * Math.PI) * 0.35 * (1 - e)
    this.root.quaternion.slerpQuaternions(this.recoverFromQuat, this.baseQuat, e)
    // Pose de levantar: encolhe e volta à guarda
    this.tilt.visible = true
    this.tiltX = this.velX = this.tiltZ = this.velZ = 0
    this.tilt.rotation.set((1 - e) * 0.35, 0, 0)
    this.tilt.position.y = -(1 - e) * 0.25
    this.tilt.scale.setScalar(1)
    const b = this.bones
    b.Hips.position.y = 0.98 - (1 - e) * 0.2
    b.UpperArmL.rotation.set(-0.62, 0, 0.32); b.LowerArmL.rotation.set(-1.35, 0, 0)
    b.UpperArmR.rotation.set(-0.72, 0, -0.32); b.LowerArmR.rotation.set(-1.42, 0, 0)
    const t = this.recoverT * 15
    this.material.emissive.setRGB(0.05 + (1 - e) * 0.1, 0.35 + (1 - e) * 0.4, 0.55 + (1 - e) * 0.35)
    this.material.emissiveIntensity = 0.4 + (1 - e) * 1.2 + Math.sin(t) * 0.06
    if (k >= 1) {
      this.state = 'active'
      this.dead = false
      this.downCounted = false
      this.hp = this.maxHp
      this.pending = 0
      this.root.position.copy(this.spawn)
      this.root.position.y = 0
      this.root.quaternion.copy(this.baseQuat)
      this.tilt.rotation.set(0, 0, 0)
      this.tilt.position.y = 0
      this.tilt.scale.setScalar(1)
      this.material.emissive.setRGB(0, 0, 0)
      this.material.emissiveIntensity = 0.25
      this.callbacks.onRespawn?.(this)
    }
  }

  getAnchor(out) {
    return out.set(this.root.position.x, this.root.position.y + 2.32, this.root.position.z)
  }

  /** Reinício imediato (novo treino). */
  resetInstant() {
    this.state = 'active'; this.dead = false; this.downCounted = false
    this.hp = this.maxHp; this.pending = 0
    this.tiltX = this.tiltZ = this.velX = this.velZ = 0
    this.ragVel.set(0, 0, 0); this.ragAng.set(0, 0, 0)
    this.root.position.copy(this.spawn); this.root.position.y = 0
    this.root.quaternion.copy(this.baseQuat)
    this.tilt.visible = true; this.tilt.rotation.set(0, 0, 0); this.tilt.position.y = 0; this.tilt.scale.setScalar(1)
    this.flash = 0; this.hitPulse = 0
    this.material.emissive.setRGB(0, 0, 0); this.material.emissiveIntensity = 0.25
    this.rig.rig.rotation.set(0, 0, 0)
  }
}
