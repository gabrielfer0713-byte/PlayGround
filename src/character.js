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
    eyeL: anchor(head, 0.062, 0.172, 0.185),
    eyeR: anchor(head, -0.062, 0.172, 0.185),
    mouth: anchor(head, 0, 0.082, 0.165),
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

// ============================================================ Superman model
/**
 * Annotation map for the Superman model. The mesh `userData.annotation`
 * fields mirror these ids so VFX and gameplay code can query parts by name.
 */
export const SUPERMAN_ANNOTATIONS = {
  hero: 'superman',
  model: 'Procedural low-poly rigged Kryptonian',
  palette: { suit: '#1f56d6', cape: '#c91b27', accent: '#ffd23f', skin: '#e2a57c' },
  parts: [
    { id: 'chest-emblem', role: 'marker', anchor: 'chest', note: 'Kryptonian S shield on the chest.' },
    { id: 'eyeL', role: 'vfx-origin', anchor: 'eyeL', note: 'Left eye — heat vision beam origin.' },
    { id: 'eyeR', role: 'vfx-origin', anchor: 'eyeR', note: 'Right eye — heat vision beam origin.' },
    { id: 'mouth', role: 'vfx-origin', anchor: 'mouth', note: 'Freezing breath emission point.' },
    { id: 'cape', role: 'rigged-cape', note: 'Four hinged cape segments animated by speed and flight.' },
    { id: 'fists', role: 'melee', anchors: ['fistL', 'fistR'], note: 'Punch and super punch impact points.' },
  ],
  powers: ['sm.1', 'sm.2', 'sm.3', 'sm.4', 'sm.ult'],
  movement: { doubleJump: 'flight', note: 'Second airborne jump engages sustained flight.' },
};

function makeShieldTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);

  const shield = [[128, 10], [240, 66], [214, 206], [128, 246], [42, 206], [16, 66]];
  const trace = (pts, inset = 0) => {
    g.beginPath();
    const cx = 128, cy = 130;
    pts.forEach(([x, y], i) => {
      const px = cx + (x - cx) * (1 - inset);
      const py = cy + (y - cy) * (1 - inset);
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    });
    g.closePath();
  };

  trace(shield);
  g.fillStyle = '#c91b27';
  g.fill();
  trace(shield, 0.13);
  g.fillStyle = '#ffd23f';
  g.fill();
  trace(shield, 0.24);
  g.lineWidth = 6;
  g.strokeStyle = '#c91b27';
  g.stroke();

  g.save();
  g.translate(128, 134);
  g.rotate(-0.08);
  g.font = '900 132px "Arial Black", "Barlow Condensed", Impact, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 22;
  g.strokeStyle = '#ffd23f';
  g.strokeText('S', 0, 0);
  g.fillStyle = '#c91b27';
  g.fillText('S', 0, 0);
  g.lineWidth = 5;
  g.strokeStyle = '#a0101b';
  g.strokeText('S', 0, 0);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function trapezoidGeometry(topWidth, bottomWidth, length, notch = 0) {
  const geo = new THREE.BufferGeometry();
  const hwTop = topWidth / 2;
  const hwBot = bottomWidth / 2;
  const pts = [
    -hwTop, 0, 0,
    -hwBot, -length + notch, 0,
    0, -length, 0,
    hwBot, -length + notch, 0,
    hwTop, 0, 0,
  ];
  if (notch > 0) {
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setIndex([0, 1, 2, 0, 2, 4, 4, 2, 3]);
  } else {
    const quad = [
      -hwTop, 0, 0,
      -hwBot, -length, 0,
      hwBot, -length, 0,
      hwTop, 0, 0,
    ];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(quad, 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * createSuperman() — Distinct low-poly Man of Steel rig that shares Flash's
 * joint contract so every locomotion / action pose drives him unchanged.
 * Extra rigged parts: a four-segment cape and face anchors for eye beams and
 * freezing breath.
 */
export function createSuperman() {
  const root = new THREE.Group();
  root.name = 'Superman';
  const rig = new THREE.Group();
  rig.scale.setScalar(1.07);
  root.add(rig);

  // --- Materials -----------------------------------------------------------
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x1f56d6, roughness: 0.44, metalness: 0.2, flatShading: true, emissive: 0x06163f, emissiveIntensity: 0.35 });
  const blueDarkMat = new THREE.MeshStandardMaterial({ color: 0x143a9c, roughness: 0.5, metalness: 0.22, flatShading: true, emissive: 0x030b26, emissiveIntensity: 0.25 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd31f2b, roughness: 0.45, metalness: 0.22, flatShading: true, emissive: 0x350508, emissiveIntensity: 0.45 });
  const redDarkMat = new THREE.MeshStandardMaterial({ color: 0x9c1320, roughness: 0.52, metalness: 0.25, flatShading: true, emissive: 0x220306, emissiveIntensity: 0.3 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, roughness: 0.3, metalness: 0.48, flatShading: true, emissive: 0xffaa00, emissiveIntensity: 1.2 });
  const yellowSoftMat = new THREE.MeshStandardMaterial({ color: 0xffdf68, roughness: 0.36, metalness: 0.35, flatShading: true, emissive: 0x5a3c00, emissiveIntensity: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2a57c, roughness: 0.72, metalness: 0.02, flatShading: true, emissive: 0x2a140a, emissiveIntensity: 0.12 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x11121b, roughness: 0.5, metalness: 0.25, flatShading: true });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.35, metalness: 0.05, flatShading: true, emissive: 0x8fb7ff, emissiveIntensity: 0.4 });
  const eyeBlueMat = new THREE.MeshBasicMaterial({ color: 0x2a80e8, toneMapped: false });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x8c4a3f, roughness: 0.7, flatShading: true });
  const capeMat = new THREE.MeshStandardMaterial({ color: 0xc91b27, roughness: 0.62, metalness: 0.08, flatShading: true, side: THREE.DoubleSide, emissive: 0x2b0408, emissiveIntensity: 0.35 });
  const capeInnerMat = new THREE.MeshStandardMaterial({ color: 0x9e1320, roughness: 0.66, metalness: 0.06, flatShading: true, side: THREE.DoubleSide, emissive: 0x180205, emissiveIntensity: 0.25 });
  const shieldTex = makeShieldTexture();
  const emblemMat = new THREE.MeshStandardMaterial({ map: shieldTex, transparent: true, alphaTest: 0.05, roughness: 0.34, metalness: 0.22, flatShading: true, side: THREE.DoubleSide, emissive: 0x4d0b0b, emissiveIntensity: 0.3 });

  const materials = [blueMat, blueDarkMat, redMat, redDarkMat, yellowMat, yellowSoftMat, skinMat, hairMat, whiteMat, eyeBlueMat, mouthMat, capeMat, capeInnerMat, emblemMat];
  materials.forEach((m) => {
    m.userData.base = {
      opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite,
      blending: m.blending, emissiveIntensity: m.emissiveIntensity ?? 0,
      emissive: m.emissive ? m.emissive.getHex() : null,
    };
  });

  // --- Hips ---------------------------------------------------------------
  const hips = new THREE.Group();
  hips.position.set(0, 1.0, 0);
  rig.add(hips);
  addPart(hips, new THREE.CylinderGeometry(0.255, 0.275, 0.25, 8), blueMat, [0, -0.02, 0], [0, 0, 0], [1, 1, 0.76], { ghostCore: true, annotation: 'hips' });
  addPart(hips, new THREE.CylinderGeometry(0.27, 0.255, 0.125, 8), redMat, [0, -0.095, 0], [0, 0, 0], [1.01, 1, 0.78], { annotation: 'trunks' });
  addPart(hips, new THREE.CylinderGeometry(0.272, 0.272, 0.07, 8), yellowMat, [0, 0.075, 0], [0, 0, 0], [1, 1, 0.78], { annotation: 'belt' });
  const buckle = addPart(hips, new THREE.BoxGeometry(0.135, 0.085, 0.04), yellowMat, [0, 0.075, 0.205], [0, 0, 0], [1, 1, 1], { annotation: 'buckle' });
  buckle.castShadow = false;
  addPart(hips, new THREE.BoxGeometry(0.07, 0.06, 0.02), redDarkMat, [0, 0.075, 0.228], [0, 0, 0], [1, 1, 1], { annotation: 'buckle' }).castShadow = false;

  // --- Torso --------------------------------------------------------------
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  hips.add(torso);
  addPart(torso, new THREE.CylinderGeometry(0.26, 0.22, 0.26, 8), blueMat, [0, 0.1, 0], [0, 0, 0], [1, 1, 0.74], { ghostCore: true, annotation: 'abdomen' });
  addPart(torso, new THREE.CylinderGeometry(0.355, 0.255, 0.44, 8), blueMat, [0, 0.33, 0], [0, 0, 0], [1, 1, 0.70], { ghostCore: true, annotation: 'chest' });
  // Broad shoulder yoke & collar
  addPart(torso, new THREE.BoxGeometry(0.66, 0.13, 0.32), blueMat, [0, 0.465, 0], [0, 0, 0], [1, 1, 0.92], { ghostCore: true, annotation: 'shoulder-yoke' });
  addPart(torso, new THREE.BoxGeometry(0.3, 0.06, 0.28), blueDarkMat, [0, 0.535, 0], [0, 0, 0], [1, 1, 0.92], { annotation: 'collar' });
  // Torso seam lines (classic suit paneling)
  addPart(torso, new THREE.BoxGeometry(0.045, 0.34, 0.26), blueDarkMat, [0.3, 0.33, -0.01], [0, 0, -0.09], [1, 1, 1], { annotation: 'side-seam' });
  addPart(torso, new THREE.BoxGeometry(0.045, 0.34, 0.26), blueDarkMat, [-0.3, 0.33, -0.01], [0, 0, 0.09], [1, 1, 1], { annotation: 'side-seam' });
  // Waist V lines
  addPart(torso, new THREE.BoxGeometry(0.045, 0.18, 0.03), redMat, [0.125, 0.1, 0.192], [0.05, 0, -0.2], [1, 1, 1], { annotation: 'trunks' });
  addPart(torso, new THREE.BoxGeometry(0.045, 0.18, 0.03), redMat, [-0.125, 0.1, 0.192], [0.05, 0, 0.2], [1, 1, 1], { annotation: 'trunks' });

  // Chest emblem (S shield canvas)
  const emblem = addPart(torso, new THREE.PlaneGeometry(0.29, 0.3), emblemMat, [0, 0.35, 0.245], [0, 0, 0], [1, 1, 1], { annotation: 'chest-emblem' });
  emblem.castShadow = false;
  emblem.renderOrder = 2;

  // Cape clasps at the shoulder yoke
  addPart(torso, new THREE.IcosahedronGeometry(0.052, 0), yellowMat, [0.25, 0.49, -0.125], [0, 0, 0], [1, 0.8, 1], { annotation: 'cape-clasp' });
  addPart(torso, new THREE.IcosahedronGeometry(0.052, 0), yellowMat, [-0.25, 0.49, -0.125], [0, 0, 0], [1, 0.8, 1], { annotation: 'cape-clasp' });

  // --- Head ---------------------------------------------------------------
  const head = new THREE.Group();
  head.position.set(0, 0.55, 0);
  torso.add(head);
  addPart(head, new THREE.CylinderGeometry(0.092, 0.112, 0.14, 8), skinMat, [0, 0.03, 0], [0, 0, 0], [1, 1, 0.92], { annotation: 'neck' });
  // Strong jaw + face
  addPart(head, new THREE.IcosahedronGeometry(0.162, 1), skinMat, [0, 0.17, 0.014], [0, 0, 0], [1, 1.13, 0.96], { ghostCore: true, annotation: 'face' });
  addPart(head, new THREE.BoxGeometry(0.17, 0.095, 0.12), skinMat, [0, 0.078, 0.072], [0.08, 0, 0], [1, 1, 1], { ghostCore: true, annotation: 'jaw' });
  // Ears
  addPart(head, new THREE.IcosahedronGeometry(0.038, 0), skinMat, [0.16, 0.16, -0.008], [0, 0, 0], [0.5, 0.85, 0.7], { annotation: 'earL' });
  addPart(head, new THREE.IcosahedronGeometry(0.038, 0), skinMat, [-0.16, 0.16, -0.008], [0, 0, 0], [0.5, 0.85, 0.7], { annotation: 'earR' });
  // Nose
  addPart(head, new THREE.ConeGeometry(0.028, 0.07, 4), skinMat, [0, 0.142, 0.175], [Math.PI / 2, 0, 0], [1, 1, 1], { annotation: 'nose' });
  // Hair: swept-back cap with frontier wave and the iconic curl
  addPart(head, new THREE.SphereGeometry(0.176, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat, [0, 0.19, -0.018], [-0.09, 0, 0], [1.02, 1.06, 1.02], { ghostCore: true, annotation: 'hair' });
  addPart(head, new THREE.IcosahedronGeometry(0.09, 1), hairMat, [0, 0.292, 0.09], [0.15, 0, 0], [1.05, 0.58, 0.9], { annotation: 'hair-wave' });
  addPart(head, new THREE.BoxGeometry(0.05, 0.1, 0.04), hairMat, [0.145, 0.215, 0.075], [-0.1, 0, 0.12], [1, 1, 1], { annotation: 'sideburn' });
  addPart(head, new THREE.BoxGeometry(0.05, 0.1, 0.04), hairMat, [-0.145, 0.215, 0.075], [-0.1, 0, -0.12], [1, 1, 1], { annotation: 'sideburn' });
  const curl = addPart(head, new THREE.TorusGeometry(0.036, 0.012, 5, 10, Math.PI * 1.48), hairMat, [0.002, 0.258, 0.156], [0.22, 0, Math.PI * 0.62], [1, 1, 1], { annotation: 'hair-curl' });
  curl.castShadow = false;
  // Brows & eyes
  addPart(head, new THREE.BoxGeometry(0.078, 0.018, 0.03), hairMat, [0.064, 0.213, 0.16], [0, 0.15, 0.16], [1, 1, 1], { annotation: 'browL' });
  addPart(head, new THREE.BoxGeometry(0.078, 0.018, 0.03), hairMat, [-0.064, 0.213, 0.16], [0, -0.15, -0.16], [1, 1, 1], { annotation: 'browR' });
  const eyeL = addPart(head, new THREE.BoxGeometry(0.074, 0.036, 0.024), whiteMat, [0.062, 0.176, 0.158], [0, 0.12, -0.06], [1, 1, 1], { annotation: 'eyeL' });
  const eyeR = addPart(head, new THREE.BoxGeometry(0.074, 0.036, 0.024), whiteMat, [-0.062, 0.176, 0.158], [0, -0.12, 0.06], [1, 1, 1], { annotation: 'eyeR' });
  eyeL.castShadow = eyeR.castShadow = false;
  addPart(head, new THREE.BoxGeometry(0.026, 0.03, 0.016), eyeBlueMat, [0.061, 0.174, 0.172], [0, 0, 0], [1, 1, 1], { annotation: 'irisL' }).castShadow = false;
  addPart(head, new THREE.BoxGeometry(0.026, 0.03, 0.016), eyeBlueMat, [-0.061, 0.174, 0.172], [0, 0, 0], [1, 1, 1], { annotation: 'irisR' }).castShadow = false;
  addPart(head, new THREE.BoxGeometry(0.012, 0.016, 0.01), hairMat, [0.061, 0.174, 0.182], [0, 0, 0], [1, 1, 1], { annotation: 'pupilL' }).castShadow = false;
  addPart(head, new THREE.BoxGeometry(0.012, 0.016, 0.01), hairMat, [-0.061, 0.174, 0.182], [0, 0, 0], [1, 1, 1], { annotation: 'pupilR' }).castShadow = false;
  // Mouth
  addPart(head, new THREE.BoxGeometry(0.09, 0.014, 0.014), mouthMat, [0, 0.082, 0.158], [0, 0, 0], [1, 1, 1], { annotation: 'mouth' }).castShadow = false;
  addPart(head, new THREE.BoxGeometry(0.028, 0.02, 0.016), skinMat, [0, 0.095, 0.164], [0.1, 0, 0], [1, 1, 1], { annotation: 'lip' }).castShadow = false;

  // --- Arms ---------------------------------------------------------------
  const buildArm = (side) => {
    const sx = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.39, 0.445, 0);
    torso.add(shoulder);
    addPart(shoulder, new THREE.IcosahedronGeometry(0.148, 0), blueMat, [sx * 0.018, 0.0, 0], [0, 0, 0], [1.08, 0.96, 1], { ghostCore: true, arm: side, annotation: 'shoulder' });
    addPart(shoulder, new THREE.BoxGeometry(0.17, 0.05, 0.24), blueDarkMat, [sx * 0.03, 0.085, 0], [0, 0, sx * -0.14], [1, 1, 1], { arm: side, annotation: 'shoulder-seam' });
    addPart(shoulder, new THREE.CylinderGeometry(0.09, 0.108, 0.31, 7), blueMat, [0, -0.175, 0], [0, 0, 0], [1, 1, 0.94], { ghostCore: true, arm: side, annotation: 'bicep' });
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.33, 0);
    shoulder.add(elbow);
    addPart(elbow, new THREE.IcosahedronGeometry(0.092, 0), blueMat, [0, 0, 0], [0, 0, 0], [1, 0.92, 1], { ghostCore: true, arm: side, annotation: 'elbow' });
    addPart(elbow, new THREE.CylinderGeometry(0.082, 0.102, 0.28, 7), blueMat, [0, -0.155, 0], [0, 0, 0], [1, 1, 0.93], { ghostCore: true, arm: side, annotation: 'forearm' });
    addPart(elbow, new THREE.CylinderGeometry(0.094, 0.094, 0.045, 7), redMat, [0, -0.285, 0], [0, 0, 0], [1, 1, 0.94], { arm: side, annotation: 'wrist-cuff' });
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.31, 0);
    elbow.add(wrist);
    addPart(wrist, new THREE.CylinderGeometry(0.082, 0.088, 0.06, 7), skinMat, [0, -0.01, 0], [0, 0, 0], [1, 1, 0.94], { ghostCore: true, arm: side, annotation: 'wrist' });
    addPart(wrist, new THREE.IcosahedronGeometry(0.094, 0), skinMat, [0, -0.08, 0.006], [0, 0, 0], [0.95, 1.14, 0.95], { ghostCore: true, arm: side, annotation: 'fist' });
    addPart(wrist, new THREE.BoxGeometry(0.125, 0.045, 0.075), skinMat, [0, -0.085, 0.064], [0.1, 0, 0], [1, 1, 1], { arm: side, annotation: 'knuckles' });
    return { shoulder, elbow, wrist };
  };
  const armL = buildArm('L');
  const armR = buildArm('R');

  // --- Legs ---------------------------------------------------------------
  const buildLeg = (side) => {
    const sx = side === 'L' ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.155, -0.03, 0);
    hips.add(hip);
    addPart(hip, new THREE.CylinderGeometry(0.12, 0.152, 0.46, 7), blueMat, [0, -0.225, 0], [0, 0, 0], [1, 1, 0.95], { ghostCore: true, annotation: 'thigh' });
    addPart(hip, new THREE.BoxGeometry(0.03, 0.32, 0.24), blueDarkMat, [sx * 0.137, -0.22, 0], [0, 0, sx * -0.03], [1, 1, 1], { annotation: 'thigh-seam' });
    const knee = new THREE.Group();
    knee.position.set(0, -0.46, 0);
    hip.add(knee);
    addPart(knee, new THREE.IcosahedronGeometry(0.108, 0), blueMat, [0, 0.015, 0.028], [0, 0, 0], [0.95, 1, 1], { ghostCore: true, annotation: 'knee' });
    addPart(knee, new THREE.CylinderGeometry(0.086, 0.108, 0.24, 7), blueMat, [0, -0.11, 0], [0, 0, 0], [1, 1, 0.94], { ghostCore: true, annotation: 'shin' });
    // Red boot with V-cut cuff
    addPart(knee, new THREE.CylinderGeometry(0.115, 0.112, 0.055, 7), redMat, [0, -0.225, 0], [0, 0, 0], [1, 1, 0.96], { annotation: 'boot-cuff' });
    addPart(knee, new THREE.CylinderGeometry(0.09, 0.11, 0.22, 7), redMat, [0, -0.33, 0], [0, 0, 0], [1, 1, 0.94], { ghostCore: true, annotation: 'boot' });
    addPart(knee, new THREE.ConeGeometry(0.042, 0.09, 4), yellowMat, [0, -0.2, 0.102], [0.15, 0, 0], [1, 1, 0.5], { annotation: 'boot-trim' }).castShadow = false;
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.44, 0);
    knee.add(ankle);
    addPart(ankle, new THREE.IcosahedronGeometry(0.09, 0), redMat, [0, 0, 0], [0, 0, 0], [1, 0.9, 1], { ghostCore: true, annotation: 'ankle' });
    addPart(ankle, new THREE.BoxGeometry(0.17, 0.14, 0.35), redMat, [0, -0.02, 0.085], [0, 0, 0], [1, 1, 1], { ghostCore: true, annotation: 'boot-foot' });
    addPart(ankle, new THREE.BoxGeometry(0.175, 0.085, 0.14), redDarkMat, [0, -0.045, 0.235], [0, 0, 0], [1, 1, 1], { ghostCore: true, annotation: 'boot-toe' });
    addPart(ankle, new THREE.BoxGeometry(0.18, 0.035, 0.11), yellowMat, [0, 0.04, 0.06], [0, 0, 0], [1, 1, 1], { annotation: 'boot-trim' });
    return { hip, knee, ankle };
  };
  const legL = buildLeg('L');
  const legR = buildLeg('R');

  // --- Rigged cape --------------------------------------------------------
  const capeRoot = new THREE.Group();
  capeRoot.position.set(0, 0.48, -0.168);
  torso.add(capeRoot);
  const capeSegments = [];
  const segSpecs = [
    { top: 0.66, bot: 0.7, len: 0.34, notch: 0, mat: capeMat },
    { top: 0.7, bot: 0.76, len: 0.36, notch: 0, mat: capeMat },
    { top: 0.76, bot: 0.82, len: 0.38, notch: 0, mat: capeMat },
    { top: 0.82, bot: 0.84, len: 0.34, notch: 0.05, mat: capeInnerMat },
  ];
  let parent = capeRoot;
  segSpecs.forEach((spec, i) => {
    const seg = new THREE.Group();
    if (i > 0) seg.position.set(0, -segSpecs[i - 1].len * 0.96, 0);
    parent.add(seg);
    const mesh = new THREE.Mesh(trapezoidGeometry(spec.top, spec.bot, spec.len, spec.notch), spec.mat);
    mesh.castShadow = true;
    mesh.userData.annotation = `cape-${i + 1}`;
    mesh.userData.ghostCore = i < 2;
    seg.add(mesh);
    seg.rotation.x = i === 0 ? 0.16 : 0.09;
    capeSegments.push({ group: seg, mesh, baseRot: seg.rotation.x, index: i });
    parent = seg;
  });

  // --- Joints & anchors ---------------------------------------------------
  const joints = {
    torso, head,
    shoulderL: armL.shoulder, elbowL: armL.elbow, wristL: armL.wrist,
    shoulderR: armR.shoulder, elbowR: armR.elbow, wristR: armR.wrist,
    hipL: legL.hip, kneeL: legL.knee, ankleL: legL.ankle,
    hipR: legR.hip, kneeR: legR.knee, ankleR: legR.ankle,
  };

  const anchor = (par, x, y, z) => {
    const a = new THREE.Object3D();
    a.position.set(x, y, z);
    par.add(a);
    return a;
  };
  const anchors = {
    back: anchor(torso, 0, 0.36, -0.3),
    chest: anchor(torso, 0, 0.34, 0.29),
    head: anchor(head, 0, 0.36, 0),
    elbowL: anchor(armL.elbow, 0, -0.02, -0.03),
    elbowR: anchor(armR.elbow, 0, -0.02, -0.03),
    heelL: anchor(legL.ankle, 0, -0.04, -0.12),
    heelR: anchor(legR.ankle, 0, -0.04, -0.12),
    fistL: anchor(armL.wrist, 0, -0.09, 0.03),
    fistR: anchor(armR.wrist, 0, -0.09, 0.03),
    kneeL: anchor(legL.knee, 0, 0, 0.1),
    kneeR: anchor(legR.knee, 0, 0, 0.1),
    eyeL: anchor(head, 0.062, 0.176, 0.18),
    eyeR: anchor(head, -0.062, 0.176, 0.18),
    mouth: anchor(head, 0, 0.082, 0.17),
    capeRoot: anchor(torso, 0, 0.48, -0.19),
    capeMid: anchor(capeSegments[2].group, 0, -0.18, 0),
  };

  root.traverse((o) => {
    if (o.isMesh) {
      const ann = o.userData.annotation;
      if (ann) o.name = `Superman_${ann}`;
    }
  });
  root.userData.annotations = SUPERMAN_ANNOTATIONS;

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
      m.blending = active ? THREE.NormalBlending : b.blending;
      if (m.emissive) {
        if (active) { m.emissive.setHex(0x2fe8c8); m.emissiveIntensity = Math.max(b.emissiveIntensity, 0.85); }
        else { m.emissive.setHex(b.emissive ?? 0x000000); m.emissiveIntensity = b.emissiveIntensity; }
      }
      m.needsUpdate = true;
    }
    rig.traverse((o) => { if (o.isMesh) o.castShadow = !active; });
  }

  function animateCape(t, speed = 0, flight = false, altitude = 0) {
    const wind = (flight ? 0.55 : 0.16) + Math.min(0.45, speed * 0.022) + Math.min(0.25, altitude * 0.015);
    for (const seg of capeSegments) {
      const phase = t * (3.2 + speed * 0.38 + (flight ? 3.4 : 0)) - seg.index * 0.85;
      const flutter = Math.sin(phase) * (0.055 + Math.min(0.11, speed * 0.007) + (flight ? 0.05 : 0));
      const wave = Math.sin(phase * 1.37 + seg.index) * 0.025;
      seg.group.rotation.x = lerpAngle(seg.baseRot + wind * (seg.index === 0 ? 0.84 : 0.52) + flutter, 0, 0);
      seg.group.rotation.z = wave + Math.sin(t * 1.9 + seg.index * 0.7) * 0.018;
    }
  }
  function lerpAngle(a, _b, _t) { return a; }
  function resetCape() {
    for (const seg of capeSegments) {
      seg.group.rotation.x = seg.baseRot;
      seg.group.rotation.z = 0;
    }
  }

  function dispose() {
    root.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); });
    materials.forEach((m) => m.dispose());
    shieldTex.dispose();
  }

  return {
    id: 'superman',
    root, rig, hips, torso, head, joints, anchors, materials, cape: { root: capeRoot, segments: capeSegments },
    annotations: SUPERMAN_ANNOTATIONS,
    setGhostMode, animateCape, resetCape, dispose,
    get ghostActive() { return ghostActive; },
  };
}

/** Build the correct rig for a character id. */
export function createHero(characterId = 'flash') {
  return characterId === 'superman' ? createSuperman() : createSpeedster();
}

/** Shared disposal helper for any hero rig. */
export function disposeHero(character) {
  if (!character) return;
  if (typeof character.dispose === 'function') {
    character.dispose();
    return;
  }
  character.root?.traverse((o) => { if (o.isMesh) o.geometry?.dispose(); });
  (character.materials || []).forEach((m) => m.dispose());
}
