import * as THREE from 'three';

/**
 * dummy.js — Rigged low-poly training android ("boneco de pancadas").
 *
 * States: idle → knockback (ballistic tumble) → down (lying, settling) →
 * respawning (fade out + soft reset to spawn pad) → idle.
 * While idle, impacts feed two under-damped springs (X/Z) that rock the whole
 * droid back based on the incoming direction and wobble back to center.
 * Its update is driven by the world clock, so Time Stop freezes it completely.
 */

const UP = new THREE.Vector3(0, 1, 0);
const BOUND = 36.5;

function buildDummyMesh() {
  const pivot = new THREE.Group();
  const mats = {
    armor: new THREE.MeshStandardMaterial({ color: 0xe4eaf4, roughness: 0.42, metalness: 0.38, flatShading: true }),
    accent: new THREE.MeshStandardMaterial({ color: 0xff7a2d, roughness: 0.45, metalness: 0.3, flatShading: true, emissive: 0x421300, emissiveIntensity: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x19223a, roughness: 0.5, metalness: 0.55, flatShading: true }),
    ring: new THREE.MeshStandardMaterial({ color: 0xf7f9ff, roughness: 0.35, metalness: 0.25, flatShading: true, emissive: 0x222a3a, emissiveIntensity: 0.15 }),
    visor: new THREE.MeshBasicMaterial({ color: 0x62ecff, toneMapped: false }),
    antenna: new THREE.MeshBasicMaterial({ color: 0xff5a3c, toneMapped: false }),
  };
  const flashMats = ['armor', 'accent', 'dark', 'ring'].map((k) => mats[k]);
  flashMats.forEach((m) => {
    m.userData.baseEmissive = m.emissive.getHex();
    m.userData.baseIntensity = m.emissiveIntensity;
  });

  const add = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    m.castShadow = true;
    parent.add(m);
    return m;
  };

  // hips & pelvis
  const hips = new THREE.Group();
  hips.position.set(0, 1.0, 0);
  pivot.add(hips);
  add(hips, new THREE.CylinderGeometry(0.27, 0.29, 0.24, 8), mats.dark, [0, -0.02, 0], [0, 0, 0], [1, 1, 0.78]);
  add(hips, new THREE.BoxGeometry(0.5, 0.13, 0.34), mats.accent, [0, 0.075, 0], [0, 0, 0], [1, 1, 0.9]);

  // torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.12, 0);
  hips.add(torso);
  add(torso, new THREE.CylinderGeometry(0.26, 0.22, 0.28, 8), mats.dark, [0, 0.1, 0], [0, 0, 0], [1, 1, 0.76]);
  add(torso, new THREE.CylinderGeometry(0.36, 0.27, 0.46, 8), mats.armor, [0, 0.34, 0], [0, 0, 0], [1, 1, 0.72]);
  add(torso, new THREE.BoxGeometry(0.64, 0.13, 0.36), mats.accent, [0, 0.49, 0], [0, 0, 0], [1, 1, 0.95]);
  add(torso, new THREE.CylinderGeometry(0.14, 0.18, 0.1, 8), mats.dark, [0, 0.585, 0], [0, 0, 0], [1, 1, 0.86]);

  // bullseye target on the chest
  add(torso, new THREE.CylinderGeometry(0.185, 0.185, 0.035, 22), mats.accent, [0, 0.36, 0.245], [Math.PI / 2, 0, 0]);
  add(torso, new THREE.CylinderGeometry(0.125, 0.125, 0.03, 22), mats.ring, [0, 0.36, 0.267], [Math.PI / 2, 0, 0]);
  add(torso, new THREE.CylinderGeometry(0.06, 0.06, 0.028, 18), mats.accent, [0, 0.36, 0.286], [Math.PI / 2, 0, 0]);
  // Rear target plate
  add(torso, new THREE.CylinderGeometry(0.14, 0.14, 0.03, 18), mats.accent, [0, 0.36, -0.247], [Math.PI / 2, 0, 0]);
  add(torso, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 18), mats.ring, [0, 0.36, -0.266], [Math.PI / 2, 0, 0]);

  // head
  const head = new THREE.Group();
  head.position.set(0, 0.58, 0);
  torso.add(head);
  add(head, new THREE.CylinderGeometry(0.18, 0.2, 0.32, 8), mats.armor, [0, 0.18, 0], [0, 0, 0], [1, 1, 0.9]);
  add(head, new THREE.CylinderGeometry(0.19, 0.2, 0.07, 8), mats.accent, [0, 0.355, 0], [0, 0, 0], [1, 1, 0.92]);
  add(head, new THREE.BoxGeometry(0.265, 0.09, 0.06), mats.visor, [0, 0.2, 0.155], [-0.06, 0, 0]);
  add(head, new THREE.BoxGeometry(0.065, 0.2, 0.3), mats.accent, [0, 0.41, -0.02]);
  const antenna = add(head, new THREE.CylinderGeometry(0.018, 0.018, 0.3, 5), mats.dark, [0.13, 0.5, -0.02]);
  antenna.castShadow = false;
  add(head, new THREE.SphereGeometry(0.045, 6, 5), mats.antenna, [0.13, 0.66, -0.02]);

  // arms
  const buildArm = (side) => {
    const sx = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.41, 0.45, 0);
    torso.add(shoulder);
    add(shoulder, new THREE.IcosahedronGeometry(0.16, 0), mats.accent, [sx * 0.03, 0.02, 0], [0, 0, 0], [1.08, 0.95, 1]);
    add(shoulder, new THREE.CylinderGeometry(0.088, 0.1, 0.29, 7), mats.dark, [0, -0.17, 0]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.31, 0);
    shoulder.add(elbow);
    add(elbow, new THREE.IcosahedronGeometry(0.095, 0), mats.dark);
    add(elbow, new THREE.CylinderGeometry(0.086, 0.11, 0.28, 7), mats.armor, [0, -0.15, 0]);
    add(elbow, new THREE.BoxGeometry(0.13, 0.08, 0.15), mats.accent, [0, -0.03, 0.02]);
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.31, 0);
    elbow.add(wrist);
    add(wrist, new THREE.IcosahedronGeometry(0.14, 1), mats.accent, [0, -0.07, 0], [0, 0, 0], [0.92, 1.05, 1]);
    return { shoulder, elbow, wrist };
  };
  const armL = buildArm('L');
  const armR = buildArm('R');

  // legs
  const buildLeg = (side) => {
    const sx = side === 'L' ? 1 : -1;
    const hip = new THREE.Group();
    hip.position.set(sx * 0.165, -0.03, 0);
    hips.add(hip);
    add(hip, new THREE.CylinderGeometry(0.11, 0.135, 0.43, 7), mats.armor, [0, -0.215, 0], [0, 0, 0], [1, 1, 0.95]);
    add(hip, new THREE.BoxGeometry(0.06, 0.28, 0.2), mats.accent, [sx * 0.105, -0.2, 0]);
    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);
    add(knee, new THREE.IcosahedronGeometry(0.11, 0), mats.accent, [0, 0.015, 0.02], [0, 0, 0], [0.95, 1, 1.05]);
    add(knee, new THREE.CylinderGeometry(0.085, 0.115, 0.4, 7), mats.dark, [0, -0.2, 0]);
    add(knee, new THREE.BoxGeometry(0.12, 0.18, 0.05), mats.armor, [0, -0.2, 0.075]);
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.4, 0);
    knee.add(ankle);
    add(ankle, new THREE.IcosahedronGeometry(0.09, 0), mats.dark);
    add(ankle, new THREE.BoxGeometry(0.19, 0.15, 0.36), mats.accent, [0, -0.025, 0.085]);
    add(ankle, new THREE.BoxGeometry(0.2, 0.085, 0.15), mats.dark, [0, -0.055, 0.23]);
    return { hip, knee, ankle };
  };
  const legL = buildLeg('L');
  const legR = buildLeg('R');

  return {
    pivot, mats, flashMats,
    joints: {
      torso, head,
      shoulderL: armL.shoulder, elbowL: armL.elbow, wristL: armL.wrist,
      shoulderR: armR.shoulder, elbowR: armR.elbow, wristR: armR.wrist,
      hipL: legL.hip, kneeL: legL.knee, ankleL: legL.ankle,
      hipR: legR.hip, kneeR: legR.knee, ankleR: legR.ankle,
    },
  };
}

function buildIceShell() {
  const group = new THREE.Group();
  group.name = 'FreezeShell';
  const mat = new THREE.MeshStandardMaterial({
    color: 0xa9e8ff, roughness: 0.1, metalness: 0.16, flatShading: true,
    transparent: true, opacity: 0.56, emissive: 0x3b9fe0, emissiveIntensity: 0.6,
    depthWrite: false, side: THREE.DoubleSide,
  });
  const add = (geo, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 3;
    group.add(m);
    return m;
  };
  // Central faceted slab encasing torso and legs.
  add(new THREE.IcosahedronGeometry(0.72, 0), [0, 0.08, 0], [0.12, 0.3, 0.05], [0.66, 1.28, 0.58]);
  add(new THREE.IcosahedronGeometry(0.64, 0), [0, 0.66, 0], [0.2, 0.5, -0.1], [0.62, 0.86, 0.62]);
  add(new THREE.IcosahedronGeometry(0.46, 0), [0, 1.16, 0], [0.1, 0.9, 0.15], [0.7, 0.72, 0.62]);
  // Jagged outward spikes around the body.
  const spikeGeo = new THREE.ConeGeometry(0.17, 1.05, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (i % 2) * 0.28;
    const r = 0.5 + (i % 3) * 0.06;
    const h = -0.38 + (i % 4) * 0.38;
    const lean = 0.72 + (i % 2) * 0.2;
    add(spikeGeo, [Math.cos(a) * r, h, Math.sin(a) * r], [Math.sin(a) * lean, 0, -Math.cos(a) * lean], [1, 0.78 + (i % 3) * 0.18, 1]);
  }
  // Ground frost ring.
  const ringGeo = new THREE.RingGeometry(0.62, 1.12, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xbff3ff, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.08;
  ring.visible = false;
  group.visible = false;
  return { group, ring, mat, ringMat };
}

export class Dummy {
  /**
   * @param {object} opts
   * @param {THREE.Scene} opts.scene
   * @param {THREE.Vector3} opts.spawn
   * @param {number} opts.index
   * @param {object} opts.game reference for callbacks (sound/effects)
   */
  constructor({ scene, spawn, index, game }) {
    this.scene = scene;
    this.spawn = spawn.clone();
    this.index = index;
    this.game = game;
    this.maxHp = 500;
    this.hp = this.maxHp;

    this.root = new THREE.Group();
    this.root.name = `TrainingDroid_${index}`;
    this.root.position.copy(spawn);
    const built = buildDummyMesh();
    this.pivot = built.pivot;
    this.joints = built.joints;
    this.mats = built.mats;
    this.flashMats = built.flashMats;
    this.root.add(this.pivot);
    const iceBuilt = buildIceShell();
    this.ice = iceBuilt.group;
    this.ice.position.y = 1.02;
    this.iceRing = iceBuilt.ring;
    this.iceMat = iceBuilt.mat;
    this.iceRingMat = iceBuilt.ringMat;
    this.root.add(this.ice);
    this.root.add(this.iceRing);
    scene.add(this.root);

    // Freezing Breath state: freezeClock counts down on the world clock.
    this.freezeClock = 0;
    this.freezeDuration = 0;
    this.freezePop = 0;
    this.freezeYaw = 0;

    this.pos = spawn.clone(); // ground-plane position (y unused)
    this.airY = 0;
    this.vel = new THREE.Vector3();
    this.angularVel = new THREE.Vector3();
    this.state = 'idle';
    this.phase = index * 1.71;
    this.heading = 0;
    this.root.rotation.y = 0;

    // Hit-react springs (X/Z tilt around the feet).
    this.springX = 0; this.springZ = 0;
    this.springVX = 0; this.springVZ = 0;

    this.hitFlash = 0;
    this.knockout = false;
    this.downClock = 0;
    this.respawnClock = 0;
    this.teleported = false;
    this.downEndQuat = new THREE.Quaternion();
    this.startLyingQuat = new THREE.Quaternion();
    this._tmpQ = new THREE.Quaternion();
    this._tmpE = new THREE.Euler();
    this._tmpV = new THREE.Vector3();
    this._downTargetSet = false;
  }

  get position() { return this.pos; }

  isTargetable() {
    return this.state === 'idle' && this.hp > 0;
  }

  isFrozen() { return this.freezeClock > 0; }

  /** Encases an idle droid in ice. Returns true if this was a fresh freeze. */
  applyFreeze(duration = 7.0) {
    if (!this.isTargetable()) return false;
    const fresh = this.freezeClock <= 0;
    this.freezeClock = Math.max(this.freezeClock, duration);
    this.freezeDuration = Math.max(this.freezeDuration, duration);
    if (fresh) {
      this.freezePop = 1;
      this.ice.visible = true;
      this.iceRing.visible = true;
      this.ice.scale.setScalar(1.22);
      this.springVX *= 0.2;
      this.springVZ *= 0.2;
    }
    return fresh;
  }

  _hideIce() {
    this.freezeClock = 0;
    this.freezeDuration = 0;
    this.freezePop = 0;
    if (this.ice) this.ice.visible = false;
    if (this.iceRing) this.iceRing.visible = false;
  }

  /** Cleanly shatters the ice, optionally notifying the game for VFX. */
  clearFreeze(notify = true) {
    const wasFrozen = this.freezeClock > 0 || (this.ice && this.ice.visible);
    this._hideIce();
    if (wasFrozen && notify) this.game?.onDummyThaw?.(this);
  }

  _updateIce(dt, time) {
    if (!this.ice || !this.ice.visible) return;
    if (this.freezePop > 0) {
      this.freezePop = Math.max(0, this.freezePop - dt * 4.2);
      const s = 1 + this.freezePop * 0.22;
      this.ice.scale.setScalar(s);
    } else {
      this.ice.scale.setScalar(1);
    }
    this.iceMat.opacity = 0.5 + 0.07 * Math.sin(time * 5.2);
    this.iceMat.emissiveIntensity = 0.52 + 0.16 * Math.sin(time * 4.1 + 0.8);
    this.iceRingMat.opacity = 0.48 + 0.14 * Math.sin(time * 3.4);
    this.iceRing.rotation.y += dt * 0.55;
    const ringS = 1 + 0.06 * Math.sin(time * 4.6);
    this.iceRing.scale.setScalar(ringS);
  }

  /** World-space aim point around chest height. */
  getTargetPoint(out = new THREE.Vector3()) {
    return out.set(this.pos.x, this.airY + 1.38, this.pos.z);
  }

  /** Called by the game for every damage event. Returns true if launched. */
  takeHit(amount, opts = {}) {
    if (!this.isTargetable()) return { accepted: false, launched: false, killed: false };
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.14;

    const dir = this._tmpV;
    if (opts.dir) dir.copy(opts.dir);
    else if (opts.source) dir.set(this.pos.x - opts.source.x, 0, this.pos.z - opts.source.z);
    else dir.set(0, 0, 1);
    dir.y = 0;
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    dir.normalize();

    // Convert push direction to dummy-local coordinates for spring impulses.
    const c = Math.cos(this.heading), s = Math.sin(this.heading);
    const lx = dir.x * c - dir.z * s;
    const lz = dir.x * s + dir.z * c;
    const impulse = (opts.stagger ?? (1.35 + Math.min(4.8, amount * 0.045)));

    // Frozen droids are locked in ice: they still take damage and crack, but
    // cannot be launched until the ice thaws or the hit KOs them.
    if (this.freezeClock > 0) {
      if (this.hp <= 0) {
        this.clearFreeze(false);
      } else {
        this.springVX += -lz * impulse * 0.22;
        this.springVZ += lx * impulse * 0.22;
        this.freezePop = Math.max(this.freezePop, 0.35);
        return { accepted: true, launched: false, killed: false, frozen: true };
      }
    }

    this.springVX += -lz * impulse;
    this.springVZ += lx * impulse;

    const shouldLaunch = !!opts.knockback || this.hp <= 0;
    if (shouldLaunch) {
      const forced = opts.knockback && !opts.forceKnockback && this.hp > 0;
      const force = opts.force ?? (this.hp <= 0 ? 10.5 : 8.5);
      const upward = opts.upward ?? (this.hp <= 0 ? 9.0 : 7.4);
      this.launch(dir, force, upward, this.hp <= 0);
      this.knockout = this.knockout || this.hp <= 0;
      return { accepted: true, launched: true, killed: this.hp <= 0, forced };
    }
    return { accepted: true, launched: false, killed: false };
  }

  launch(dir, force = 9, upward = 8, ko = false) {
    if (this.state !== 'idle') return;
    this._hideIce();
    this.pivot.quaternion.setFromEuler(this._tmpE.set(this.springX, 0, this.springZ));
    this.state = 'knockback';
    this.airY = Math.max(this.airY, 0.03);
    this.vel.set(dir.x * force, upward, dir.z * force);
    const tumble = 5.2 + Math.random() * 4.2;
    const spinYaw = (Math.random() - 0.5) * 6;
    this.angularVel.set(
      -dir.z * tumble + (Math.random() - 0.5) * 2.5,
      spinYaw,
      dir.x * tumble + (Math.random() - 0.5) * 2.5,
    );
    this.downClock = 0;
    this._downTargetSet = false;
    this.knockout = ko;
  }

  /** Vacuum Tornado suction (idle targets only). */
  pullToward(point, strength, dt) {
    if (this.state !== 'idle' || this.freezeClock > 0) return;
    const dx = point.x - this.pos.x;
    const dz = point.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 2.4 || d > 11) return;
    const move = Math.min(strength * dt, (d - 2.4) * 0.5);
    this.pos.x += (dx / d) * move;
    this.pos.z += (dz / d) * move;
    this.root.position.x = this.pos.x;
    this.root.position.z = this.pos.z;
  }

  _setFlash(k) {
    for (const m of this.flashMats) {
      if (k > 0) {
        m.emissive.setHex(0xfff1b8);
        m.emissiveIntensity = 1.45;
      } else {
        m.emissive.setHex(m.userData.baseEmissive);
        m.emissiveIntensity = m.userData.baseIntensity;
      }
    }
  }

  _applyIdlePose(t) {
    const j = this.joints;
    const breath = Math.sin(t * 1.7 + this.phase);
    const sway = Math.sin(t * 0.9 + this.phase * 1.3);
    j.torso.rotation.x = 0.06 + breath * 0.025;
    j.torso.rotation.y = sway * 0.14;
    j.torso.rotation.z = Math.sin(t * 1.1 + this.phase) * 0.025;
    j.head.rotation.x = -0.04 + breath * 0.03;
    j.head.rotation.y = Math.sin(t * 0.7 + this.phase * 2) * 0.2;
    j.shoulderL.x = -0.62 + breath * 0.06; j.shoulderL.z = 0.32; j.shoulderL.y = 0.1;
    j.elbowL.x = -1.22 - breath * 0.08; j.wristL.x = 0.05;
    j.shoulderR.x = -0.62 + breath * 0.06; j.shoulderR.z = -0.32; j.shoulderR.y = -0.1;
    j.elbowR.x = -1.22 - breath * 0.08; j.wristR.x = 0.05;
    j.hipL.x = -0.14; j.hipL.z = 0.07; j.kneeL.x = 0.26; j.ankleL.x = -0.13;
    j.hipR.x = -0.14; j.hipR.z = -0.07; j.kneeR.x = 0.26; j.ankleR.x = -0.13;
  }

  _applyFlailPose(t) {
    const j = this.joints;
    const w = Math.sin(t * 17 + this.phase);
    j.torso.rotation.x = -0.15 + w * 0.08;
    j.torso.rotation.y = 0; j.torso.rotation.z = 0;
    j.head.rotation.x = -0.2 + w * 0.1;
    j.shoulderL.x = -1.4 + w * 0.4; j.shoulderL.z = 1.15; j.elbowL.x = -0.5 + w * 0.25;
    j.shoulderR.x = -1.2 - w * 0.4; j.shoulderR.z = -1.25; j.elbowR.x = -0.45 - w * 0.25;
    j.hipL.x = -0.55 + w * 0.25; j.hipL.z = 0.15; j.kneeL.x = 0.85;
    j.hipR.x = -0.3 - w * 0.25; j.hipR.z = -0.15; j.kneeR.x = 0.65;
  }

  _applyDownPose(t) {
    const j = this.joints;
    j.torso.rotation.x = 0.02; j.torso.rotation.y = 0; j.torso.rotation.z = 0;
    j.head.rotation.x = 0; j.head.rotation.y = 0;
    j.shoulderL.x = -0.25; j.shoulderL.z = 0.95; j.elbowL.x = -0.4;
    j.shoulderR.x = -0.3; j.shoulderR.z = -0.8; j.elbowR.x = -0.5;
    j.hipL.x = -0.12; j.hipL.z = 0.18; j.kneeL.x = 0.24;
    j.hipR.x = -0.05; j.hipR.z = -0.12; j.kneeR.x = 0.18;
  }

  reset() {
    this.pos.copy(this.spawn);
    this.airY = 0;
    this.root.position.copy(this.spawn);
    this.vel.set(0, 0, 0);
    this.angularVel.set(0, 0, 0);
    this.state = 'idle';
    this.hp = this.maxHp;
    this.hitFlash = 0;
    this.springX = this.springZ = this.springVX = this.springVZ = 0;
    this.knockout = false;
    this.freezeClock = 0;
    this.freezeDuration = 0;
    this.freezePop = 0;
    this._hideIce();
    this.pivot.quaternion.identity();
    this.pivot.scale.setScalar(1);
    this.root.rotation.y = this.heading;
    this._setFlash(0);
    this.root.visible = true;
  }

  /**
   * @param {number} dt world delta (0 while time is frozen)
   * @param {number} time world time
   * @param {THREE.Vector3} playerPos
   */
  update(dt, time, playerPos) {
    if (dt <= 0) return;
    const j = this.joints;
    const c = Math.cos(this.heading), s = Math.sin(this.heading);

    // Hit flash decay
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      if (this.hitFlash <= 0) { this.hitFlash = 0; this._setFlash(0); }
    }

    if (this.state === 'idle') {
      // Frozen targets stay locked in place and count down the 7s freeze.
      if (this.freezeClock > 0) {
        this.freezeClock = Math.max(0, this.freezeClock - dt);
        this._updateIce(dt, time);
        this.root.position.set(this.pos.x, 0, this.pos.z);
        this.airY = 0;
        if (this.freezeClock <= 0) this.clearFreeze(true);
        return;
      }

      // Face the speedster slowly.
      const targetYaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
      let diff = targetYaw - this.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.heading += diff * Math.min(1, dt * 2.6);
      this.root.rotation.y = this.heading;

      // Under-damped spring physics for hit reactions.
      const K = 125, C = 7.2;
      this.springVX += (-K * this.springX - C * this.springVX) * dt;
      this.springVZ += (-K * this.springZ - C * this.springVZ) * dt;
      this.springX = THREE.MathUtils.clamp(this.springX + this.springVX * dt, -0.8, 0.8);
      this.springZ = THREE.MathUtils.clamp(this.springZ + this.springVZ * dt, -0.8, 0.8);
      this.pivot.quaternion.setFromEuler(this._tmpE.set(this.springX, 0, this.springZ, 'XYZ'));
      this.pivot.scale.setScalar(1);
      this.airY = 0;
      this.root.position.set(this.pos.x, 0, this.pos.z);
      this._applyIdlePose(time);
      return;
    }

    if (this.state === 'knockback') {
      // Ballistic tumble + spin.
      this.vel.y -= 24 * dt;
      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.airY += this.vel.y * dt;

      // Bounce off the arena boundary so droids remain inside the plaza.
      const len = Math.hypot(this.pos.x, this.pos.z);
      if (len > BOUND) {
        const nx = this.pos.x / len, nz = this.pos.z / len;
        this.pos.x = nx * BOUND; this.pos.z = nz * BOUND;
        const vn = this.vel.x * nx + this.vel.z * nz;
        if (vn > 0) { this.vel.x -= 1.55 * vn * nx; this.vel.z -= 1.55 * vn * nz; }
      }

      // Integrate rotation: dq = axis-angle(angularVel * dt) premultiplied.
      const w = this.angularVel;
      const wLen = w.length();
      if (wLen > 1e-4) {
        this._tmpQ.setFromAxisAngle(this._tmpV.copy(w).multiplyScalar(1 / wLen), wLen * dt);
        this.pivot.quaternion.premultiply(this._tmpQ).normalize();
      }
      this.root.rotation.y += (this.angularVel.y * 0.35) * dt;
      this.heading = this.root.rotation.y;

      if (this.airY <= 0) {
        this.airY = 0;
        if (this.vel.y < -4.4) {
          this.vel.y = -this.vel.y * 0.34;
          this.vel.x *= 0.72; this.vel.z *= 0.72;
          this.angularVel.multiplyScalar(0.62);
          this.game?.onDummyBounce?.(this);
        } else {
          this.vel.y = 0;
          const damp = Math.exp(-6.5 * dt);
          this.vel.x *= damp; this.vel.z *= damp;
          this.angularVel.x *= Math.exp(-5 * dt);
          this.angularVel.z *= Math.exp(-5 * dt);
          this.angularVel.y *= Math.exp(-5 * dt);
          if (Math.hypot(this.vel.x, this.vel.z) < 1.0) {
            this.state = 'down';
            this.downClock = 0;
            this._downTargetSet = false;
            this.vel.set(0, 0, 0);
            this.angularVel.set(0, 0, 0);
            this.heading = this.root.rotation.y;
          }
        }
      }
      this.root.position.set(this.pos.x, this.airY, this.pos.z);
      this._applyFlailPose(time);
      return;
    }

    if (this.state === 'down') {
      this.downClock += dt;
      // Gently settle onto the back.
      if (!this._downTargetSet) {
        this._downTargetSet = true;
        const yaw = this.heading;
        this.downEndQuat.setFromEuler(this._tmpE.set(-Math.PI * 0.47, yaw, (this.index % 2 ? 1 : -1) * 0.12, 'YXZ'));
      }
      this.pivot.quaternion.slerp(this.downEndQuat, 1 - Math.exp(-9 * dt));
      this.pivot.scale.setScalar(1);
      this.airY = 0;
      this.root.position.set(this.pos.x, 0, this.pos.z);
      this.root.rotation.y = 0;
      this._applyDownPose(time);
      if (this.downClock > 1.05) this._beginRespawn();
      return;
    }

    if (this.state === 'respawning') {
      this.respawnClock += dt;
      const TELEPORT_AT = 0.2, RESPAWN_DUR = 0.38;
      if (!this.teleported && this.respawnClock >= TELEPORT_AT) {
        this.teleported = true;
        this.pos.copy(this.spawn);
        this.root.position.set(this.spawn.x, 0, this.spawn.z);
        this.airY = 0;
        this.hp = this.maxHp;
        this.knockout = false;
        this.hitFlash = 0;
        this._setFlash(0);
        this.springX = this.springZ = this.springVX = this.springVZ = 0;
        this.pivot.quaternion.identity();
        this.root.rotation.y = this.heading;
        this.pivot.scale.setScalar(0.01);
        this.game?.onDummyRespawn?.(this, 'in');
      }
      if (!this.teleported) {
        const p = Math.min(1, this.respawnClock / TELEPORT_AT);
        this.pivot.scale.setScalar(Math.max(0.01, 1 - p));
      } else {
        const p = Math.min(1, (this.respawnClock - TELEPORT_AT) / RESPAWN_DUR);
        // easeOutBack
        const c1 = 1.70158, c3 = c1 + 1;
        const e = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
        this.pivot.scale.setScalar(Math.max(0.01, e));
        if (p >= 1) {
          this.state = 'idle';
          this.pivot.scale.setScalar(1);
          this.heading = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
          this.root.rotation.y = this.heading;
        }
      }
      return;
    }
  }

  _beginRespawn() {
    this.state = 'respawning';
    this.respawnClock = 0;
    this.teleported = false;
    this.game?.onDummyRespawn?.(this, 'out');
  }
}
