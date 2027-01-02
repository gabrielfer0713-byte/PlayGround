// Sistemas de partículas e efeitos visuais reutilizáveis.
import * as THREE from 'three'
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js'

const _v = new THREE.Vector3()
const _v2 = new THREE.Vector3()
const _q = new THREE.Quaternion()
const UP = new THREE.Vector3(0, 1, 0)

/** Sistema de faíscas em Points com pool fixo. */
export class SparkSystem {
  constructor(scene, capacity = 700, size = 0.12) {
    this.capacity = capacity
    this.positions = new Float32Array(capacity * 3).fill(-999)
    this.colors = new Float32Array(capacity * 3)
    this.velocities = new Float32Array(capacity * 3)
    this.life = new Float32Array(capacity)
    this.maxLife = new Float32Array(capacity)
    this.gravity = new Float32Array(capacity)
    this.drag = new Float32Array(capacity)
    this.base = new Float32Array(capacity * 3)
    this.cursor = 0
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3))
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({
      size, vertexColors: true, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: true,
    }))
    this.points.frustumCulled = false
    scene.add(this.points)
    this._color = new THREE.Color()
  }

  emit({ pos, count = 6, color = 0xffdf4a, speed = 4, spread = 0.25, dir = null, bias = 0.5, life = 0.45, gravity = -5, drag = 1.2, jitter = 0.08 }) {
    this._color.set(color)
    for (let n = 0; n < count; n++) {
      const i = this.cursor
      this.cursor = (this.cursor + 1) % this.capacity
      const i3 = i * 3
      this.positions[i3] = pos.x + (Math.random() - 0.5) * jitter * 2
      this.positions[i3 + 1] = pos.y + (Math.random() - 0.5) * jitter * 2
      this.positions[i3 + 2] = pos.z + (Math.random() - 0.5) * jitter * 2
      _v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(spread)
      if (dir) _v.addScaledVector(dir, bias)
      _v.normalize().multiplyScalar(speed * (0.35 + Math.random() * 0.85))
      this.velocities[i3] = _v.x
      this.velocities[i3 + 1] = _v.y
      this.velocities[i3 + 2] = _v.z
      this.maxLife[i] = this.life[i] = life * (0.6 + Math.random() * 0.7)
      this.gravity[i] = gravity
      this.drag[i] = drag
      this.base[i3] = this._color.r
      this.base[i3 + 1] = this._color.g
      this.base[i3 + 2] = this._color.b
    }
  }

  update(dt) {
    if (dt <= 0) return
    const p = this.positions, v = this.velocities, c = this.colors, b = this.base
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] <= 0) continue
      const i3 = i * 3
      this.life[i] -= dt
      if (this.life[i] <= 0) {
        p[i3 + 1] = -999
        c[i3] = c[i3 + 1] = c[i3 + 2] = 0
        continue
      }
      const d = Math.max(0, 1 - this.drag[i] * dt)
      v[i3] *= d; v[i3 + 1] = v[i3 + 1] * d + this.gravity[i] * dt; v[i3 + 2] *= d
      p[i3] += v[i3] * dt; p[i3 + 1] += v[i3 + 1] * dt; p[i3 + 2] += v[i3 + 2] * dt
      if (p[i3 + 1] < 0.03 && v[i3 + 1] < 0) { p[i3 + 1] = 0.03; v[i3 + 1] *= -0.35 }
      const k = Math.min(1, this.life[i] / (this.maxLife[i] * 0.6))
      c[i3] = b[i3] * k; c[i3 + 1] = b[i3 + 1] * k; c[i3 + 2] = b[i3 + 2] * k
    }
    this.points.geometry.attributes.position.needsUpdate = true
    this.points.geometry.attributes.color.needsUpdate = true
  }

  clear() {
    this.life.fill(0)
    this.positions.fill(-999)
    this.colors.fill(0)
    this.points.geometry.attributes.position.needsUpdate = true
    this.points.geometry.attributes.color.needsUpdate = true
  }
}

/** Gera pontos jagged entre A e B. */
export function jaggedPoints(start, end, segments = 8, amp = 0.25, out = []) {
  out.length = 0
  _v.subVectors(end, start)
  const len = _v.length()
  const dir = _v.clone().normalize()
  const side = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize()
  const side2 = new THREE.Vector3().crossVectors(dir, side).normalize()
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const p = new THREE.Vector3().lerpVectors(start, end, t)
    if (i > 0 && i < segments) {
      const k = amp * Math.min(1, len / 3)
      p.addScaledVector(side, (Math.random() - 0.5) * 2 * k).addScaledVector(side2, (Math.random() - 0.5) * 2 * k)
    }
    out.push(p)
  }
  return out
}

/** Fita de relâmpago (malha aditiva) a partir de uma lista de pontos. */
export function boltRibbon(points, color = 0xffe45a, width = 0.07, opacity = 0.95, lookFrom = null) {
  const n = points.length
  const verts = new Float32Array((n - 1) * 18)
  const dir = new THREE.Vector3(), side = new THREE.Vector3(), view = new THREE.Vector3()
  let o = 0
  for (let i = 0; i < n - 1; i++) {
    const a = points[i], b = points[i + 1]
    dir.subVectors(b, a).normalize()
    if (lookFrom) view.subVectors(lookFrom, a)
    else view.set(0, 0, 1)
    side.crossVectors(dir, view)
    if (side.lengthSq() < 1e-5) side.crossVectors(dir, UP)
    side.normalize().multiplyScalar(width)
    const w0 = width * (i === 0 || i === n - 2 ? 0.45 : 1)
    const w1 = w0
    // Trapézio levemente mais fino nas pontas
    const A = [a.x + side.x * w0, a.y + side.y * w0, a.z + side.z * w0]
    const B = [a.x - side.x * w0, a.y - side.y * w0, a.z - side.z * w0]
    const C = [b.x + side.x * w1, b.y + side.y * w1, b.z + side.z * w1]
    const D = [b.x - side.x * w1, b.y - side.y * w1, b.z - side.z * w1]
    verts.set(A, o); o += 3; verts.set(B, o); o += 3; verts.set(C, o); o += 3
    verts.set(B, o); o += 3; verts.set(D, o); o += 3; verts.set(C, o); o += 3
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3))
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  return mesh
}

/** Relâmpago completo: núcleo branco + halo colorido + ramificações. */
export function makeLightning(start, end, { color = 0xffe45a, width = 0.075, segments = 9, amp = 0.28, lookFrom = null, branches = 2 } = {}) {
  const group = new THREE.Group()
  const pts = jaggedPoints(start, end, segments, amp)
  group.add(boltRibbon(pts, color, width, 0.85, lookFrom))
  group.add(boltRibbon(pts, 0xffffff, width * 0.35, 0.9, lookFrom))
  for (let b = 0; b < branches; b++) {
    const i = 2 + Math.floor(Math.random() * Math.max(1, segments - 4))
    const from = pts[Math.min(i, pts.length - 2)].clone()
    _v.subVectors(end, start).normalize()
    const to = from.clone().addScaledVector(_v, 0.35 + Math.random() * 0.55)
    to.x += (Math.random() - 0.5) * 0.75; to.y += (Math.random() - 0.5) * 0.75; to.z += (Math.random() - 0.5) * 0.75
    const bpts = jaggedPoints(from, to, 4, 0.18)
    group.add(boltRibbon(bpts, color, width * 0.55, 0.65, lookFrom))
  }
  group.userData.materials = []
  group.traverse((o) => { if (o.material) group.userData.materials.push(o.material) })
  return group
}

/** Anéis de choque expansivos e brilho de impacto. */
export class RingFx {
  constructor(scene, camera) {
    this.scene = scene
    this.camera = camera
    this.items = []
  }

  spawn(pos, color = 0xffd84a, { radius = 6, duration = 0.55, start = 0.3, thickness = 0.16, y = 0.07, delay = 0, vertical = false, opacity = 0.95 } = {}) {
    const geo = new THREE.RingGeometry(1 - thickness, 1, 64)
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.copy(pos)
    mesh.position.y = y
    if (vertical) mesh.lookAt(this.camera.position)
    else mesh.rotation.x = -Math.PI / 2
    mesh.scale.setScalar(start)
    mesh.visible = delay <= 0
    this.scene.add(mesh)
    this.items.push({ mesh, radius, duration, start, t: -delay, opacity, vertical })
  }

  update(dt) {
    if (dt <= 0) return
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]
      it.t += dt
      if (it.t < 0) continue
      it.mesh.visible = true
      const k = Math.min(1, it.t / it.duration)
      const ease = 1 - Math.pow(1 - k, 3)
      it.mesh.scale.setScalar(it.start + (it.radius - it.start) * ease)
      it.mesh.material.opacity = it.opacity * (1 - k) * (1 - k * 0.3)
      if (k >= 1) {
        this.scene.remove(it.mesh)
        it.mesh.geometry.dispose(); it.mesh.material.dispose()
        this.items.splice(i, 1)
      }
    }
  }

  clear() {
    this.items.forEach((it) => { this.scene.remove(it.mesh); it.mesh.geometry.dispose(); it.mesh.material.dispose() })
    this.items.length = 0
  }
}

/**
 * Pool de "afterimages" completos do rig esquelético (SkeletonUtils.clone).
 * Copia a pose atual dos ossos e desaparece em fade rápido.
 */
export class GhostPool {
  constructor(sourceRig, scene, count = 12) {
    this.source = sourceRig
    this.scene = scene
    this.items = []
    this.sourceBones = []
    sourceRig.traverse((o) => { if (o.isBone) this.sourceBones.push(o) })
    for (let i = 0; i < count; i++) {
      const group = skeletonClone(sourceRig)
      const mats = []
      group.traverse((o) => {
        if (o.isMesh) {
          const m = new THREE.MeshBasicMaterial({
            color: 0xffe14a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
            depthWrite: false, toneMapped: false,
          })
          o.material = m
          o.castShadow = false
          o.receiveShadow = false
          o.frustumCulled = false
          mats.push(m)
        }
      })
      const boneMap = new Map()
      group.traverse((o) => { if (o.isBone) boneMap.set(o.name, o) })
      const bones = this.sourceBones.map((b) => boneMap.get(b.name)).filter(Boolean)
      group.visible = false
      this.scene.add(group)
      this.items.push({ group, mats, bones, life: 0, maxLife: 1, fade: 1, opacity: 0.5, cursor: i })
    }
    this.next = 0
  }

  spawn({ color = 0xffe14a, opacity = 0.45, fade = 2.8, life = 0.35, offset = null, scale = 1 } = {}) {
    let g = null
    let oldest = Infinity
    for (const it of this.items) {
      if (it.life <= 0) { g = it; break }
      if (it.life < oldest) { oldest = it.life; g = it }
    }
    g.life = g.maxLife = life
    g.opacity = opacity
    g.fade = opacity / life
    g.group.visible = true
    g.group.position.copy(this.source.position)
    g.group.quaternion.copy(this.source.quaternion)
    g.group.scale.copy(this.source.scale).multiplyScalar(scale)
    if (offset) {
      _v.copy(offset).applyQuaternion(this.source.quaternion)
      g.group.position.add(_v)
    }
    for (let i = 0; i < this.sourceBones.length; i++) {
      const s = this.sourceBones[i], t = g.bones[i]
      if (!t) continue
      t.quaternion.copy(s.quaternion)
      if (s.name === 'Root' || s.name === 'Hips') t.position.copy(s.position)
    }
    g.mats.forEach((m) => { m.color.set(color); m.opacity = opacity })
  }

  update(dt) {
    if (dt <= 0) return
    for (const g of this.items) {
      if (g.life <= 0) continue
      g.life -= dt
      if (g.life <= 0) { g.group.visible = false; continue }
      const o = g.life * g.fade
      for (const m of g.mats) m.opacity = o
    }
  }

  setAllVisible(v) {
    for (const g of this.items) if (!v) g.group.visible = false
  }
}
