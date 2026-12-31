import * as THREE from 'three';

/**
 * character.js — Low-poly, fully rigged speedster ("Volt Phantom").
 *
 * The rig is a compact humanoid skeleton built from nested THREE.Group joints:
 *   root → rig → hips → { torso → { head, shoulderL/R → elbow → wrist },
 *                         hipL/R → knee → ankle }
 * Animation is completely procedural (see player.js): every joint receives a
 * pose computed by blending locomotion / action poses, with a 0.1s crossfade
 * between states. The rig exposes anchors for VFX (back, elbows, heels, fists)
 * and a ghost-mode switch used by Molecular Vibration.
 */

export const JOINT_NAMES = [
  'torso', 'head',
  'shoulderL', 'elbowL', 'wristL',
  'shoulderR', 'elbowR', 'wristR',
  'hipL', 'kneeL', 'ankleL',
  'hipR', 'kneeR', 'ankleR',
];

export const POSE_SCALARS = ['rigY', 'rigPitch', 'rigRoll'];

function addPart(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], userData = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  Object.assign(mesh.userData, userData);
  parent.add(mesh);
  return mesh;
}

export function createSpeedster() {
  const root = new THREE.Group();
  root.name = 'VoltPhantom';
  const rig = new THREE.Group();
  root.add(rig);

  // --- Materials (recorded so ghost mode can be toggled without losing them)
  const suitMat = new THREE.MeshStandardMaterial({ color: 0xffc62b, roughness: 0.42, metalness: 0.28, flatShading: true, emissive: 0x3a2400, emissiveIntensity: 0.35 });
  const suitLightMat = new THREE.MeshStandardMaterial({ color: 0xffdf68, roughness: 0.38, metalness: 0.25, flatShading: true, emissive: 0x3a2a00, emissiveIntensity: 0.3 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb91d2b, roughness: 0.46, metalness: 0.32, flatShading: true, emissive: 0x160203, emissiveIntensity: 0.4 });
  const crimsonDarkMat = new THREE.MeshStandardMaterial({ color: 0x7d1320, roughness: 0.52, metalness: 0.3, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x131c32, roughness: 0.48, metalness: 0.5, flatShading: true });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd89a72, roughness: 0.72, metalness: 0.02, flatShading: true });
  const goldGlowMat = new THREE.MeshStandardMaterial({ color: 0xffe37a, roughness: 0.28, metalness: 0.5, flatShading: true, emissive: 0xffb81f, emissiveIntensity: 1.55 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf2fdff, toneMapped: false });
  const emblemBoltMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.25, metalness: 0.45, emissive: 0xffb300, emissiveIntensity: 1.5, side: THREE.DoubleSide });

  const materials = [suitMat, suitLightMat, crimsonMat, crimsonDarkMat, darkMat, skinMat, goldGlowMat, eyeMat, emblemBoltMat];
  materials.forEach((m) => {
    m.userData.base = {
      opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite,
      blending: m.blending, emissiveIntensity: m.emissiveIntensity ?? 0,
      emissive: m.emissive ? m.emissive.getHex() : null,
    };
  });

  // ------------------------------------------------------------------- hips
  const hips = new THREE.Group();
  hips.position.set(0, 1.0, 0);
  rig.add(hips);

  addPart(hips, new THREE.CylinderGeometry(0.235, 0.255, 0.25, 8), crimsonDarkMat, [0, -0.03, 0], [0, 0, 0], [1, 1, 0.74]);
  const belt = addPart(hips, new THREE.CylinderGeometry(0.262, 0.262, 0.075, 8), darkMat, [0, 0.085, 0], [0, 0, 0], [1, 1, 0.76]);
  belt.castShadow = false;
  const buckle = addPart(hips, new THREE.BoxGeometry(0.12, 0.085, 0.035), goldGlowMat, [0, 0.085, 0.198]);
  buckle.castShadow = false;

  // ------------------------------------------------------------------ torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  hips.add(torso);

  // Abdomen (suit yellow) + chest block
  addPart(torso, new THREE.CylinderGeometry(0.245, 0.205, 0.26, 8), suitMat, [0, 0.1, 0], [0, 0, 0], [1, 1, 0.74], { ghostCore: true });
  addPart(torso, new THREE.CylinderGeometry(0.315, 0.235, 0.42, 8), suitMat, [0, 0.32, 0], [0, 0, 0], [1, 1, 0.72], { ghostCore: true });
  // Shoulder yoke & collar
  addPart(torso, new THREE.BoxGeometry(0.58, 0.12, 0.3), crimsonMat, [0, 0.455, 0], [0, 0, 0], [1, 1, 0.92], { ghostCore: true });
  addPart(torso, new THREE.CylinderGeometry(0.125, 0.165, 0.1, 8), darkMat, [0, 0.545, 0], [0, 0, 0], [1, 1, 0.84]);
  // Crimson harness straps forming a V on the chest
  addPart(torso, new THREE.BoxGeometry(0.06, 0.32, 0.024), crimsonMat, [0.12, 0.36, 0.222], [0.06, -0.12, -0.42]);
  addPart(torso, new THREE.BoxGeometry(0.06, 0.32, 0.024), crimsonMat, [-0.12, 0.36, 0.222], [0.06, 0.12, 0.42]);
  // Side panels
  addPart(torso, new THREE.BoxGeometry(0.055, 0.28, 0.25), crimsonMat, [0.285, 0.3, 0], [0, 0, -0.08]);
  addPart(torso, new THREE.BoxGeometry(0.055, 0.28, 0.25), crimsonMat, [-0.285, 0.3, 0], [0, 0, 0.08]);

  // Chest emblem: white disc + glowing lightning bolt
  const disc = addPart(torso, new THREE.CylinderGeometry(0.128, 0.128, 0.03, 20), new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.35, metalness: 0.2, emissive: 0x5c6c8a, emissiveIntensity: 0.32 }), [0, 0.36, 0.225], [Math.PI / 2, 0, 0]);
  disc.castShadow = false;
  materials.push(disc.material);
  disc.material.userData.base = { opacity: 1, transparent: false, depthWrite: true, blending: THREE.NormalBlending, emissiveIntensity: 0.32 };
  const boltShape = new THREE.Shape();
  const boltPts = [
    [0.025, 0.15], [-0.088, 0.005], [-0.022, 0.0], [-0.052, -0.15],
    [0.088, 0.012], [0.022, 0.018], [0.07, 0.15],
  ];
  boltPts.forEach(([x, y], i) => { if (i === 0) boltShape.moveTo(x, y); else boltShape.lineTo(x, y); });
  boltShape.closePath();
  const bolt = addPart(torso, new THREE.ShapeGeometry(boltShape), emblemBoltMat, [0, 0.365, 0.245]);
  bolt.castShadow = false;

  // Back speed-core (emissive ring + fins)
  const backRing = addPart(torso, new THREE.TorusGeometry(0.115, 0.026, 6, 18), goldGlowMat, [0, 0.36, -0.226]);
  backRing.castShadow = false;
  const backDisc = addPart(torso, new THREE.CylinderGeometry(0.095, 0.095, 0.025, 16), darkMat, [0, 0.36, -0.215], [Math.PI / 2, 0, 0]);
  backDisc.castShadow = false;
  addPart(torso, new THREE.BoxGeometry(0.036, 0.2, 0.03), goldGlowMat, [0.17, 0.46, -0.225], [0.05, 0, -0.5]);
  addPart(torso, new THREE.BoxGeometry(0.036, 0.2, 0.03), goldGlowMat, [-0.17, 0.46, -0.225], [0.05, 0, 0.5]);
  // Horizontal speed core slits
  addPart(torso, new THREE.BoxGeometry(0.07, 0.022, 0.02), goldGlowMat, [0, 0.3, -0.222]);
  addPart(torso, new THREE.BoxGeometry(0.07, 0.022, 0.02), goldGlowMat, [0, 0.26, -0.222]);

  // ------------------------------------------------------------------- head
  const head = new THREE.Group();
  head.position.set(0, 0.55, 0);
  torso.add(head);
  addPart(head, new THREE.CylinderGeometry(0.085, 0.105, 0.13, 8), darkMat, [0, 0.03, 0]);
  // Skin base / jaw
  addPart(head, new THREE.IcosahedronGeometry(0.158, 1), skinMat, [0, 0.16, 0.012], [0, 0, 0], [1, 1.13, 0.96], { ghostCore: true });
  // Crimson cowl covering top / back / sides
  addPart(head, new THREE.IcosahedronGeometry(0.176, 1), crimsonMat, [0, 0.205, -0.026], [0, 0, 0], [1, 0.95, 1.02], { ghostCore: true });
  // Cowl brow ridge
  addPart(head, new THREE.BoxGeometry(0.24, 0.045, 0.06), crimsonDarkMat, [0, 0.225, 0.135], [-0.22, 0, 0]);
  // Lightning ear fins
  addPart(head, new THREE.BoxGeometry(0.03, 0.23, 0.1), goldGlowMat, [0.162, 0.255, -0.005], [-0.12, 0, -0.3]);
  addPart(head, new THREE.BoxGeometry(0.03, 0.23, 0.1), goldGlowMat, [-0.162, 0.255, -0.005], [-0.12, 0, 0.3]);
  // Eyes — slanted glowing lenses
  const eyeL = addPart(head, new THREE.BoxGeometry(0.082, 0.032, 0.03), eyeMat, [0.062, 0.172, 0.168], [0, 0.2, -0.2]);
  const eyeR = addPart(head, new THREE.BoxGeometry(0.082, 0.032, 0.03), eyeMat, [-0.062, 0.172, 0.168], [0, -0.2, 0.2]);
  eyeL.castShadow = eyeR.castShadow = false;

  // ------------------------------------------------------------------- arms
  const buildArm = (side) => {
    const sx = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.345, 0.445, 0);
    torso.add(shoulder);
    // Shoulder pad
    addPart(shoulder, new THREE.IcosahedronGeometry(0.125, 0), suitLightMat, [sx * 0.015, 0.0, 0], [0, 0, 0], [1.05, 0.95, 1], { ghostCore: true });
    addPart(shoulder, new THREE.BoxGeometry(0.15, 0.045, 0.22), crimsonMat, [sx * 0.03, 0.075, 0], [0, 0, sx * -0.15]);
    // Upper arm
    addPart(shoulder, new THREE.CylinderGeometry(0.078, 0.09, 0.3, 6), suitMat, [0, -0.17, 0], [0, 0, 0], [1, 1, 0.94], { ghostCore: true, arm: side });
    // Elbow joint group
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.32, 0);
    shoulder.add(elbow);
    addPart(elbow, new THREE.IcosahedronGeometry(0.08, 0), crimsonMat, [0, 0, 0], [0, 0, 0], [1, 0.9, 1], { ghostCore: true, arm: side });
    // Forearm gauntlet
    addPart(elbow, new THREE.CylinderGeometry(0.068, 0.088, 0.27, 6), crimsonMat, [0, -0.15, 0], [0, 0, 0], [1, 1, 0.92], { ghostCore: true, arm: side });
    const cuff = addPart(elbow, new THREE.CylinderGeometry(0.083, 0.083, 0.035, 6), goldGlowMat, [0, -0.035, 0], [0, 0, 0], [1, 1, 0.92], { arm: side });
    cuff.castShadow = false;
    // Wrist & glove
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.3, 0);
    elbow.add(wrist);
    addPart(wrist, new THREE.CylinderGeometry(0.07, 0.075, 0.05, 6), darkMat, [0, 0, 0], [0, 0, 0], [1, 1, 0.92], { arm: side });
    addPart(wrist, new THREE.IcosahedronGeometry(0.082, 0), crimsonMat, [0, -0.075, 0.005], [0, 0, 0], [0.95, 1.18, 0.95], { ghostCore: true, arm: side });
    // Knuckle guard
    addPart(wrist, new THREE.BoxGeometry(0.11, 0.035, 0.06), goldGlowMat, [0, -0.075, 0.06], [0.1, 0, 0], [1, 1, 1], { arm: side });
    return { shoulder, elbow, wrist };
  };
  const armL = buildArm('L');
  const armR = buildArm('R');

  // ------------------------------------------------------------------- legs
  const buildLeg = (side) => {
    const sx = side === 'L' ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.145, -0.03, 0);
    hips.add(hip);
    // Thigh
    addPart(hip, new THREE.CylinderGeometry(0.11, 0.14, 0.45, 7), suitMat, [0, -0.225, 0], [0, 0, 0], [1, 1, 0.95], { ghostCore: true });
    addPart(hip, new THREE.BoxGeometry(0.03, 0.34, 0.255), crimsonMat, [sx * 0.122, -0.22, 0], [0, 0, sx * -0.03]);
    // Knee
    const knee = new THREE.Group();
    knee.position.set(0, -0.45, 0);
    hip.add(knee);
    addPart(knee, new THREE.IcosahedronGeometry(0.098, 0), crimsonMat, [0, 0.015, 0.025], [0, 0, 0], [0.95, 1, 1], { ghostCore: true });
    // Shin / boot
    addPart(knee, new THREE.CylinderGeometry(0.078, 0.105, 0.44, 7), crimsonMat, [0, -0.22, 0], [0, 0, 0], [1, 1, 0.94], { ghostCore: true });
    // Boot cuff (gold)
    addPart(knee, new THREE.CylinderGeometry(0.104, 0.095, 0.05, 7), goldGlowMat, [0, -0.075, 0], [0, 0, 0], [1, 1, 0.96]);
    // Lightning shin stripe (gold)
    addPart(knee, new THREE.BoxGeometry(0.026, 0.22, 0.03), goldGlowMat, [0, -0.24, 0.088], [0.11, 0, 0]);
    // Ankle & boot foot
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.44, 0);
    knee.add(ankle);
    addPart(ankle, new THREE.IcosahedronGeometry(0.082, 0), darkMat, [0, 0, 0], [0, 0, 0], [1, 0.9, 1], { ghostCore: true });
    addPart(ankle, new THREE.BoxGeometry(0.155, 0.13, 0.34), crimsonMat, [0, -0.02, 0.085], [0, 0, 0], [1, 1, 1], { ghostCore: true });
    addPart(ankle, new THREE.BoxGeometry(0.16, 0.075, 0.13), darkMat, [0, -0.045, 0.225], [0, 0, 0], [1, 1, 1], { ghostCore: true });
    addPart(ankle, new THREE.BoxGeometry(0.17, 0.035, 0.1), goldGlowMat, [0, 0.035, 0.055]);
    return { hip, knee, ankle };
  };
  const legL = buildLeg('L');
  const legR = buildLeg('R');

  // ------------------------------------------------------------------ joints
  const joints = {
    torso, head,
    shoulderL: armL.shoulder, elbowL: armL.elbow, wristL: armL.wrist,
    shoulderR: armR.shoulder, elbowR: armR.elbow, wristR: armR.wrist,
    hipL: legL.hip, kneeL: legL.knee, ankleL: legL.ankle,
    hipR: legR.hip, kneeR: legR.knee, ankleR: legR.ankle,
  };

  // ----------------------------------------------------------------- anchors
  const anchor = (parent, x, y, z) => {
    const a = new THREE.Object3D();
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  };
  const anchors = {
    back: anchor(torso, 0, 0.36, -0.26),
    chest: anchor(torso, 0, 0.34, 0.26),
    head: anchor(head, 0, 0.36, 0),
    elbowL: anchor(armL.elbow, 0, -0.02, -0.03),
    elbowR: anchor(armR.elbow, 0, -0.02, -0.03),
    heelL: anchor(legL.ankle, 0, -0.04, -0.12),
    heelR: anchor(legR.ankle, 0, -0.04, -0.12),
    fistL: anchor(armL.wrist, 0, -0.09, 0.03),
    fistR: anchor(armR.wrist, 0, -0.09, 0.03),
    kneeL: anchor(legL.knee, 0, 0, 0.1),
    kneeR: anchor(legR.knee, 0, 0, 0.1),
  };

  // ---------------------------------------------------------- ghost/phase mode
  let ghostActive = false;
  function setGhostMode(active, opacity = 0.42) {
    if (ghostActive === active) return;
    ghostActive = active;
    for (const m of materials) {
      const b = m.userData.base;
      m.transparent = active ? true : b.transparent;
      m.opacity = active ? opacity : b.opacity;
      m.depthWrite = active ? false : b.depthWrite;
      // Normal blending + low alpha lets the arena show through the body
      // (true translucency); additive glow was hiding the floor behind him.
      m.blending = active ? THREE.NormalBlending : b.blending;
      if (m.emissive) {
        // Mint hologram tint keeps the speedster readable against the floor.
        if (active) { m.emissive.setHex(0x2fe8c8); m.emissiveIntensity = Math.max(b.emissiveIntensity, 0.85); }
        else { m.emissive.setHex(b.emissive ?? 0x000000); m.emissiveIntensity = b.emissiveIntensity; }
      }
      m.needsUpdate = true;
    }
    // In ghost mode, castShadow makes the translucent hero look solid.
    rig.traverse((o) => {
      if (o.isMesh) o.castShadow = !active;
    });
  }

  return {
    root, rig, hips, torso, head, joints, anchors, materials, setGhostMode,
    get ghostActive() { return ghostActive; },
  };
}
