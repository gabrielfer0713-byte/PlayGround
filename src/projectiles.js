import * as THREE from 'three';
import { createLightningProjectileMesh } from './effects.js';

/**
 * projectiles.js — Lightning spear thrown by Power 2.
 *
 * The projectile runs on the WORLD clock: if Time Stop starts while it is
 * mid-flight it freezes in place (crackling, motionless) and resumes when
 * time restarts. It collides with target androids by closest-point distance
 * on its travel segment, so fast frames cannot tunnel through a target.
 */

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const _seg = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _closest = new THREE.Vector3();
const _tail = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

const SPEED = 42;
const MAX_LIFE = 1.9;
const HIT_RADIUS = 1.28;

export class LightningProjectile {
  constructor(game, owner, origin, direction) {
    this.game = game;
    this.owner = owner;
    this.effects = game.effects;
    this.pos = origin.clone();
    this.prev = origin.clone();
    this.dir = direction.clone().normalize();
    this.speed = SPEED;
    this.age = 0;
    this.alive = true;
    this.trailTimer = 0;
    this.jitterTimer = 0;
    this.spin = 0;

    this.visual = createLightningProjectileMesh(this.effects);
    this.visual.group.position.copy(this.pos);
    this.visual.group.quaternion.setFromUnitVectors(Z_AXIS, this.dir);
    game.scene.add(this.visual.group);
    this._spawnMuzzleFx(origin);
  }

  _spawnMuzzleFx(origin) {
    const e = this.effects;
    const back = _tmp.copy(this.dir).multiplyScalar(-1.3);
    e.spawnBurst({
      position: origin, count: 14, colors: [0xffe45c, 0xfffbe0, 0xffb62e],
      speed: 9, spread: 2.4, life: 0.32, size: 0.22, gravity: -4, clock: 'world',
      direction: this.dir, upBias: 0.3,
    });
    e.spawnShockwave({
      position: new THREE.Vector3(origin.x, 0.06, origin.z), radius: 2.4, duration: 0.3,
      color: 0xffd23f, color2: 0xfff6c8, clock: 'world', thickness: 0.18, glow: true,
    });
    e.spawnPointLight({ position: origin.clone(), color: 0xffd23f, intensity: 26, distance: 11, duration: 0.24, clock: 'world' });
    for (let i = 0; i < 3; i++) {
      const off = _tmp.copy(back).add(new THREE.Vector3(
        (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.2,
      ));
      e.spawnArc({
        from: origin.clone(), to: origin.clone().add(off), color: 0xffd23f, color2: 0xfffbe0,
        jitter: 0.2, segments: 5, duration: 0.16, opacity: 0.9, clock: 'world', halo: false, endGlow: false,
      });
    }
  }

  /** Move + collide. Called with worldDt, which is 0 while time is frozen. */
  update(dt) {
    if (!this.alive) return;
    if (dt <= 0) return; // frozen mid-air by Time Stop

    this.age += dt;
    if (this.age >= MAX_LIFE) {
      this._fizzle();
      return;
    }

    this.prev.copy(this.pos);
    this.pos.addScaledVector(this.dir, this.speed * dt);
    this.visual.group.position.copy(this.pos);

    // Slight roll of the core lightning cage.
    this.spin += dt * 9;
    this.visual.halo.rotation.z = this.spin * 0.35;
    this.visual.core.rotation.z = this.spin;
    this.visual.light.intensity = 13 + Math.sin(this.age * 52) * 4;

    // Ground / out-of-bounds impact.
    if (this.pos.y < 0.18) {
      this._fizzle(new THREE.Vector3(this.pos.x, 0.12, this.pos.z));
      return;
    }

    // Sweep against every targetable dummy along the traveled segment.
    _seg.subVectors(this.pos, this.prev);
    const segLenSq = Math.max(1e-6, _seg.lengthSq());
    for (const dummy of this.game.dummies) {
      if (!dummy.isTargetable()) continue;
      const target = dummy.getTargetPoint(new THREE.Vector3());
      _toTarget.subVectors(target, this.prev);
      const t = THREE.MathUtils.clamp(_toTarget.dot(_seg) / segLenSq, 0, 1);
      _closest.copy(this.prev).addScaledVector(_seg, t);
      if (_closest.distanceTo(target) < HIT_RADIUS) {
        this.game.onLightningHit(this, dummy, _closest.clone());
        this.destroy();
        return;
      }
    }

    // Trail arcs left behind the spear.
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = 0.024;
      this._spawnTrailArc();
    }
    // Re-jitter the crackling lines.
    this.jitterTimer -= dt;
    if (this.jitterTimer <= 0) {
      this.jitterTimer = 0.035;
      this._jitterLines();
    }
  }

  _spawnTrailArc() {
    const tail = _tail.copy(this.pos).addScaledVector(this.dir, -1.0);
    tail.x += (Math.random() - 0.5) * 0.3;
    tail.y += (Math.random() - 0.5) * 0.3;
    tail.z += (Math.random() - 0.5) * 0.3;
    for (let i = 0; i < 2; i++) {
      const to = new THREE.Vector3(
        tail.x + (Math.random() - 0.5) * 0.9,
        tail.y + (Math.random() - 0.5) * 0.9,
        tail.z + (Math.random() - 0.5) * 0.9,
      );
      this.effects.spawnArc({
        from: tail.clone(), to, color: 0xffc526, color2: 0xfffbe0,
        jitter: 0.3, segments: 5, duration: 0.2, opacity: 0.72, clock: 'world', halo: false, endGlow: false,
      });
    }
    this.effects.spawnBurst({
      position: tail, count: 2, colors: [0xffe45c, 0xffb63a], speed: 2.2, spread: 1.4,
      life: 0.28, size: 0.18, gravity: -2, clock: 'world', upBias: 0.2, direction: this.dir.clone().multiplyScalar(-0.4),
    });
  }

  _jitterLines() {
    const v = this.visual;
    v.lines.forEach(({ geo }, i) => {
      const arr = geo.attributes.position.array;
      const segs = arr.length / 3 - 1;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const env = Math.sin(t * Math.PI);
        const r = (0.34 - i * 0.07) * env;
        arr[s * 3] = (Math.random() * 2 - 1) * r;
        arr[s * 3 + 1] = (Math.random() * 2 - 1) * r;
        // Z stays constant to keep the bolt length stable.
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  _fizzle(groundPos = null) {
    if (!this.alive) return;
    const p = groundPos || this.pos;
    const e = this.effects;
    e.spawnBurst({
      position: p.clone(), count: 16, colors: [0xffe45c, 0xfff6c8, 0x59dcff],
      speed: 6, spread: 3.2, life: 0.4, size: 0.2, gravity: -8, clock: 'world', upBias: 0.5,
    });
    for (let i = 0; i < 4; i++) {
      const to = new THREE.Vector3(
        p.x + (Math.random() - 0.5) * 2.4, p.y + (Math.random() - 0.2) * 1.6, p.z + (Math.random() - 0.5) * 2.4,
      );
      e.spawnArc({
        from: p.clone(), to, color: 0xffd23f, color2: 0xfffbe0, jitter: 0.25, segments: 5,
        duration: 0.24, opacity: 0.8, clock: 'world', halo: false, endGlow: false,
      });
    }
    if (groundPos) {
      e.spawnShockwave({
        position: new THREE.Vector3(p.x, 0.07, p.z), radius: 2.2, duration: 0.32,
        color: 0xffd23f, color2: 0x5fe4ff, clock: 'world', thickness: 0.2, glow: true,
      });
      this.game.audio.thunderHit?.();
    }
    this.destroy();
  }

  /** Remove visuals; safe to call more than once. */
  destroy() {
    if (!this.alive) return;
    this.alive = false;
    this.game.scene.remove(this.visual.group);
    this.visual.dispose();
  }
}

export { _up as PROJECTILE_UP };
