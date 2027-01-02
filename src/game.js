import * as THREE from 'three';
import { buildWorld, DUMMY_SPAWNS } from './world.js';
import { Effects } from './effects.js';
import { Player } from './player.js';
import { Dummy } from './dummy.js';
import { LightningProjectile } from './projectiles.js';
import { t } from './i18n.js';
import { DEFAULT_CHARACTER, POWER_IDS, getCharacter } from './characters.js';

/**
 * game.js — Game orchestration for Volt Phantom.
 *
 * Owns the shared world simulation, combat resolution, scoring/combo system,
 * every power callback requested by Player/Dummy/Projectile, and the Time Stop
 * state machine:
 *
 *   timeStop.active  → worldDt = 0 (world, dummies, world-clock VFX and
 *                       projectiles all freeze), player keeps updating on the
 *                       real dt, and incoming damage is stored per target.
 *   endTimeStop()    → the stored damage of every target is released at once
 *                       as a single heavy impact.
 */

const TIME_STOP_DURATION = 10.0;
const COMBO_WINDOW = 2.9;
const PUNCH_REACH = 4.8;
const TORNADO_PULL_RADIUS = 11.5;
const TORNADO_EXPLOSION_RADIUS = 9.5;

export const POWER_COOLDOWNS = { p1: 1.65, p2: 1.9, p3: 7.2, p4: 13.5, ult: 27.0 };
const POWER_ACTION_DURATIONS = { p1: 1.04, p2: 0.84, p3: 2.6, ult: 0.66 };

const BEST_KEY = 'volt-phantom.best.v1';

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage disabled */ }
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

export class Game {
  constructor({ stage, audio, ui = null }) {
    this.stage = stage;
    this.scene = stage.scene;
    this.camera = stage.camera;
    this.audio = audio;
    this.ui = ui;
    this.input = null;
    this.paused = false;
    this.time = 0;          // real-time clock (always advances during play)
    this.worldTime = 0;     // world clock (frozen during Time Stop)

    // --- World, effects, hero and training droids
    this.effects = new Effects(this.scene);
    this.world = buildWorld(this.scene, stage.renderer);
    // Scene lights need to see layer 1 too (hero is rendered on layer 1 in freeze).
    this.scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });

    this.characterId = DEFAULT_CHARACTER;
    this.player = new Player(this, this.characterId);
    this.dummies = DUMMY_SPAWNS.map((spawn, index) => new Dummy({
      scene: this.scene, spawn, index, game: this,
    }));

    // --- Run state
    this.score = 0;
    this.best = loadBest();
    this.ko = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboWindow = COMBO_WINDOW;
    this._lastBestSave = 0;

    // --- Time Stop state
    this.timeStop = {
      active: false,
      timeLeft: 0,
      duration: TIME_STOP_DURATION,
      held: new Map(),   // Dummy -> { amount, hits, dir, source, knockback, force, upward, point }
      retained: 0,
      totalHits: 0,
    };

    this.projectiles = [];
    this._denyGate = new Map();

    // Place the camera immediately so the very first frame is composed.
    this.stage.resetCamera();
    this.stage.snapCamera(this.player.pos);
  }

  /** Player movement reads this each frame — a yaw where 0 looks toward +Z. */
  get cameraYaw() {
    return this.stage.yaw;
  }

  setPaused(paused) {
    if (this.paused === paused) return;
    this.paused = paused;
    this.audio.setPaused(paused);
    if (this.input) {
      this.input.setEnabled(!paused);
      this.input.reset();
    }
  }

  // ============================================================ character
  /** Set whether the jump control is currently held (used for Superman flight thrust). */
  setJumpHeld(held) {
    if (this.player) this.player.jumpHeld = !!held && !this.paused;
  }

  /** Held state of the dedicated run button. Sprint is never sticky. */
  setSprintHeld(held) {
    if (this.input) this.input.setRunHeld(!!held && !this.paused);
  }

  /** Held state of the flight climb/descend controls (keyboard E/Q or touch arrows). */
  setFlightHeld(dir, held) {
    if (!this.player) return;
    const down = !!held && !this.paused;
    if (dir === 'up') this.player.flightUpHeld = down;
    else if (dir === 'down') this.player.flightDownHeld = down;
  }

  /** True while Shift or the run button is held. */
  isSprintActive() {
    return !this.paused && !!this.input?.sprintActive;
  }

  /** Silently clear Time Stop without releasing held damage (used on hero swap/reset). */
  _clearTimeStopSilent() {
    const ts = this.timeStop;
    if (!ts.active) return;
    ts.active = false;
    ts.timeLeft = 0;
    ts.held.clear();
    ts.retained = 0;
    ts.totalHits = 0;
    document.body.classList.remove('time-frozen');
    this.audio.setTimeHum(false);
    this.audio.setTimeStopDuck(false);
  }

  /**
   * Swap the live hero. Flash stays the default; Superman is selectable and
   * locked roster entries are rejected with localized feedback.
   */
  setCharacter(id) {
    const next = getCharacter(id);
    if (!next || next.locked) {
      this.ui?.toast(t('char.locked.deny'), 'toast--info');
      this.audio.ui();
      return false;
    }
    if (next.id === this.player.characterId) {
      this.ui?.onCharacterChanged?.();
      return false;
    }

    // Clear transient arena state tied to the previous hero.
    this._clearTimeStopSilent();
    for (const proj of this.projectiles) {
      this.scene.remove(proj.visual.group);
      proj.visual.dispose();
      proj.alive = false;
    }
    this.projectiles.length = 0;
    this._denyGate.clear();

    if (!this.player.setCharacter(next.id)) return false;
    this.characterId = next.id;

    // Hero-swap flourish at the player's current position.
    const p = this.player.pos;
    const accent = next.accentRgb || '255, 210, 63';
    const accentHex = parseInt(String(next.accentRgb || '255,210,63').split(',').map((v) => Number(v.trim()).toString(16).padStart(2, '0')).join(''), 16);
    const color = Number.isFinite(accentHex) ? accentHex : 0xffd23f;
    this.effects.spawnShockwave({
      position: new THREE.Vector3(p.x, 0.07, p.z), radius: 4.6, duration: 0.5,
      color, color2: 0xffffff, clock: 'player', thickness: 0.2, glow: true, rings: 2,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(p.x, 1.1 + this.player.y, p.z), count: 34,
      colors: [color, 0xffffff, 0xffd23f], speed: 8.5, spread: 3.2,
      life: 0.6, size: 0.22, gravity: -3, clock: 'player', upBias: 0.7,
    });
    this.effects.spawnPointLight({
      position: new THREE.Vector3(p.x, 1.6 + this.player.y, p.z), color,
      intensity: 30, distance: 16, duration: 0.45, clock: 'player',
    });
    this.effects.spawnGhost({
      source: this.player.rig, filter: this.player.ghostCoreFilter, color,
      duration: 0.38, opacity: 0.5, clock: 'player', expand: 1.08,
    });

    this.audio.characterSwitch();
    this.ui?.onCharacterChanged?.();
    this.ui?.toast(`${t('toast.character')} · ${t(next.nameKey)}`, 'toast--hero');
    this.shake(0.16);
    return true;
  }

  /** Re-apply the selected hero's localized HUD/UI after a locale change. */
  refreshCharacterUI() {
    this.ui?.onCharacterChanged?.();
  }

  // ================================================================ main loop
  update(dt) {
    this.time += dt;

    // Time Stop timer runs on the player's real-time clock.
    if (this.timeStop.active) {
      this.timeStop.timeLeft -= dt;
      if (this.timeStop.timeLeft <= 0) {
        this.timeStop.timeLeft = 0;
        this.endTimeStop();
      }
    }
    const worldDt = this.timeStop.active ? 0 : dt;
    this.worldTime += worldDt;

    const moveInput = this.input
      ? this.input.sample(dt)
      : { x: 0, y: 0, intensity: 0, active: false };

    // The hero always moves on the real clock — even inside frozen time.
    this.player.update(dt, moveInput);

    // Lightning spears travel on the world clock (and hang frozen mid-air).
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.update(worldDt);
      if (!proj.alive) this.projectiles.splice(i, 1);
    }

    // Training droids + arena only advance while time is flowing.
    for (const dummy of this.dummies) {
      dummy.update(worldDt, this.worldTime, this.player.pos);
    }
    this.world.update(worldDt, this.worldTime);

    // Effects know both clocks: player-clock VFX keep animating during freeze.
    this.effects.update(dt, worldDt);

    // Combo decay.
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    // Smooth third-person camera.
    this.stage.updateCamera(dt, this.player.pos, this.player.y);
  }

  // ================================================================ targeting
  /** Closest target inside a forward cone (used by lightning aim + punch aim). */
  findAimTarget(player, maxDist, maxAngleDeg) {
    const fx = Math.sin(player.heading);
    const fz = Math.cos(player.heading);
    const cosLimit = Math.cos(THREE.MathUtils.degToRad(maxAngleDeg));
    let best = null;
    let bestScore = Infinity;
    for (const dummy of this.dummies) {
      if (!dummy.isTargetable()) continue;
      const dx = dummy.pos.x - player.pos.x;
      const dz = dummy.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxDist || dist < 1e-4) continue;
      const dot = (dx * fx + dz * fz) / dist;
      if (dot < cosLimit) continue;
      const score = dist + (1 - dot) * maxDist * 0.55;
      if (score < bestScore) {
        bestScore = score;
        best = dummy;
      }
    }
    return best;
  }

  _findPunchTarget(player) {
    const fx = Math.sin(player.heading);
    const fz = Math.cos(player.heading);
    let best = null;
    let bestScore = Infinity;
    for (const dummy of this.dummies) {
      if (!dummy.isTargetable()) continue;
      const dx = dummy.pos.x - player.pos.x;
      const dz = dummy.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > PUNCH_REACH || dist < 1e-4) continue;
      const dot = (dx * fx + dz * fz) / dist;
      if (dot < 0.18) continue; // ~80 degree forward arc
      const score = dist - dot * 1.4;
      if (score < bestScore) {
        bestScore = score;
        best = dummy;
      }
    }
    return best;
  }

  // =============================================================== damage & KO
  /**
   * Central damage entry point. While Time Stop is active the damage is NOT
   * applied to the target; it is booked into timeStop.held for release when
   * time resumes. Returns the dummy.takeHit result or a held marker.
   */
  applyHit(dummy, amount, opts = {}) {
    if (!dummy || !dummy.isTargetable()) return null;
    const rounded = Math.max(1, Math.round(amount));
    const ts = this.timeStop;

    if (ts.active) {
      let rec = ts.held.get(dummy);
      if (!rec) {
        rec = {
          amount: 0,
          hits: 0,
          dir: new THREE.Vector3(0, 0, 1),
          source: this.player.pos.clone(),
          knockback: false,
          force: 0,
          upward: 0,
          point: dummy.getTargetPoint(new THREE.Vector3()),
        };
        ts.held.set(dummy, rec);
      }
      rec.amount += rounded;
      rec.hits += 1;
      if (opts.dir) rec.dir.copy(opts.dir);
      rec.source.copy(this.player.pos);
      if (opts.point) rec.point.copy(opts.point);
      if (opts.knockback) {
        rec.knockback = true;
        rec.force = Math.max(rec.force, opts.force ?? 10.5);
        rec.upward = Math.max(rec.upward, opts.upward ?? 8.0);
      }
      ts.retained += rounded;
      ts.totalHits += 1;

      if (opts.float !== false) {
        const p = opts.point || dummy.getTargetPoint(new THREE.Vector3());
        this.spawnFloatAt(p, `+${rounded}`, 'float--retained', ` ${t('float.retained')}`);
      }
      return { accepted: true, held: true, launched: false, killed: false };
    }

    const res = dummy.takeHit(rounded, {
      dir: opts.dir,
      source: opts.source || this.player.pos,
      knockback: !!opts.knockback,
      force: opts.force,
      upward: opts.upward,
      forceKnockback: !!opts.forceKnockback,
      stagger: opts.stagger,
    });
    if (res?.accepted) {
      this.registerDamage(rounded, { hits: 1 }, dummy, res);
      if (opts.float !== false) {
        const p = opts.point || dummy.getTargetPoint(new THREE.Vector3());
        this.spawnFloatAt(p, `${rounded}`, opts.floatClass || '', '');
      }
      if (res.killed) this.onKO(dummy, opts.point);
    }
    return res;
  }

  registerDamage(amount, opts, dummy, res) {
    const hits = Math.max(1, opts?.hits || 1);
    this.combo = Math.min(99, this.combo + hits);
    this.comboTimer = this.comboWindow;
    const mult = 1 + Math.min(this.combo - 1, 30) * 0.05; // up to x2.5 multiplier
    this.score += Math.round(amount * mult);
    this.ui?.bumpCombo();
    if (this.score > this.best) {
      this.best = this.score;
      if (this.time - this._lastBestSave > 1.2) {
        this._lastBestSave = this.time;
        saveBest(this.best);
      }
    }
  }

  onKO(dummy, point = null) {
    this.ko += 1;
    const mult = 1 + Math.min(Math.max(0, this.combo - 1), 30) * 0.05;
    this.score += Math.round(250 * mult);
    if (this.score > this.best) this.best = this.score;

    const p = point ? point.clone() : dummy.getTargetPoint(new THREE.Vector3());
    this.audio.ko();
    this.shake(0.5);
    this.effects.spawnHitSpark({
      position: p, color: 0xffd23f, color2: 0xffffff, count: 24, power: 1.55,
      clock: 'world', light: true, ring: true,
    });
    this.effects.spawnShockwave({
      position: new THREE.Vector3(dummy.pos.x, 0.07, dummy.pos.z), radius: 5.0, duration: 0.55,
      color: 0xffc338, color2: 0x6fe6ff, clock: 'world', thickness: 0.2, glow: true, rings: 2,
    });
    this.spawnFloatAt(p.clone().add(new THREE.Vector3(0, 0.5, 0)), 'K.O.', 'float--impact', '');
    this.ui?.toast(t('toast.ko'), 'toast--impact');
    saveBest(this.best);
  }

  // ============================================================== player events
  handlePower(id) {
    if (this.paused) return;
    this.audio.unlock();
    if (id === 'jump') {
      const ok = this.player.tryJump();
      if (ok) this.ui?.markPressed('jump');
      else this.onPlayerDenied('jump', this.player.grounded ? 'locked' : 'air');
      return;
    }
    const ok = this.player.tryPower(id);
    if (ok) this.ui?.markPressed(id);
  }

  onPlayerDenied(id, reason) {
    this.ui?.denyPower(id);
    const now = performance.now() * 0.001;
    const key = `${id}:${reason}`;
    const last = this._denyGate.get(key) ?? -10;
    if (now - last < 0.65) return;
    this._denyGate.set(key, now);
    if (reason === 'cooldown') {
      this.ui?.toast(t('toast.cooldown'), 'toast--info');
    } else if (reason !== 'air') {
      this.ui?.toast(t('toast.locked'), 'toast--info');
    }
    this.audio.ui();
  }

  onBarragePulse(player, n, hand) {
    const clock = this._fxClock();
    const fist = this._anchorWorld(player, hand === 'R' ? 'fistR' : 'fistL', _v1);
    const target = this._findPunchTarget(player);
    const fx = Math.sin(player.heading);
    const fz = Math.cos(player.heading);

    if (target) {
      const point = target.getTargetPoint(new THREE.Vector3());
      point.x += (Math.random() - 0.5) * 0.34;
      point.y += (Math.random() - 0.5) * 0.48;
      point.z += (Math.random() - 0.5) * 0.34;
      const dir = _v2.set(target.pos.x - player.pos.x, 0, target.pos.z - player.pos.z);
      if (dir.lengthSq() < 1e-5) dir.set(fx, 0, fz);
      dir.normalize();
      const base = 13 + Math.floor(Math.random() * 5) + (n > 14 ? 3 : 0);
      const big = n % 5 === 4;

      this.applyHit(target, base, {
        dir: dir.clone(), point: point.clone(), stagger: 1.2 + Math.random() * 0.5,
        float: n % 2 === 1, floatClass: 'float--zap', kind: 'punch',
      });

      const reach = fist.distanceTo(point);
      if (reach > 1.25) {
        this.effects.spawnArc({
          from: fist.clone(), to: point.clone(), color: 0xffd23f, color2: 0xfff8cf,
          jitter: 0.16, segments: 5, duration: 0.14, opacity: 0.9, clock, halo: false, endGlow: true,
        });
      }
      this.effects.spawnHitSpark({
        position: point.clone(), color: 0xffd23f, color2: 0xfff8d2,
        count: big ? 13 : 7, power: big ? 0.95 : 0.6, clock, light: big, ring: big,
      });
      this.audio.punchHit(n, big);
      this.shake(big ? 0.16 : 0.055);
    } else {
      // Whiff: show the speedster's fist cutting the air with a static arc.
      const to = _v3.copy(fist).addScaledVector(_v2.set(fx, 0, fz), 1.1);
      to.x += (Math.random() - 0.5) * 0.5;
      to.y += (Math.random() - 0.5) * 0.45;
      to.z += (Math.random() - 0.5) * 0.5;
      this.effects.spawnArc({
        from: fist.clone(), to: to.clone(), color: 0xffe45c, color2: 0xfff6c8,
        jitter: 0.2, segments: 4, duration: 0.11, opacity: 0.7, clock, halo: false, endGlow: false,
      });
      this.effects.spawnBurst({
        position: to.clone(), count: 4, colors: [0xffd23f, 0xfff3b0], speed: 3.0, spread: 2.0,
        life: 0.22, size: 0.14, gravity: -6, clock, upBias: 0.25, direction: _v2.set(fx, 0, fz),
      });
      this.audio.punchTick(n);
    }
  }

  spawnLightningProjectile(player, origin, direction) {
    this.audio.thunderThrow();
    const proj = new LightningProjectile(this, player, origin, direction);
    this.projectiles.push(proj);
    this.shake(0.1);
  }

  onLightningHit(proj, dummy, point) {
    const clock = this._fxClock();
    const dir = proj.dir.clone();
    const hitPoint = point.clone();
    const center = new THREE.Vector3(dummy.pos.x, 0.06, dummy.pos.z);

    this.applyHit(dummy, 110, {
      dir, point: hitPoint.clone(), knockback: true, force: 11.5, upward: 8.0,
      stagger: 2.6, forceKnockback: true, floatClass: 'float--zap', kind: 'lightning',
    });

    // Thunder impact visuals.
    this.effects.spawnLightningPillar({
      position: new THREE.Vector3(dummy.pos.x, 0.1, dummy.pos.z), height: 11,
      color: 0xffe45c, color2: 0x5cd8ff, duration: 0.55, clock, radius: 0.42,
    });
    this.effects.spawnHitSpark({
      position: hitPoint.clone(), color: 0xffe45c, color2: 0xffffff, count: 26, power: 1.45,
      clock, light: true, ring: true,
    });
    this.effects.spawnShockwave({
      position: center, radius: 5.4, duration: 0.55, color: 0xffd23f, color2: 0x62e0ff,
      clock, thickness: 0.22, glow: true, rings: 2,
    });
    this.effects.spawnBurst({
      position: hitPoint.clone(), count: 26, colors: [0xffe45c, 0xfff8d0, 0x6fe6ff],
      speed: 11, spread: 4.5, life: 0.55, size: 0.24, gravity: -10, clock, upBias: 0.5,
    });
    this.effects.spawnPointLight({
      position: hitPoint.clone(), color: 0xffe45c, intensity: 40, distance: 18, duration: 0.35, clock,
    });
    this.audio.thunderHit();
    this.shake(0.36);
  }

  onTornadoPulse(player) {
    const clock = 'player';
    const center = new THREE.Vector3(player.pos.x, 0.08, player.pos.z);

    // Visible suction pulse around the funnel.
    this.effects.spawnShockwave({
      position: center, radius: 5.8, duration: 0.42, color: 0x62e6ff, color2: 0xffe066,
      clock, thickness: 0.1, glow: false, rings: 1, ease: 'out',
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(player.pos.x, 0.5, player.pos.z), count: 12,
      colors: [0x8ff4ff, 0xffe27a, 0xd7fbff], speed: 4.5, spread: 1.4,
      life: 0.48, size: 0.16, gravity: 2, clock, upBias: 1.1,
    });

    const frozen = this.timeStop.active;
    for (const dummy of this.dummies) {
      if (!dummy.isTargetable()) continue;
      const dx = dummy.pos.x - player.pos.x;
      const dz = dummy.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > TORNADO_PULL_RADIUS) continue;

      // Suction: frozen time cannot move targets, only living time can.
      if (!frozen) {
        dummy.pullToward(player.pos, 6.2, 0.32);
        // Clamp inside the arena boundary after being dragged.
        const len = Math.hypot(dummy.pos.x, dummy.pos.z);
        if (len > 35) { dummy.pos.x *= 35 / len; dummy.pos.z *= 35 / len; }
      }

      // Wind arcs streaming from the target into the vortex.
      const tp = dummy.getTargetPoint(new THREE.Vector3());
      const to = new THREE.Vector3(
        player.pos.x + (Math.random() - 0.5) * 1.2,
        0.5 + Math.random() * 2.6,
        player.pos.z + (Math.random() - 0.5) * 1.2,
      );
      this.effects.spawnArc({
        from: tp, to, color: 0x7fe9ff, color2: 0xffe27a, jitter: 0.3, segments: 6,
        duration: 0.28, opacity: 0.66, clock, halo: false, endGlow: false,
      });

      // Close-range wind shear chips away at targets caught by the vacuum.
      if (dist < 6.0) {
        this.applyHit(dummy, 5, {
          dir: new THREE.Vector3(-dx / Math.max(dist, 0.01), 0, -dz / Math.max(dist, 0.01)),
          point: tp.clone(), stagger: 0.35, float: false, kind: 'wind',
        });
      }
    }
  }

  onTornadoExplosion(player) {
    const clock = this._fxClock();
    const center = new THREE.Vector3(player.pos.x, 0.08, player.pos.z);

    this.effects.spawnShockwave({
      position: center, radius: TORNADO_EXPLOSION_RADIUS + 0.5, duration: 0.62,
      color: 0x6fe8ff, color2: 0xffe066, clock, thickness: 0.24, glow: true, rings: 2,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(player.pos.x, 1.0, player.pos.z), count: 54,
      colors: [0x9ff4ff, 0xffe27a, 0xffffff, 0x62d8ff], speed: 15, spread: 6.5,
      life: 0.72, size: 0.24, gravity: -4, drag: 0.95, clock, upBias: 0.35,
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.5;
      const from = new THREE.Vector3(player.pos.x, 0.25, player.pos.z);
      const to = new THREE.Vector3(
        player.pos.x + Math.cos(a) * (TORNADO_EXPLOSION_RADIUS + Math.random() * 1.5),
        0.4 + Math.random() * 3.2,
        player.pos.z + Math.sin(a) * (TORNADO_EXPLOSION_RADIUS + Math.random() * 1.5),
      );
      this.effects.spawnArc({
        from, to, color: 0x8ff2ff, color2: 0xfff0a0, jitter: 0.5, segments: 8,
        duration: 0.4, opacity: 0.85, clock, halo: true, endGlow: false,
      });
    }
    this.effects.spawnPointLight({
      position: new THREE.Vector3(player.pos.x, 2.4, player.pos.z), color: 0x8fefff,
      intensity: 46, distance: 24, duration: 0.5, clock,
    });
    this.audio.tornadoBurst();
    this.shake(0.68);

    for (const dummy of this.dummies) {
      if (!dummy.isTargetable()) continue;
      const dx = dummy.pos.x - player.pos.x;
      const dz = dummy.pos.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > TORNADO_EXPLOSION_RADIUS) continue;
      const dir = dist < 1e-3
        ? new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize()
        : new THREE.Vector3(dx / dist, 0, dz / dist);
      const point = dummy.getTargetPoint(new THREE.Vector3());
      this.applyHit(dummy, 74, {
        dir, point, knockback: true, force: 13.5, upward: 9.2,
        stagger: 3.2, forceKnockback: true, floatClass: 'float--impact', kind: 'tornado',
      });
    }
  }

  onUltimateCastStart(player) {
    // Anticipation ring while the speedster winds up the time-stop stomp.
    const clock = 'player';
    const center = new THREE.Vector3(player.pos.x, 0.08, player.pos.z);
    this.effects.spawnShockwave({
      position: center, radius: 4.2, duration: 0.45, color: 0x9fc6ff, color2: 0xffe27a,
      clock, thickness: 0.18, glow: true, rings: 1,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(player.pos.x, 1.1, player.pos.z), count: 22,
      colors: [0xcfe4ff, 0x7fb2ff, 0xffe27a], speed: 5.5, spread: 2.4,
      life: 0.5, size: 0.2, gravity: 2, clock, upBias: 1.2,
    });
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.7 + Math.random() * 1.8;
      const from = new THREE.Vector3(player.pos.x + Math.cos(a) * r, 0.15, player.pos.z + Math.sin(a) * r);
      const to = new THREE.Vector3(player.pos.x + (Math.random() - 0.5) * 0.8, 2.4 + Math.random() * 2.0, player.pos.z + (Math.random() - 0.5) * 0.8);
      this.effects.spawnArc({
        from, to, color: 0xaed4ff, color2: 0xffffff, jitter: 0.24, segments: 6,
        duration: 0.42, opacity: 0.9, clock, halo: false, endGlow: true,
      });
    }
  }

  onUltimateImpact(player) {
    this.startTimeStop(player);
  }

  onVibrationStart(player) {
    const clock = 'player';
    const center = new THREE.Vector3(player.pos.x, 0.07, player.pos.z);
    this.effects.spawnShockwave({
      position: center, radius: 4.4, duration: 0.5, color: 0x8ff5d2, color2: 0xffd23f,
      clock, thickness: 0.2, glow: true, rings: 2,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(player.pos.x, 1.1, player.pos.z), count: 30,
      colors: [0x8ff5d2, 0xd7fff2, 0xffd23f], speed: 8, spread: 3.4,
      life: 0.55, size: 0.22, gravity: -2, clock, upBias: 0.6,
    });
    this.effects.spawnPointLight({
      position: new THREE.Vector3(player.pos.x, 1.4, player.pos.z), color: 0x8ff5d2,
      intensity: 26, distance: 14, duration: 0.4, clock,
    });
    this.effects.spawnGhost({
      source: player.rig, filter: player.ghostCoreFilter, color: 0x8ff5d2,
      duration: 0.35, opacity: 0.5, clock: 'player', expand: 1.08,
    });
    this.ui?.toast(t('toast.vibrationOn'), 'toast--mint');
    this.shake(0.16);
  }

  onVibrationEnd(player, silent = false) {
    if (silent) return;
    const clock = 'player';
    this.effects.spawnShockwave({
      position: new THREE.Vector3(player.pos.x, 0.07, player.pos.z), radius: 3.2, duration: 0.42,
      color: 0x8ff5d2, color2: 0x6fe6ff, clock, thickness: 0.16, glow: true, rings: 1,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(player.pos.x, 1.0, player.pos.z), count: 18,
      colors: [0x8ff5d2, 0xffffff, 0xffd23f], speed: 5.5, spread: 2.6,
      life: 0.48, size: 0.19, gravity: -4, clock, upBias: 0.5,
    });
    this.ui?.toast(t('toast.vibrationOff'), 'toast--info');
  }

  onSuperRunStart(player) {
    if (player.characterId !== 'flash') return;
    this.audio.dashBurst();
    const dir = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
    this.effects.spawnSpeedBurst({
      position: new THREE.Vector3(player.pos.x, 0.05, player.pos.z),
      direction: dir, color: 0xffd84a, clock: 'player',
    });
    this.shake(0.1);
  }

  // ================================================================ Time Stop
  startTimeStop(player) {
    const ts = this.timeStop;
    if (ts.active) return;
    ts.active = true;
    ts.timeLeft = ts.duration;
    ts.held.clear();
    ts.retained = 0;
    ts.totalHits = 0;

    document.body.classList.add('time-frozen');
    this.audio.timeStopStart();
    this.audio.setTimeHum(true);
    this.audio.setTimeStopDuck(true);
    this.ui?.toast(t('toast.timeStart'), 'toast--time');
    this.ui?.flashScreen();
    this.shake(0.95);

    // Shockwave + radial arcs, player-clock so they animate inside frozen time.
    const p = player.pos;
    const center = new THREE.Vector3(p.x, 0.08, p.z);
    this.effects.spawnShockwave({
      position: center, radius: 26, duration: 0.95, color: 0xcfe8ff, color2: 0x4f8cff,
      clock: 'player', thickness: 0.22, glow: true, rings: 2,
    });
    this.effects.spawnShockwave({
      position: center, radius: 9, duration: 0.7, color: 0xffffff, color2: 0x7fc0ff,
      clock: 'player', thickness: 0.16, glow: true, rings: 1,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(p.x, 1.0, p.z), count: 64,
      colors: [0xd7ecff, 0x7fb2ff, 0xffffff, 0xffe27a], speed: 17, spread: 5.0,
      life: 0.95, size: 0.27, gravity: 0, drag: 0.93, clock: 'player', upBias: 0.6,
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
      const r = 2.0 + Math.random() * 2.5;
      this.effects.spawnArc({
        from: new THREE.Vector3(p.x + Math.cos(a) * 0.5, 0.3 + Math.random() * 1.2, p.z + Math.sin(a) * 0.5),
        to: new THREE.Vector3(p.x + Math.cos(a) * (r + 4.5), 0.15 + Math.random() * 0.5, p.z + Math.sin(a) * (r + 4.5)),
        color: 0xbfe0ff, color2: 0xffffff, jitter: 0.45, segments: 8,
        duration: 0.72, opacity: 0.9, clock: 'player', halo: true, endGlow: false,
      });
    }
    this.effects.spawnPointLight({
      position: new THREE.Vector3(p.x, 2.6, p.z), color: 0xa8d4ff,
      intensity: 70, distance: 36, duration: 0.85, clock: 'player',
    });
  }

  /**
   * Resume the world and release every held hit onto its target at once.
   * Each batch is applied through Dummy.takeHit so knockback / KO / scoring all
   * behave like a single enormous strike.
   */
  endTimeStop() {
    const ts = this.timeStop;
    if (!ts.active) return;
    ts.active = false;
    ts.timeLeft = 0;

    document.body.classList.remove('time-frozen');
    this.audio.setTimeHum(false);
    this.audio.setTimeStopDuck(false);
    this.audio.timeStopEnd();
    this.ui?.toast(t('toast.timeEnd'), 'toast--impact');
    this.ui?.flashScreen();
    this.shake(0.85);

    const p = this.player.pos;
    this.effects.spawnShockwave({
      position: new THREE.Vector3(p.x, 0.08, p.z), radius: 28, duration: 0.85,
      color: 0xffffff, color2: 0x66b8ff, clock: 'player', thickness: 0.26, glow: true, rings: 2,
    });

    const entries = [...ts.held.entries()];
    ts.held.clear();
    ts.retained = 0;
    ts.totalHits = 0;

    let anyImpact = false;
    for (const [dummy, rec] of entries) {
      if (!dummy.isTargetable() || rec.amount <= 0) continue;
      const point = dummy.getTargetPoint(new THREE.Vector3());
      const res = dummy.takeHit(rec.amount, {
        dir: rec.dir,
        source: rec.source,
        knockback: true,
        force: rec.knockback ? Math.max(rec.force, 11.5) : 9.5,
        upward: rec.knockback ? Math.max(rec.upward, 8.6) : 7.6,
        forceKnockback: rec.knockback,
        stagger: 2.8,
      });
      if (!res?.accepted) continue;
      anyImpact = true;
      this.registerDamage(rec.amount, { hits: rec.hits }, dummy, res);

      this.spawnFloatAt(point, `${Math.round(rec.amount)}`, 'float--impact', ` ${t('float.retained')}`);
      this.effects.spawnHitSpark({
        position: point.clone(), color: 0xbfe0ff, color2: 0xffffff, count: 24, power: 1.5,
        clock: 'world', light: true, ring: true,
      });
      this.effects.spawnShockwave({
        position: new THREE.Vector3(dummy.pos.x, 0.07, dummy.pos.z), radius: 5.0, duration: 0.55,
        color: 0x9fd8ff, color2: 0xffe066, clock: 'world', thickness: 0.2, glow: true, rings: 1,
      });
      this.effects.spawnBurst({
        position: point.clone(), count: 22, colors: [0xcfe8ff, 0xffffff, 0xffe27a],
        speed: 10, spread: 4.0, life: 0.55, size: 0.23, gravity: -12, clock: 'world', upBias: 0.5,
      });
      if (res.killed) this.onKO(dummy, point);
    }
    if (anyImpact) this.audio.thunderHit();
    saveBest(this.best);
  }

  // ================================================================= callbacks
  onDummyBounce(dummy) {
    this.effects.spawnShockwave({
      position: new THREE.Vector3(dummy.pos.x, 0.06, dummy.pos.z), radius: 2.2, duration: 0.34,
      color: 0xffb347, color2: 0x7fe6ff, clock: 'world', thickness: 0.14, glow: false, rings: 1,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(dummy.pos.x, 0.2, dummy.pos.z), count: 12,
      colors: [0xffc067, 0xa8d8ff], speed: 4.2, spread: 2.8, life: 0.38, size: 0.17,
      gravity: -14, clock: 'world', upBias: 0.5,
    });
  }

  onDummyRespawn(dummy, phase) {
    if (phase === 'out') {
      // Downed droid dissolves into sparks right before teleporting home.
      this.effects.spawnBurst({
        position: new THREE.Vector3(dummy.pos.x, 0.7, dummy.pos.z), count: 16,
        colors: [0xffc067, 0xfff0c0, 0x7fe6ff], speed: 4.5, spread: 2.2, life: 0.45,
        size: 0.18, gravity: 1, clock: 'world', upBias: 0.8,
      });
    } else if (phase === 'in') {
      // Re-materialising on the spawn pad.
      const pad = new THREE.Vector3(dummy.spawn.x, 0.07, dummy.spawn.z);
      this.audio.respawn();
      this.effects.spawnShockwave({
        position: pad, radius: 2.8, duration: 0.42, color: 0xffd23f, color2: 0x6fe6ff,
        clock: 'world', thickness: 0.16, glow: true, rings: 1,
      });
      this.effects.spawnBurst({
        position: new THREE.Vector3(dummy.spawn.x, 0.9, dummy.spawn.z), count: 18,
        colors: [0xffe27a, 0xa8ecff], speed: 6, spread: 3.0, life: 0.45, size: 0.19,
        gravity: -3, clock: 'world', upBias: 0.7,
      });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.random();
        this.effects.spawnArc({
          from: new THREE.Vector3(dummy.spawn.x + Math.cos(a) * 1.3, 0.1, dummy.spawn.z + Math.sin(a) * 1.3),
          to: new THREE.Vector3(dummy.spawn.x, 1.2 + Math.random() * 1.4, dummy.spawn.z),
          color: 0xffd23f, color2: 0x9fe8ff, jitter: 0.22, segments: 5,
          duration: 0.32, opacity: 0.85, clock: 'world', halo: false, endGlow: false,
        });
      }
    }
  }

  onPlayerActionEnd() { /* action finish hook — cooldown HUD reads player state */ }

  // ============================================================ Superman events
  onDummyFrozen(dummy) {
    if (!dummy) return;
    const p = new THREE.Vector3(dummy.pos.x, 0.25, dummy.pos.z);
    this.effects.spawnBurst({
      position: new THREE.Vector3(dummy.pos.x, 0.9, dummy.pos.z), count: 16,
      colors: [0xbfeeff, 0xffffff, 0x6fcfff], speed: 4.4, spread: 2.4,
      life: 0.5, size: 0.2, gravity: -2, clock: 'world', upBias: 0.4,
    });
    this.effects.spawnShockwave({
      position: p, radius: 1.8, duration: 0.38, color: 0x9fe6ff, color2: 0xffffff,
      clock: 'world', thickness: 0.14, glow: false, rings: 1,
    });
    const head = dummy.getTargetPoint(new THREE.Vector3());
    head.y += 0.85;
    this.spawnFloatAt(head, t('float.frozen'), 'float--ice', '');
  }

  onFreezeBreathLanded(player) {
    this.ui?.toast(t('toast.frozen'), 'toast--ice');
    this.shake(0.14);
  }

  onDummyThaw(dummy) {
    if (!dummy) return;
    const center = new THREE.Vector3(dummy.pos.x, 1.05, dummy.pos.z);
    this.effects.spawnHitSpark({
      position: center, color: 0xbfeeff, color2: 0xffffff, count: 12, power: 0.6,
      clock: 'world', light: false, ring: true,
    });
    this.effects.spawnBurst({
      position: center, count: 18, colors: [0xd6f6ff, 0x9fe2ff, 0xffffff],
      speed: 6.2, spread: 3.0, life: 0.48, size: 0.17, gravity: -11,
      clock: 'world', upBias: 0.5,
    });
    this.audio.iceShatter();
  }

  onSuperPunchStart(player) {
    const fx = Math.sin(player.heading);
    const fz = Math.cos(player.heading);
    this.effects.spawnShockwave({
      position: new THREE.Vector3(player.pos.x, 0.07, player.pos.z), radius: 2.6, duration: 0.34,
      color: 0xffc24d, color2: 0x8fc9ff, clock: 'player', thickness: 0.16, glow: true, rings: 1,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(player.pos.x, 0.4 + player.y, player.pos.z), count: 14,
      colors: [0xffd27a, 0xbfe0ff, 0xffffff], speed: 5.5, spread: 2.2,
      life: 0.36, size: 0.18, gravity: -4, clock: 'player',
      direction: new THREE.Vector3(-fx, 0.2, -fz),
    });
  }

  onSuperPunchImpact(player, hitAny) {
    this.ui?.toast(t('toast.superPunch'), 'toast--impact');
    if (hitAny) this.ui?.flashScreen();
  }

  onMegaLaserChargeStart(player) {
    this.ui?.toast(t('toast.megaCharge'), 'toast--hero');
    const mouth = new THREE.Vector3(player.pos.x, 1.5 + player.y, player.pos.z);
    this.effects.spawnShockwave({
      position: new THREE.Vector3(player.pos.x, 0.07, player.pos.z), radius: 3.4, duration: 0.55,
      color: 0xff4a38, color2: 0xffe2a0, clock: 'player', thickness: 0.16, glow: true, rings: 1,
    });
    this.effects.spawnPointLight({
      position: mouth, color: 0xff5238, intensity: 28, distance: 14, duration: 0.8, clock: 'player',
    });
  }

  onMegaLaserFireStart(player) {
    this.ui?.toast(t('toast.megaFire'), 'toast--impact');
    this.ui?.flashScreen();
    this.shake(0.4);
  }

  onFlightStart(player) {
    this.audio.flightOn();
    this.ui?.toast(t('toast.flightOn'), 'toast--hero');
    this.effects.spawnShockwave({
      position: new THREE.Vector3(player.pos.x, 0.07, player.pos.z), radius: 2.8, duration: 0.42,
      color: 0x8fc9ff, color2: 0xffd27a, clock: 'player', thickness: 0.18, glow: true, rings: 2,
    });
    this.effects.spawnBurst({
      position: new THREE.Vector3(player.pos.x, 0.5 + player.y, player.pos.z), count: 20,
      colors: [0xbfe0ff, 0xffffff, 0xffd27a], speed: 7.5, spread: 2.8,
      life: 0.5, size: 0.2, gravity: 3, clock: 'player', upBias: -0.4,
    });
    this.shake(0.12);
  }

  onFlightEnd(player) {
    this.audio.flightOff();
    this.ui?.toast(t('toast.flightOff'), 'toast--info');
  }

  // ==================================================================== helpers
  _fxClock() {
    return this.timeStop.active ? 'player' : 'world';
  }

  _anchorWorld(player, name, out) {
    return player.character.anchors[name].getWorldPosition(out);
  }

  shake(amount) {
    this.stage.addShake(amount);
  }

  spawnFloatAt(worldPos, text, variant = '', suffix = '') {
    if (!this.ui) return;
    const screen = this.stage.project(worldPos);
    if (!screen.visible) return;
    this.ui.spawnFloat(screen.x, screen.y, text, variant, suffix);
  }

  /** Snapshot consumed by the HUD for a single power button. */
  getPowerState(id) {
    const p = this.player;
    const hero = getCharacter(p.characterId);
    const meta = hero.powers?.[id];
    const cd = p.cooldowns[id] ?? 0;
    const cooldownTotal = meta?.cooldown ?? POWER_COOLDOWNS[id] ?? 1;
    let active = false;
    let activeLeft = 0;
    let activeTotal = 0;

    if (p.characterId === 'superman') {
      const actionFor = { p1: 'smPunch', p2: 'smLasers', p3: 'smBreath', p4: 'smSuperPunch', ult: 'smMegaLaser' }[id];
      if (actionFor && p.action === actionFor) {
        active = true;
        activeLeft = Math.max(0, p.actionDur - p.actionT);
        activeTotal = meta?.duration ?? POWER_ACTION_DURATIONS[id] ?? 1;
      }
    } else if (id === 'p4') {
      active = p.vibration.active;
      activeLeft = Math.max(0, p.vibration.timeLeft);
      activeTotal = p.vibration.duration;
    } else if (id === 'ult') {
      active = this.timeStop.active;
      activeLeft = Math.max(0, this.timeStop.timeLeft);
      activeTotal = this.timeStop.duration;
    } else if (p.action === `attack${id === 'p1' ? '1' : id === 'p2' ? '2' : '3'}`) {
      active = true;
      activeLeft = Math.max(0, p.actionDur - p.actionT);
      activeTotal = meta?.duration ?? POWER_ACTION_DURATIONS[id] ?? 1;
    }

    return { active, activeLeft, activeTotal, cooldown: cd, cooldownTotal };
  }

  /** Summary of all frozen droids for the freeze status pill. */
  getFreezeState() {
    let count = 0;
    let timeLeft = 0;
    let total = 7;
    for (const dummy of this.dummies) {
      if (!dummy.isFrozen()) continue;
      count += 1;
      if (dummy.freezeClock > timeLeft) timeLeft = dummy.freezeClock;
      if (dummy.freezeDuration > total) total = dummy.freezeDuration;
    }
    return { count, timeLeft, total };
  }

  /** Localized display name of a power (used by error toasts / accessibility). */
  powerName(id) {
    const hero = getCharacter(this.player.characterId);
    if (id === 'jump') return t(hero.jump?.nameKey ?? 'jump.name');
    const meta = hero.powers?.[id];
    if (meta?.nameKey) return t(meta.nameKey);
    const key = id === 'ult' ? 'ultimate.name' : `power.${id.slice(1)}.name`;
    return t(key);
  }

  /** Restart the arena from the settings menu. */
  resetArena() {
    const ts = this.timeStop;
    if (ts.active) {
      ts.active = false;
      ts.timeLeft = 0;
      document.body.classList.remove('time-frozen');
      this.audio.setTimeHum(false);
      this.audio.setTimeStopDuck(false);
    }
    ts.held.clear();
    ts.retained = 0;
    ts.totalHits = 0;

    for (const proj of this.projectiles) {
      this.scene.remove(proj.visual.group);
      proj.visual.dispose();
      proj.alive = false;
    }
    this.projectiles.length = 0;

    // Player.reset cancels actions (closing tornado audio) and ghost mode.
    this.player.reset();
    this.effects.clear();
    for (const dummy of this.dummies) dummy.reset();

    this.score = 0;
    this.ko = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.worldTime = 0;
    this.world.update(0, 0);
    this._denyGate.clear();

    this.stage.resetShake();
    this.stage.resetCamera();
    this.stage.snapCamera(this.player.pos);
    this.ui?.onArenaReset();
    saveBest(this.best);
  }
}
