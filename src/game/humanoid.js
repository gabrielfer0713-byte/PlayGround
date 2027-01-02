// Rig humanóide low-poly + biblioteca de clipes procedurais.
// Esqueleto padrão: Root > Hips > Spine > Chest > Neck > Head, braços e pernas com 3 juntas.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const BONE_DEFS = [
  ['Root', null, [0, 0, 0]],
  ['Hips', 'Root', [0, 0.98, 0]],
  ['Spine', 'Hips', [0, 0.12, 0]],
  ['Chest', 'Spine', [0, 0.16, 0]],
  ['Neck', 'Chest', [0, 0.25, 0]],
  ['Head', 'Neck', [0, 0.10, 0]],
  ['ShoulderL', 'Chest', [0.20, 0.18, 0]],
  ['UpperArmL', 'ShoulderL', [0.07, 0, 0]],
  ['LowerArmL', 'UpperArmL', [0, -0.29, 0]],
  ['HandL', 'LowerArmL', [0, -0.27, 0]],
  ['ShoulderR', 'Chest', [-0.20, 0.18, 0]],
  ['UpperArmR', 'ShoulderR', [-0.07, 0, 0]],
  ['LowerArmR', 'UpperArmR', [0, -0.29, 0]],
  ['HandR', 'LowerArmR', [0, -0.27, 0]],
  ['UpperLegL', 'Hips', [0.105, -0.045, 0]],
  ['LowerLegL', 'UpperLegL', [0, -0.43, 0]],
  ['FootL', 'LowerLegL', [0, -0.44, 0]],
  ['UpperLegR', 'Hips', [-0.105, -0.045, 0]],
  ['LowerLegR', 'UpperLegR', [0, -0.43, 0]],
  ['FootR', 'LowerLegR', [0, -0.44, 0]],
]

const DEG = Math.PI / 180
const _q = new THREE.Quaternion()
const _e = new THREE.Euler()

/** Converte graus Euler em quaternion. */
export function degQ(x = 0, y = 0, z = 0, order = 'XYZ') {
  _e.set(x * DEG, y * DEG, z * DEG, order)
  return new THREE.Quaternion().setFromEuler(_e)
}

function part(geo, hex, boneIndex, boneRestMatrix, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], color2 = null } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  // Normaliza atributos para permitir merge.
  for (const name of Object.keys(g.attributes)) {
    if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name)
  }
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  }
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG)),
    new THREE.Vector3(...scale),
  )
  g.applyMatrix4(m)
  const count = g.attributes.position.count
  const colors = new Float32Array(count * 3)
  const c1 = new THREE.Color(hex)
  const c2 = color2 ? new THREE.Color(color2) : null
  for (let i = 0; i < count; i++) {
    const c = c2 && g.attributes.position.getY(i) > pos[1] ? c2 : c1
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  // Leva a peça da pose local do osso para o espaço de repouso do rig,
  // que é o espaço esperado pelas matrizes inversas do Skeleton.
  if (boneRestMatrix) g.applyMatrix4(boneRestMatrix)
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return { g, boneIndex, count }
}

/**
 * Constrói um humanoide low-poly rígido-esqueletado.
 * Peças são fundidas em um único SkinnedMesh com pesos 1.0 por osso.
 */
export function buildHumanoid({ palette, roughness = 0.55, metalness = 0.25, emissive = 0x000000 }) {
  const rig = new THREE.Group()
  rig.name = 'HumanoidRig'
  const bones = {}
  const boneList = []
  const indexByName = {}
  BONE_DEFS.forEach(([name, parent, pos], i) => {
    const b = new THREE.Bone()
    b.name = name
    b.position.set(...pos)
    bones[name] = b
    boneList.push(b)
    indexByName[name] = i
    if (parent) bones[parent].add(b)
    else rig.add(b)
  })
  rig.updateMatrixWorld(true)

  const bi = indexByName
  const P = palette
  const parts = []
  const add = (geo, hex, bone, opts) => parts.push(part(geo, hex, bi[bone], boneList[bi[bone]].matrixWorld, opts))
  const Ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d)
  const Cyl = (rt, rb, h, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg, 1)
  const Box = (x, y, z) => new THREE.BoxGeometry(x, y, z)

  // ---- Quadril e tronco ----
  add(Cyl(0.165, 0.14, 0.2), P.primary, 'Hips', { pos: [0, -0.035, 0], scale: [1, 1, 0.72] })
  add(Cyl(0.172, 0.158, 0.22), P.secondary, 'Spine', { pos: [0, 0.045, 0], scale: [1, 1, 0.68] })
  add(Cyl(0.275, 0.19, 0.37), P.primary, 'Chest', { pos: [0, 0.17, 0], scale: [1, 1, 0.64], color2: P.accent })
  add(Box(0.24, 0.09, 0.035), P.secondary, 'Chest', { pos: [0, 0.29, 0.145] })
  add(Box(0.3, 0.05, 0.06), P.dark, 'Spine', { pos: [0, 0.135, 0.105] })
  add(Box(0.34, 0.055, 0.24), P.dark, 'Hips', { pos: [0, 0.075, 0] })
  add(Box(0.09, 0.085, 0.04), P.accent, 'Hips', { pos: [0, 0.075, 0.115] })
  add(Cyl(0.065, 0.075, 0.1, 6), P.skin, 'Neck', { pos: [0, 0.04, 0] })

  // ---- Cabeça (máscara/capacete) ----
  add(Ico(0.118, 1), P.primary, 'Head', { pos: [0, 0.11, 0], scale: [0.92, 1.14, 1.0] })
  add(Box(0.155, 0.085, 0.075), P.skin, 'Head', { pos: [0, 0.055, 0.072] })
  add(Box(0.17, 0.042, 0.09), P.primary, 'Head', { pos: [0, 0.135, 0.045] })
  for (const s of [-1, 1]) {
    // Orelhas laterais em cunha
    add(new THREE.ConeGeometry(0.032, 0.11, 4), P.accent, 'Head', { pos: [s * 0.128, 0.125, -0.025], rot: [0, 0, s * -78], scale: [1, 1, 0.55] })
  }

  // ---- Braços ----
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1
    add(Ico(0.092, 1), P.secondary, `UpperArm${side}`, { pos: [0, -0.01, 0], scale: [1.05, 0.9, 0.95] })
    add(Cyl(0.074, 0.058, 0.28), P.primary, `UpperArm${side}`, { pos: [0, -0.135, 0] })
    add(Ico(0.064, 0), P.dark, `LowerArm${side}`, { pos: [0, -0.005, 0] })
    add(Cyl(0.062, 0.047, 0.255), P.secondary, `LowerArm${side}`, { pos: [0, -0.13, 0] })
    add(Cyl(0.055, 0.052, 0.075), P.dark, `LowerArm${side}`, { pos: [0, -0.225, 0] })
    add(Ico(0.06, 0), P.accent, `Hand${side}`, { pos: [0, -0.035, 0], scale: [0.95, 1.12, 1.05] })
    add(Box(0.07, 0.035, 0.065), P.dark, `Hand${side}`, { pos: [0, -0.03, 0.02] })
  }

  // ---- Pernas ----
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? 1 : -1
    add(Cyl(0.088, 0.066, 0.415), P.primary, `UpperLeg${side}`, { pos: [0, -0.215, 0] })
    add(Ico(0.071, 0), P.dark, `LowerLeg${side}`, { pos: [0, 0, 0.012] })
    add(Box(0.095, 0.12, 0.055), P.secondary, `LowerLeg${side}`, { pos: [0, -0.105, 0.05], rot: [-8, 0, 0] })
    add(Cyl(0.068, 0.05, 0.405), P.secondary, `LowerLeg${side}`, { pos: [0, -0.215, 0] })
    add(Cyl(0.058, 0.061, 0.1), P.dark, `LowerLeg${side}`, { pos: [0, -0.36, 0] })
    // Bota low-poly
    add(Box(0.112, 0.095, 0.25), P.dark, `Foot${side}`, { pos: [0, -0.025, 0.055], scale: [1, 1, 1] })
    add(Box(0.118, 0.045, 0.14), P.accent, `Foot${side}`, { pos: [0, 0.02, 0.06] })
    add(Box(0.122, 0.035, 0.26), P.primary, `Foot${side}`, { pos: [0, -0.057, 0.055] })
    add(Ico(0.058, 0), P.secondary, `UpperLeg${side}`, { pos: [0, -0.005, 0], scale: [1, 1, 1] })
  }

  // ---- Funde geometrias e aplica skinning rígido ----
  const geometries = parts.map((p) => p.g)
  const merged = mergeGeometries(geometries, false)
  const total = merged.attributes.position.count
  const skinIndices = new Uint16Array(total * 4)
  const skinWeights = new Float32Array(total * 4)
  let offset = 0
  parts.forEach((p) => {
    for (let i = 0; i < p.count; i++) {
      skinIndices[(offset + i) * 4] = p.boneIndex
      skinWeights[(offset + i) * 4] = 1
    }
    offset += p.count
  })
  merged.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4))
  merged.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4))
  merged.computeVertexNormals()
  merged.computeBoundingSphere()

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness,
    metalness,
    emissive,
    emissiveIntensity: 0.25,
  })
  const mesh = new THREE.SkinnedMesh(merged, material)
  mesh.name = 'HumanoidBody'
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  rig.add(mesh)
  rig.updateMatrixWorld(true)
  const skeleton = new THREE.Skeleton(boneList)
  mesh.bind(skeleton)
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.6)
  return { rig, bones, boneList, skeleton, mesh, material }
}

// ---------------------------------------------------------------------------
// Biblioteca de animação
// ---------------------------------------------------------------------------
const TRACK_BONES = [
  'Hips', 'Spine', 'Chest', 'Neck', 'Head',
  'UpperArmL', 'LowerArmL', 'HandL', 'UpperArmR', 'LowerArmR', 'HandR',
  'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR',
]

/** Cria clipes a partir de funções de pose (fase 0..1) ou quadros-chave. */
export function makeClip(name, duration, poseFn, { keys = 12, loop = true } = {}) {
  const times = []
  const n = keys + 1
  for (let i = 0; i < n; i++) times.push((duration * i) / keys)
  const pose = poseFn
  const positions = {}
  const quats = {}
  for (let i = 0; i < n; i++) {
    const p = pose(i / keys, times[i])
    if (p.hipsY !== undefined) positions[i] = p.hipsY
    for (const b of TRACK_BONES) {
      const arr = p[b] || [0, 0, 0]
      if (!quats[b]) quats[b] = []
      const q = degQ(arr[0], arr[1], arr[2])
      quats[b].push(q.x, q.y, q.z, q.w)
    }
  }
  const tracks = []
  for (const b of TRACK_BONES) {
    const values = new Float32Array(n * 4)
    quats[b].forEach((v, i) => (values[i] = v))
    tracks.push(new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, values))
  }
  if (Object.keys(positions).length) {
    const pv = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      pv[i * 3] = 0
      pv[i * 3 + 1] = positions[i] ?? 0.98
      pv[i * 3 + 2] = 0
    }
    tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, pv))
  }
  const clip = new THREE.AnimationClip(name, duration, tracks)
  clip.userData.loop = loop
  return clip
}

const lerp = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)
const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function guard(extra = {}) {
  return {
    Hips: [3, 0, 0], hipsY: 0.94,
    Spine: [4, 0, 0], Chest: [3, 0, 0], Neck: [-4, 0, 0], Head: [-3, 0, 0],
    UpperArmL: [-24, 0, 11], LowerArmL: [-78, 0, 0], HandL: [-8, 0, 0],
    UpperArmR: [-30, 0, -11], LowerArmR: [-86, 0, 0], HandR: [-8, 0, 0],
    UpperLegL: [-12, 0, 4], LowerLegL: [24, 0, 0], FootL: [-12, 0, 0],
    UpperLegR: [-10, 0, -5], LowerLegR: [22, 0, 0], FootR: [-12, 0, 0],
    ...extra,
  }
}

/** Interpolação por quadros-chave: keys = [[time, pose], ...]. */
function keyframeClip(name, duration, keys) {
  const tracks = []
  const times = keys.map((k) => k[0])
  for (const b of TRACK_BONES) {
    const vals = []
    keys.forEach(([, p]) => {
      const q = degQ(...(p[b] || [0, 0, 0]))
      vals.push(q.x, q.y, q.z, q.w)
    })
    tracks.push(new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, new Float32Array(vals)))
  }
  const hasHips = keys.some(([, p]) => p.hipsY !== undefined)
  if (hasHips) {
    const pv = new Float32Array(keys.length * 3)
    keys.forEach(([, p], i) => { pv[i * 3 + 1] = p.hipsY ?? 0.98 })
    tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, pv))
  }
  const clip = new THREE.AnimationClip(name, duration, tracks)
  clip.userData.loop = false
  return clip
}

export function createHeroClips() {
  const clips = {}

  // Idle: postura atlética alerta, joelhos semiflexionados, respiração sutil.
  clips.Idle = makeClip('Idle', 2.8, (p) => {
    const a = p * TAU, s = Math.sin(a), c = Math.cos(a)
    return {
      Hips: [3 + c * 0.8, s * 0.8, 0], hipsY: 0.94 + Math.sin(a * 2) * 0.006,
      Spine: [4.5 + s * 0.8, -s * 0.8, 0], Chest: [3 + Math.sin(a * 2) * 1.2, s * 1.2, 0],
      Neck: [-4, 0, 0], Head: [-3.5 + c * 0.8, -2.2 * s, 0],
      UpperArmL: [-24 + s * 2.4, 0, 11 + c * 1.2], LowerArmL: [-78 + c * 3, 0, 0], HandL: [-8, 0, 0],
      UpperArmR: [-30 - s * 2.4, 0, -11 - c * 1.2], LowerArmR: [-86 + c * 3, 0, 0], HandR: [-8, 0, 0],
      UpperLegL: [-12 + c * 0.8, 0, 4], LowerLegL: [24 - c * 1.6, 0, 0], FootL: [-12 + c * 0.8, 0, 0],
      UpperLegR: [-10 - c * 0.8, 0, -5], LowerLegR: [22 + c * 1.6, 0, 0], FootR: [-12 - c * 0.8, 0, 0],
    }
  }, { keys: 28 })

  // Walk / Jog / Super-Run: gerados por senoides para loop perfeito.
  const locomotion = (name, duration, cfg) => {
    clips[name] = makeClip(name, duration, (p) => {
      const a = p * TAU
      const s = Math.sin(a), c = Math.cos(a), s2 = Math.sin(a * 2), c2 = Math.cos(a * 2)
      const thighL = -cfg.legAmp * c - cfg.legBias
      const thighR = cfg.legAmp * c - cfg.legBias
      const kneeL = cfg.kneeBase + cfg.kneeAmp * Math.max(0, -s) + cfg.kneeBias * 0.35
      const kneeR = cfg.kneeBase + cfg.kneeAmp * Math.max(0, s) + cfg.kneeBias * 0.35
      const armL = cfg.armAmp * c - cfg.armBias
      const armR = -cfg.armAmp * c - cfg.armBias
      return {
        Hips: [cfg.lean * 0.35, -cfg.twist * c, cfg.sway * s],
        hipsY: 0.98 - cfg.crouch + cfg.bounce * c2,
        Spine: [cfg.lean * 0.4, cfg.twist * 0.5 * c, 0],
        Chest: [cfg.lean * 0.25 + cfg.breath * s2, cfg.twist * 0.9 * c, 0],
        Neck: [-cfg.lean * 0.45, -cfg.twist * 0.5 * c, 0],
        Head: [-cfg.lean * 0.35, -cfg.twist * 0.4 * c, 0],
        UpperArmL: [armL, 0, cfg.armOut + 2 * c], LowerArmL: [-cfg.elbow - cfg.elbowAmp * (0.5 + 0.5 * c), 0, 0], HandL: [-6, 0, 0],
        UpperArmR: [armR, 0, -cfg.armOut - 2 * c], LowerArmR: [-cfg.elbow - cfg.elbowAmp * (0.5 - 0.5 * c), 0, 0], HandR: [-6, 0, 0],
        UpperLegL: [thighL, 0, 4], LowerLegL: [kneeL, 0, 0], FootL: [-thighL * 0.6 - kneeL * 0.35, 0, 0],
        UpperLegR: [thighR, 0, -4], LowerLegR: [kneeR, 0, 0], FootR: [-thighR * 0.6 - kneeR * 0.35, 0, 0],
      }
    }, { keys: 24 })
  }
  locomotion('Walk', 0.92, { legAmp: 27, legBias: 5, kneeBase: 8, kneeAmp: 40, kneeBias: 8, armAmp: 27, armBias: 5, elbow: 38, elbowAmp: 20, armOut: 8, lean: 7, crouch: 0.025, bounce: 0.013, twist: 7, sway: 1.5, breath: 1 })
  locomotion('Jog', 0.62, { legAmp: 43, legBias: 10, kneeBase: 18, kneeAmp: 68, kneeBias: 22, armAmp: 46, armBias: 14, elbow: 78, elbowAmp: 24, armOut: 9, lean: 14, crouch: 0.05, bounce: 0.03, twist: 11, sway: 2.2, breath: 2 })
  locomotion('SuperRun', 0.34, { legAmp: 67, legBias: 16, kneeBase: 26, kneeAmp: 105, kneeBias: 38, armAmp: 68, armBias: 34, elbow: 92, elbowAmp: 28, armOut: 8, lean: 22, crouch: 0.085, bounce: 0.04, twist: 16, sway: 2.6, breath: 1 })
  // Ajusta inclinação do tronco do Super-Run para o estilo aerodinâmico.
  {
    const c = clips.SuperRun
    c.tracks.forEach((tr) => {
      if (tr.name === 'Spine.quaternion') {
        for (let i = 0; i < tr.values.length; i += 4) {
          const q = new THREE.Quaternion().fromArray(tr.values, i).multiply(degQ(14, 0, 0))
          q.toArray(tr.values, i)
        }
      }
      if (tr.name === 'Neck.quaternion' || tr.name === 'Head.quaternion') {
        for (let i = 0; i < tr.values.length; i += 4) {
          const q = new THREE.Quaternion().fromArray(tr.values, i).multiply(degQ(-10, 0, 0))
          q.toArray(tr.values, i)
        }
      }
    })
  }

  // Fall: queda dinâmica, um joelho elevado, braços para equilíbrio.
  clips.Fall = makeClip('Fall', 0.8, (p) => {
    const a = p * TAU, s = Math.sin(a), c = Math.cos(a)
    return {
      Hips: [6, 0, s * 2], hipsY: 0.98,
      Spine: [8, s * 2, 0], Chest: [2, -s * 2, 0], Neck: [-8, 0, 0], Head: [-6 + c * 2, 0, 0],
      UpperArmL: [-18 + s * 4, 0, 58 + c * 6], LowerArmL: [-55 + c * 6, 0, 0], HandL: [-8, 0, 0],
      UpperArmR: [-42 - s * 4, 0, -48 - c * 6], LowerArmR: [-78 + c * 6, 0, 0], HandR: [-8, 0, 0],
      UpperLegL: [-55 + s * 5, 0, 6], LowerLegL: [78 + c * 5, 0, 0], FootL: [-18, 0, 0],
      UpperLegR: [18 - s * 5, 0, -6], LowerLegR: [42 - c * 5, 0, 0], FootR: [-22, 0, 0],
    }
  }, { keys: 16 })

  // Jump: agachamento explosivo -> decolagem -> joelho elevado.
  clips.Jump = keyframeClip('Jump', 0.42, [
    [0, guard()],
    [0.07, { ...guard(), Hips: [14, 0, 0], hipsY: 0.8, Spine: [18, 0, 0], Chest: [10, 0, 0], Neck: [-15, 0, 0], Head: [-10, 0, 0], UpperArmL: [35, 0, 18], LowerArmL: [-55, 0, 0], UpperArmR: [35, 0, -18], LowerArmR: [-55, 0, 0], UpperLegL: [-48, 0, 8], LowerLegL: [88, 0, 0], FootL: [-35, 0, 0], UpperLegR: [-48, 0, -8], LowerLegR: [88, 0, 0], FootR: [-35, 0, 0] }],
    [0.17, { ...guard(), Hips: [-4, 0, 0], hipsY: 1.02, Spine: [-6, 0, 0], Chest: [-4, 0, 0], Head: [4, 0, 0], UpperArmL: [-125, 0, 22], LowerArmL: [-15, 0, 0], UpperArmR: [55, 0, -22], LowerArmR: [-30, 0, 0], UpperLegL: [-28, 0, 5], LowerLegL: [22, 0, 0], FootL: [18, 0, 0], UpperLegR: [18, 0, -5], LowerLegR: [24, 0, 0], FootR: [20, 0, 0] }],
    [0.42, { ...guard(), Hips: [4, 0, 0], hipsY: 1.0, Spine: [4, 0, 0], Chest: [0, 0, 0], UpperArmL: [-35, 0, 55], LowerArmL: [-45, 0, 0], UpperArmR: [-40, 0, -48], LowerArmR: [-65, 0, 0], UpperLegL: [-52, 0, 6], LowerLegL: [82, 0, 0], FootL: [-20, 0, 0], UpperLegR: [15, 0, -6], LowerLegR: [45, 0, 0], FootR: [-20, 0, 0] }],
  ])

  // Land: amortecimento + impacto elétrico.
  clips.Land = keyframeClip('Land', 0.34, [
    [0, { ...guard(), Hips: [18, 0, 0], hipsY: 0.72, Spine: [22, 0, 0], Chest: [10, 0, 0], Neck: [-18, 0, 0], Head: [-12, 0, 0], UpperArmL: [-55, 0, 28], LowerArmL: [-35, 0, 0], UpperArmR: [-55, 0, -28], LowerArmR: [-35, 0, 0], UpperLegL: [-62, 0, 10], LowerLegL: [105, 0, 0], FootL: [-40, 0, 0], UpperLegR: [-62, 0, -10], LowerLegR: [105, 0, 0], FootR: [-40, 0, 0] }],
    [0.14, { ...guard(), Hips: [8, 0, 0], hipsY: 0.88, Spine: [10, 0, 0], UpperLegL: [-26, 0, 7], LowerLegL: [46, 0, 0], UpperLegR: [-26, 0, -7], LowerLegR: [46, 0, 0] }],
    [0.34, guard()],
  ])

  // Poder 1: rajada de socos (loop de 0.10s = um golpe a cada 0.05s).
  const punchStance = {
    hipsY: 0.9, Hips: [8, 0, 0], Spine: [8, 0, 0], Neck: [-8, 0, 0], Head: [-4, 0, 0],
    UpperLegL: [-30, 0, 6], LowerLegL: [38, 0, 0], FootL: [4, 0, 0],
    UpperLegR: [14, 0, -8], LowerLegR: [30, 0, 0], FootR: [-22, 0, 0],
  }
  const punchR = {
    ...punchStance, Hips: [8, 10, 0], Spine: [8, 8, 0], Chest: [4, 26, 0], Head: [-4, -24, 0],
    UpperArmR: [-86, 8, -4], LowerArmR: [-6, 0, 0], HandR: [0, 0, 0],
    UpperArmL: [12, 0, 16], LowerArmL: [-108, 0, 0], HandL: [-10, 0, 0],
  }
  const punchL = {
    ...punchStance, Hips: [8, -10, 0], Spine: [8, -8, 0], Chest: [4, -26, 0], Head: [-4, 24, 0],
    UpperArmL: [-86, -8, 4], LowerArmL: [-6, 0, 0], HandL: [0, 0, 0],
    UpperArmR: [12, 0, -16], LowerArmR: [-108, 0, 0], HandR: [-10, 0, 0],
  }
  clips.PunchBarrage = keyframeClip('PunchBarrage', 0.1, [
    [0, punchR], [0.05, punchL], [0.1, punchR],
  ])
  clips.PunchBarrage._punch = true

  // Poder 2: arremesso de raio (puxa, carrega, estende, recua).
  clips.Throw = keyframeClip('Throw', 0.62, [
    [0, guard()],
    [0.16, {
      ...guard(), Hips: [4, -20, 0], hipsY: 0.88, Spine: [6, -14, 0], Chest: [2, -36, 0], Neck: [-4, 24, 0], Head: [-2, 22, 0],
      UpperLegL: [-34, 0, 7], LowerLegL: [48, 0, 0], FootL: [8, 0, 0], UpperLegR: [16, 0, -8], LowerLegR: [38, 0, 0], FootR: [-30, 0, 0],
      UpperArmR: [48, 0, -28], LowerArmR: [-112, 0, 0], HandR: [-10, 0, 0],
      UpperArmL: [-62, 0, 12], LowerArmL: [-28, 0, 0], HandL: [-5, 0, 0],
    }],
    [0.30, {
      ...guard(), Hips: [15, 16, 0], hipsY: 0.86, Spine: [17, 12, 0], Chest: [8, 34, 0], Neck: [-14, -22, 0], Head: [-6, -20, 0],
      UpperLegL: [-46, 0, 7], LowerLegL: [58, 0, 0], FootL: [8, 0, 0], UpperLegR: [28, 0, -8], LowerLegR: [24, 0, 0], FootR: [-28, 0, 0],
      UpperArmR: [-92, 4, -4], LowerArmR: [-4, 0, 0], HandR: [0, 0, 0],
      UpperArmL: [42, 0, 24], LowerArmL: [-42, 0, 0], HandL: [-6, 0, 0],
    }],
    [0.39, {
      ...guard(), Hips: [8, 10, 0], hipsY: 0.9, Spine: [8, 8, 0], Chest: [0, 20, 0], Neck: [-4, -12, 0], Head: [-2, -10, 0],
      UpperLegL: [-38, 0, 7], LowerLegL: [48, 0, 0], UpperLegR: [22, 0, -8], LowerLegR: [30, 0, 0], FootR: [-24, 0, 0],
      UpperArmR: [-76, 12, -16], LowerArmR: [-32, 0, 0], UpperArmL: [26, 0, 22], LowerArmL: [-58, 0, 0],
    }],
    [0.62, guard()],
  ])

  // Poder 3: tornado (giro é aplicado no rig; clipe cuida de crouch, braços e explosão).
  const armsOut = {
    Hips: [12, 0, 0], hipsY: 0.86, Spine: [12, 0, 0], Chest: [4, 0, 0], Neck: [-10, 0, 0], Head: [-8, 0, 0],
    UpperArmL: [-6, 0, 88], LowerArmL: [-8, 0, 0], HandL: [0, 0, 0],
    UpperArmR: [-6, 0, -88], LowerArmR: [-8, 0, 0], HandR: [0, 0, 0],
    UpperLegL: [-38, 0, 12], LowerLegL: [64, 0, 0], FootL: [-24, 0, 0],
    UpperLegR: [-38, 0, -12], LowerLegR: [64, 0, 0], FootR: [-24, 0, 0],
  }
  clips.Tornado = keyframeClip('Tornado', 2.35, [
    [0, guard()],
    [0.16, armsOut],
    [1.86, { ...armsOut, UpperArmL: [-8, 0, 92], UpperArmR: [-8, 0, -92], Chest: [6, 4, 0], hipsY: 0.88 }],
    [2.02, { ...armsOut, Hips: [20, 0, 0], hipsY: 0.78, Spine: [20, 0, 0], UpperArmL: [-52, -26, 22], LowerArmL: [-105, 0, 0], UpperArmR: [-52, 26, -22], LowerArmR: [-105, 0, 0], UpperLegL: [-52, 0, 10], LowerLegL: [86, 0, 0], UpperLegR: [-52, 0, -10], LowerLegR: [86, 0, 0], FootL: [-34, 0, 0], FootR: [-34, 0, 0] }],
    [2.2, { ...armsOut, Hips: [-4, 0, 0], hipsY: 0.99, Spine: [-8, 0, 0], Chest: [-8, 0, 0], Neck: [2, 0, 0], Head: [4, 0, 0], UpperArmL: [-24, 0, 112], LowerArmL: [-12, 0, 0], UpperArmR: [-24, 0, -112], LowerArmR: [-12, 0, 0], UpperLegL: [-10, 0, 8], LowerLegL: [18, 0, 0], FootL: [-8, 0, 0], UpperLegR: [-10, 0, -8], LowerLegR: [18, 0, 0], FootR: [-8, 0, 0] }],
    [2.35, guard()],
  ])

  // Especial: bater as mãos no peito -> onda de choque.
  clips.TimeStopCast = keyframeClip('TimeStopCast', 0.72, [
    [0, guard()],
    [0.16, { ...guard(), Hips: [6, 0, 0], hipsY: 0.9, Spine: [8, 0, 0], Chest: [4, 0, 0], UpperArmL: [-24, 0, 64], LowerArmL: [-86, 0, 0], UpperArmR: [-24, 0, -64], LowerArmR: [-86, 0, 0], UpperLegL: [-22, 0, 8], LowerLegL: [36, 0, 0], UpperLegR: [-22, 0, -8], LowerLegR: [36, 0, 0], FootL: [-14, 0, 0], FootR: [-14, 0, 0] }],
    [0.33, { ...guard(), Hips: [5, 0, 0], hipsY: 0.91, Spine: [7, 0, 0], Chest: [5, 0, 0], Neck: [-4, 0, 0], Head: [-4, 0, 0], UpperArmL: [-74, -34, 4], LowerArmL: [-42, 0, 0], HandL: [-8, 0, 0], UpperArmR: [-74, 34, -4], LowerArmR: [-42, 0, 0], HandR: [-8, 0, 0], UpperLegL: [-24, 0, 8], LowerLegL: [40, 0, 0], UpperLegR: [-24, 0, -8], LowerLegR: [40, 0, 0], FootL: [-16, 0, 0], FootR: [-16, 0, 0] }],
    [0.42, { ...guard(), Hips: [8, 0, 0], hipsY: 0.88, Spine: [8, 0, 0], Chest: [4, 0, 0], UpperArmL: [-72, -34, 4], LowerArmL: [-46, 0, 0], UpperArmR: [-72, 34, -4], LowerArmR: [-46, 0, 0], UpperLegL: [-28, 0, 8], LowerLegL: [46, 0, 0], UpperLegR: [-28, 0, -8], LowerLegR: [46, 0, 0], FootL: [-18, 0, 0], FootR: [-18, 0, 0] }],
    [0.5, { ...guard(), Hips: [-2, 0, 0], hipsY: 0.86, Spine: [-8, 0, 0], Chest: [-10, 0, 0], Neck: [2, 0, 0], Head: [4, 0, 0], UpperArmL: [-16, 0, 82], LowerArmL: [-18, 0, 0], UpperArmR: [-16, 0, -82], LowerArmR: [-18, 0, 0], UpperLegL: [-36, 0, 13], LowerLegL: [62, 0, 0], FootL: [-26, 0, 0], UpperLegR: [-36, 0, -13], LowerLegR: [62, 0, 0], FootR: [-26, 0, 0] }],
    [0.72, guard()],
  ])

  // Camada aditiva da Vibração Molecular: micro-tremor de alta frequência.
  clips.VibrateOverlay = makeClip('VibrateOverlay', 0.06, (p) => {
    const a = p * TAU, s = Math.sin(a), c = Math.cos(a)
    return {
      Hips: [0, 0, s * 2.2],
      Spine: [c * 1.8, s * 2.4, 0], Chest: [s * 2.2, c * 2.8, 0], Neck: [c * 2, 0, 0], Head: [s * 2.6, c * 3, 0],
      UpperArmL: [c * 3, 0, s * 3.2], LowerArmL: [s * 4, 0, 0], HandL: [c * 5, 0, 0],
      UpperArmR: [s * 3, 0, -c * 3.2], LowerArmR: [c * 4, 0, 0], HandR: [s * 5, 0, 0],
      UpperLegL: [s * 1.5, 0, 0], LowerLegL: [c * 1.5, 0, 0], FootL: [0, 0, 0],
      UpperLegR: [-s * 1.5, 0, 0], LowerLegR: [-c * 1.5, 0, 0], FootR: [0, 0, 0],
    }
  }, { keys: 6 })

  return clips
}

export const CLIP_SPEEDS = { Idle: 1, Walk: 1.0, Jog: 1.0, SuperRun: 1.0, Fall: 1.0 }

export function angleLerp(a, b, t) {
  let d = ((b - a + Math.PI) % TAU) - Math.PI
  if (d < -Math.PI) d += TAU
  return a + d * t
}
