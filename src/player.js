import * as THREE from 'three';
import { createSpeedster, JOINT_NAMES } from './character.js';
import { resolveMovement, PLAYER_SPAWN } from './world.js';

/**
 * player.js — Speedster locomotion, procedural animation and powers.
 *
 * Animation architecture:
 *  - Locomotion is a blend tree over Idle → Walk → Jog → Run → Super-Run
 *    weighted by current ground speed. Walk/Jog/Run/Super share one stride phase.
 *  - Discrete states (jump, fall, land, punch barrage, lightning throw, vacuum
 *    tornado, ultimate) compute a pose per frame. Whenever the state key
 *    changes, the rig crossfades from the previous pose to the new pose in 0.1s.
 *  - Molecular Vibration is an additive layer (rig jitter + ghost snapshots +
 *    translucency) that never replaces the underlying locomotion/attack pose.
 */

const TAU = Math.PI * 2;
const GRAVITY = 36;
const JUMP_IMPULSE = 12.8;
const SUPER_SPEED = 16.5;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const clamp01 = (v) => clamp(v, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const damp = (current, target, rate, dt) => current + (target - current) * (1 - Math.exp(-rate * dt));
const dampAngle = (current, target, rate, dt) => {
  let d = target - current;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return current + d * (1 - Math.exp(-rate * dt));
};

// ============================================================ pose utilities
function emptyPose() {
  const p = { rigY: 0, rigPitch: 0, rigRoll: 0 };
  for (const k of JOINT_NAMES) p[k] = [0, 0, 0];
  return p;
}

function copyPose(out, src) {
  out.rigY = src.rigY; out.rigPitch = src.rigPitch; out.rigRoll = src.rigRoll;
  for (const k of JOINT_NAMES) {
    const a = out[k], b = src[k];
    a[0] = b[0]; a[1] = b[1]; a[2] = b[2];
  }
  return out;
}

function blendInto(out, a, b, t) {
  out.rigY = lerp(a.rigY, b.rigY, t);
  out.rigPitch = lerp(a.rigPitch, b.rigPitch, t);
  out.rigRoll = lerp(a.rigRoll, b.rigRoll, t);
  for (const k of JOINT_NAMES) {
    const o = out[k], x = a[k], y = b[k];
    o[0] = lerp(x[0], y[0], t); o[1] = lerp(x[1], y[1], t); o[2] = lerp(x[2], y[2], t);
  }
  return out;
}

function blendNew(a, b, t) {
  return blendInto(emptyPose(), a, b, t);
}

function addWeighted(out, src, w) {
  out.rigY += src.rigY * w; out.rigPitch += src.rigPitch * w; out.rigRoll += src.rigRoll * w;
  for (const k of JOINT_NAMES) {
    const o = out[k], s = src[k];
    o[0] += s[0] * w; o[1] += s[1] * w; o[2] += s[2] * w;
  }
  return out;
}

function staticPose(def) {
  const p = emptyPose();
  for (const k of Object.keys(def)) {
    if (k === 'rigY' || k === 'rigPitch' || k === 'rigRoll') p[k] = def[k];
    else p[k] = [...def[k]];
  }
  return p;
}

function setRot(p, joint, x, y, z) { p[joint][0] = x; p[joint][1] = y; p[joint][2] = z; }

// ============================================================== pose library
function idlePose(t) {
  const b = Math.sin(t * 1.85);
  const p = emptyPose();
  p.rigY = -0.04 + 0.008 * b;
  p.torso = [0.055 + 0.01 * b, -0.06, 0];
  p.head = [-0.025 + 0.012 * Math.sin(t * 1.85 + 0.6), 0.09, 0];
  p.shoulderL = [0.12 + 0.028 * b, 0, 0.17];
  p.elbowL = [-0.8 - 0.04 * Math.sin(t * 1.85 + 0.4), 0, 0.05];
  p.wristL = [-0.08, 0, 0];
  p.shoulderR = [0.12 + 0.028 * Math.sin(t * 1.85 + 0.3), 0, -0.17];
  p.elbowR = [-0.8 - 0.04 * Math.sin(t * 1.85 + 0.7), 0, -0.05];
  p.wristR = [-0.08, 0, 0];
  p.hipL = [-0.26, 0, 0.07]; p.kneeL = [0.5, 0, 0]; p.ankleL = [-0.23, 0, 0];
  p.hipR = [-0.22, 0, -0.08]; p.kneeR = [0.46, 0, 0]; p.ankleR = [-0.22, 0, 0];
  return p;
}

const WALK = {
  stride: 0.48, hipBase: 0.06, kneeBase: 0.2, kneeSwing: 0.58, heelKick: 0.18, ankleComp: 0.72,
  armBase: 0.04, armSwing: 0.48, armOut: 0.15, elbowBase: 0.55, elbowExtra: 0.3, elbowZ: 0.06,
  lean: 0.1, leanBob: 0.015, twist: 0.1, sway: 0.025, headBob: -0.015, bobBase: -0.05, bob: 0.03,
  hipOut: 0.055, rigPitch: 0,
};
const JOG = {
  stride: 0.82, hipBase: 0.08, kneeBase: 0.3, kneeSwing: 1.0, heelKick: 0.6, ankleComp: 0.55,
  armBase: -0.08, armSwing: 0.78, armOut: 0.2, elbowBase: 1.25, elbowExtra: 0.45, elbowZ: 0.08,
  lean: 0.26, leanBob: 0.025, twist: 0.2, sway: 0.04, headBob: -0.04, bobBase: -0.075, bob: 0.05,
  hipOut: 0.065, rigPitch: 0.03,
};
const RUN = {
  stride: 1.0, hipBase: 0.14, kneeBase: 0.36, kneeSwing: 1.25, heelKick: 0.95, ankleComp: 0.42,
  armBase: -0.14, armSwing: 1.0, armOut: 0.24, elbowBase: 1.42, elbowExtra: 0.42, elbowZ: 0.08,
  lean: 0.44, leanBob: 0.03, twist: 0.3, sway: 0.055, headBob: -0.07, bobBase: -0.095, bob: 0.062,
  hipOut: 0.07, rigPitch: 0.08,
};
const SUPER = {
  stride: 1.2, hipBase: 0.22, kneeBase: 0.4, kneeSwing: 1.55, heelKick: 1.25, ankleComp: 0.35,
  armBase: -0.22, armSwing: 1.26, armOut: 0.28, elbowBase: 1.5, elbowExtra: 0.55, elbowZ: 0.1,
  lean: 0.68, leanBob: 0.035, twist: 0.4, sway: 0.075, headBob: -0.11, bobBase: -0.13, bob: 0.075,
  hipOut: 0.075, rigPitch: 0.15,
};

function cyclePose(p, o, phase, t) {
  const s = Math.sin(phase), c = Math.cos(phase), c2 = Math.cos(2 * phase);
  const hipL = -o.stride * s - o.hipBase;
  const hipR = o.stride * s - o.hipBase;
  const kneeL = o.kneeBase + o.kneeSwing * Math.max(0, c) + o.heelKick * Math.max(0, -s) + 0.1 * Math.max(0, -s);
  const kneeR = o.kneeBase + o.kneeSwing * Math.max(0, -c) + o.heelKick * Math.max(0, s) + 0.1 * Math.max(0, s);

  p.rigY = o.bobBase + o.bob * c2;
  p.rigPitch = o.rigPitch;
  p.rigRoll = (o.sway || 0) * 0.25 * s;
  p.torso = [o.lean + o.leanBob * c2, o.twist * s, (o.sway || 0) * s];
  p.head = [-o.lean * 0.62 + o.headBob * Math.cos(2 * phase + 0.5), -o.twist * 0.55 * s, -(o.sway || 0) * 0.4 * s];

  p.hipL = [hipL, 0, o.hipOut];
  p.hipR = [hipR, 0, -o.hipOut];
  p.kneeL = [kneeL, 0, 0];
  p.kneeR = [kneeR, 0, 0];
  p.ankleL = [-(hipL + kneeL) * o.ankleComp + 0.06, 0, 0];
  p.ankleR = [-(hipR + kneeR) * o.ankleComp + 0.06, 0, 0];

  const armLag = Math.sin(phase - 0.15) * 0.04;
  p.shoulderL = [o.armBase + o.armSwing * s + armLag, 0.08, o.armOut + 0.035 * Math.sin(phase * 2 + 0.3)];
  p.shoulderR = [o.armBase - o.armSwing * s + armLag, -0.08, -o.armOut - 0.035 * Math.sin(phase * 2 + 0.3)];
  p.elbowL = [-(o.elbowBase + o.elbowExtra * Math.max(0, -s)), 0, o.elbowZ];
  p.elbowR = [-(o.elbowBase + o.elbowExtra * Math.max(0, s)), 0, -o.elbowZ];
  p.wristL = [-0.12, 0, 0];
  p.wristR = [-0.12, 0, 0];
  return p;
}

function jumpPose(t) {
  const p = emptyPose();
  p.rigY = -0.02;
  p.rigPitch = 0.05;
  p.torso = [0.24, 0.12, -0.04];
  p.head = [-0.18, -0.06, 0];
  p.shoulderL = [-1.05, 0.1, 0.32];
  p.elbowL = [-1.1, 0, 0.1];
  p.shoulderR = [0.72, -0.1, -0.42];
  p.elbowR = [-0.85, 0, -0.1];
  p.wristL = [-0.15, 0, 0]; p.wristR = [-0.15, 0, 0];
  p.hipL = [-1.18, 0, 0.1];
  p.kneeL = [1.48, 0, 0];
  p.ankleL = [-0.25, 0, 0];
  p.hipR = [0.36, 0, -0.08];
  p.kneeR = [0.38, 0, 0];
  p.ankleR = [0.3, 0, 0];
  return p;
}

function fallPose(t) {
  const p = emptyPose();
  const w = Math.sin(t * 11) * 0.05;
  p.rigY = 0.02;
  p.rigPitch = -0.02;
  p.torso = [0.1, -0.06, 0.03 * Math.sin(t * 7)];
  p.head = [0.06, 0.06, 0];
  p.shoulderL = [-0.22 + w, 0, 1.0];
  p.elbowL = [-0.55, 0, 0.12];
  p.shoulderR = [-0.18 - w, 0, -0.98];
  p.elbowR = [-0.6, 0, -0.12];
  p.wristL = [-0.2, 0, 0]; p.wristR = [-0.2, 0, 0];
  p.hipL = [-0.5, 0, 0.1];
  p.kneeL = [0.88, 0, 0];
  p.ankleL = [0.12, 0, 0];
  p.hipR = [0.22, 0, -0.1];
  p.kneeR = [0.72, 0, 0];
  p.ankleR = [0.28, 0, 0];
  return p;
}

const LAND_CROUCH = staticPose({
  rigY: -0.3, rigPitch: 0.04, torso: [0.58, 0.06, 0],
  head: [-0.3, -0.04, 0],
  shoulderL: [0.58, 0, 0.62], elbowL: [-0.5, 0, 0.1], wristL: [-0.2, 0, 0],
  shoulderR: [0.58, 0, -0.62], elbowR: [-0.5, 0, -0.1], wristR: [-0.2, 0, 0],
  hipL: [-0.88, 0, 0.18], kneeL: [1.42, 0, 0], ankleL: [-0.5, 0, 0],
  hipR: [-0.6, 0, -0.18], kneeR: [1.24, 0, 0], ankleR: [-0.54, 0, 0],
});

function landPose(p) {
  return blendNew(LAND_CROUCH, idlePose(0), smooth(p));
}

function punchPose(t) {
  // One jab every 0.05s, alternating right and left.
  const phase = (t / 0.05) * Math.PI;
  const s = Math.sin(phase);
  const extR = Math.pow(Math.max(0, s), 0.55);
  const extL = Math.pow(Math.max(0, -s), 0.55);
  const p = emptyPose();
  p.rigY = -0.07 + 0.018 * Math.abs(s);
  p.rigPitch = 0.02;
  p.torso = [0.16 + 0.05 * (extR + extL) * 0.5, 0.04 + 0.38 * (extR - extL), 0.06 * (extR - extL)];
  p.head = [-0.06, -0.26 * (extR - extL) - 0.02, 0];
  p.shoulderR = [lerp(0.2, -1.62, extR), lerp(-0.2, 0.14, extR), lerp(-0.52, -0.06, extR)];
  p.elbowR = [lerp(-2.02, -0.05, extR), 0, 0];
  p.wristR = [-0.05, 0, 0];
  p.shoulderL = [lerp(0.2, -1.62, extL), lerp(0.2, -0.14, extL), lerp(0.52, 0.06, extL)];
  p.elbowL = [lerp(-2.02, -0.05, extL), 0, 0];
  p.wristL = [-0.05, 0, 0];
  p.hipL = [-0.38, 0, 0.08]; p.kneeL = [0.54, 0, 0]; p.ankleL = [-0.2, 0, 0];
  p.hipR = [0.27, 0, -0.08]; p.kneeR = [0.4, 0, 0]; p.ankleR = [0.12, 0, 0];
  return p;
}

function throwReadyPose(t) { return idlePose(t); }

function throwPose(t, time) {
  const chargeT = clamp01(t / 0.36);
  const wind = smooth(chargeT);
  const throwT = smooth(clamp01((t - 0.36) / 0.15));
  const settle = t > 0.55 ? smooth(clamp01((t - 0.55) / 0.27)) : 0;
  const recoil = t > 0.36 ? Math.exp(-(t - 0.36) * 9.5) * Math.sin(clamp01((t - 0.36) / 0.24) * Math.PI) : 0;

  const p = emptyPose();
  const torsoY = -0.62 * wind + 1.18 * wind * throwT;
  p.rigY = -0.05 - 0.05 * wind + 0.025 * throwT - 0.02 * recoil;
  p.rigPitch = 0.02 + 0.05 * throwT + 0.03 * recoil;
  p.torso = [0.1 + 0.1 * wind + 0.34 * wind * throwT - 0.1 * recoil, torsoY, 0.05 * wind - 0.09 * throwT];
  p.head = [-0.06 - 0.08 * throwT, -torsoY * 0.74, 0.03 * throwT];
  // Right arm (throwing arm, lives at -X)
  p.shoulderR = [
    lerp(lerp(0.12, 0.96, wind), -1.68, throwT) + 0.32 * recoil,
    lerp(0, -0.35, wind) + 0.28 * throwT,
    lerp(lerp(-0.2, -0.7, wind), -0.08, throwT),
  ];
  p.elbowR = [lerp(lerp(-0.62, -1.85, wind), -0.04, throwT), 0, 0];
  p.wristR = [lerp(-0.1, 0.25, throwT), 0, 0];
  // Left arm aims at the target, then sweeps back for balance.
  p.shoulderL = [
    lerp(lerp(0.12, -1.2, wind), 0.58, throwT),
    lerp(0, 0.25, wind) - 0.2 * throwT,
    lerp(0.2, 0.3, wind) + 0.15 * throwT,
  ];
  p.elbowL = [lerp(lerp(-0.7, -0.22, wind), -0.82, throwT), 0, 0.05];
  p.wristL = [-0.1, 0, 0];
  // Stepping stance
  p.hipL = [-0.1 - 0.2 * wind + 0.14 * throwT, 0, 0.09];
  p.kneeL = [0.28 + 0.12 * wind + 0.1 * throwT, 0, 0];
  p.ankleL = [-0.17, 0, 0];
  p.hipR = [0.06 + 0.26 * wind - 0.12 * throwT, 0, -0.09];
  p.kneeR = [0.28 + 0.26 * wind + 0.08 * throwT, 0, 0];
  p.ankleR = [0.08 + 0.08 * wind, 0, 0];

  if (settle > 0) blendInto(p, p, throwReadyPose(time), settle * 0.9);
  return p;
}

const TORNADO_SPIN_END = 2.02;
const TORNADO_SPIN_RAMP = 0.28;
const TORNADO_TOTAL_SPIN = TAU * 8;

function tornadoSpinAngle(t) {
  const tt = clamp(t, 0, TORNADO_SPIN_END);
  let integral;
  if (tt < TORNADO_SPIN_RAMP) {
    const x = tt / TORNADO_SPIN_RAMP;
    integral = TORNADO_SPIN_RAMP * (x * x * x - 0.5 * x * x * x * x);
  } else {
    integral = TORNADO_SPIN_RAMP * 0.5 + (tt - TORNADO_SPIN_RAMP);
  }
  const total = TORNADO_SPIN_RAMP * 0.5 + (TORNADO_SPIN_END - TORNADO_SPIN_RAMP);
  return TORNADO_TOTAL_SPIN * (integral / total);
}

function tornadoSpinPose(t) {
  const p = emptyPose();
  const w = Math.sin(t * 11);
  p.rigY = -0.09 + 0.035 * Math.sin(t * 10.5);
  p.rigPitch = 0.03;
  p.torso = [0.17 + 0.04 * Math.sin(t * 13), 0.06 * Math.sin(t * 7), 0.045 * Math.sin(t * 9)];
  p.head = [-0.07, 0, 0.045 * Math.sin(t * 8 + 1)];
  p.shoulderL = [-0.22 + 0.08 * w, 0.1, 1.36 + 0.15 * Math.sin(t * 15)];
  p.elbowL = [-0.26 - 0.12 * Math.max(0, w), 0, 0.12];
  p.wristL = [-0.15, 0, 0];
  p.shoulderR = [-0.22 - 0.08 * w, -0.1, -1.36 - 0.15 * Math.sin(t * 15 + 0.8)];
  p.elbowR = [-0.26 - 0.12 * Math.max(0, -w), 0, -0.12];
  p.wristR = [-0.15, 0, 0];
  p.hipL = [-0.3, 0, 0.14]; p.kneeL = [0.52, 0, 0]; p.ankleL = [-0.22, 0, 0];
  p.hipR = [0.24, 0, -0.12]; p.kneeR = [0.44, 0, 0]; p.ankleR = [0.1, 0, 0];
  return p;
}

const TORNADO_OPEN = staticPose({
  rigY: -0.12, rigPitch: -0.06, rigRoll: 0,
  torso: [-0.14, 0.02, 0], head: [-0.24, 0, 0],
  shoulderL: [0.28, 0, 1.78], elbowL: [-0.16, 0, 0.1], wristL: [0.15, 0, 0],
  shoulderR: [0.28, 0, -1.78], elbowR: [-0.16, 0, -0.1], wristR: [0.15, 0, 0],
  hipL: [-0.46, 0, 0.3], kneeL: [0.7, 0, 0], ankleL: [-0.26, 0, 0],
  hipR: [-0.42, 0, -0.3], kneeR: [0.68, 0, 0], ankleR: [-0.28, 0, 0],
});

function tornadoPose(t, time) {
  if (t < TORNADO_SPIN_END) return tornadoSpinPose(t);
  const openT = smooth(clamp01((t - TORNADO_SPIN_END) / 0.16));
  const settle = smooth(clamp01((t - TORNADO_SPIN_END - 0.24) / 0.32));
  const from = tornadoSpinPose(TORNADO_SPIN_END);
  const p = blendNew(from, TORNADO_OPEN, openT);
  if (settle > 0) blendInto(p, p, idlePose(time), settle * 0.92);
  return p;
}

const ULT_CLAP = staticPose({
  rigY: -0.045, rigPitch: 0.01, torso: [0.12, -0.05, 0], head: [-0.06, 0, 0],
  shoulderL: [-0.98, 0.1, -0.44], elbowL: [-1.58, 0, 0.1], wristL: [-0.25, 0, 0],
  shoulderR: [-0.98, -0.1, 0.44], elbowR: [-1.58, 0, -0.1], wristR: [-0.25, 0, 0],
  hipL: [-0.24, 0, 0.09], kneeL: [0.46, 0, 0], ankleL: [-0.22, 0, 0],
  hipR: [-0.22, 0, -0.09], kneeR: [0.44, 0, 0], ankleR: [-0.22, 0, 0],
});
const ULT_LIFT = staticPose({
  rigY: -0.02, rigPitch: -0.04, torso: [-0.08, 0.18, -0.06], head: [-0.13, -0.08, 0.03],
  shoulderL: [0.46, 0, 0.75], elbowL: [-0.86, 0, 0.14], wristL: [-0.2, 0, 0],
  shoulderR: [0.46, 0, -0.75], elbowR: [-0.86, 0, -0.14], wristR: [-0.2, 0, 0],
  hipL: [-0.16, 0, 0.11], kneeL: [0.3, 0, 0], ankleL: [-0.16, 0, 0],
  hipR: [-1.12, 0, -0.12], kneeR: [1.45, 0, 0], ankleR: [0.1, 0, 0],
});
const ULT_SLAM = staticPose({
  rigY: -0.33, rigPitch: 0.05, torso: [0.58, 0, 0], head: [-0.3, 0, 0],
  shoulderL: [-0.25, 0.1, 1.05], elbowL: [-0.22, 0, 0.2], wristL: [-0.1, 0, 0],
  shoulderR: [-0.25, -0.1, -1.05], elbowR: [-0.22, 0, -0.2], wristR: [-0.1, 0, 0],
  hipL: [-0.84, 0, 0.34], kneeL: [1.38, 0, 0], ankleL: [-0.46, 0, 0],
  hipR: [-0.84, 0, -0.34], kneeR: [1.38, 0, 0], ankleR: [-0.46, 0, 0],
});

function ultimatePose(t, time) {
  if (t < 0.2) return blendNew(idlePose(time), ULT_CLAP, smooth(t / 0.2));
  if (t < 0.31) return blendNew(ULT_CLAP, ULT_LIFT, smooth((t - 0.2) / 0.11));
  if (t < 0.43) return blendNew(ULT_LIFT, ULT_SLAM, smooth((t - 0.31) / 0.12));
  return blendNew(ULT_SLAM, idlePose(time), smooth((t - 0.43) / 0.23));
}

// ============================================================== speed curve
// Maps analog intensity (0..1) → target ground speed. Gentle tilts walk,
// medium tilts jog, firm tilts run and a full tilt reaches super-run speed.
const SPEED_KNOTS = [[0, 0], [0.08, 0], [0.30, 3.4], [0.50, 7.2], [0.70, 12.2], [0.86, 19.5], [0.94, 22.8], [1.0, 24.5]];
function speedForIntensity(i) {
  i = clamp01(i);
  for (let k = 0; k < SPEED_KNOTS.length - 1; k++) {
    const [x0, y0] = SPEED_KNOTS[k], [x1, y1] = SPEED_KNOTS[k + 1];
    if (i <= x1) return lerp(y0, y1, (i - x0) / (x1 - x0 || 1));
  }
  return SPEED_KNOTS[SPEED_KNOTS.length - 1][1];
}

const LOCO_KNOTS = [
  [0, 0],        // idle
  [3.4, 1],      // walk
  [7.2, 2],      // jog
  [12.5, 3],     // run
  [20.5, 4],     // super-run
];

function locoWeights(speed) {
  const w = [0, 0, 0, 0, 0];
  if (speed <= LOCO_KNOTS[0][0]) { w[0] = 1; return w; }
  const last = LOCO_KNOTS[LOCO_KNOTS.length - 1];
  if (speed >= last[0]) { w[4] = 1; return w; }
  for (let k = 0; k < LOCO_KNOTS.length - 1; k++) {
    const [s0, i0] = LOCO_KNOTS[k];
    const [s1, i1] = LOCO_KNOTS[k + 1];
    if (speed <= s1) {
      const t = smooth((speed - s0) / (s1 - s0));
      w[i0] = 1 - t; w[i1] = t;
      return w;
    }
  }
  w[4] = 1;
  return w;
}

// ================================================================== Player
const CHARGE_DURATION = 0.36;
const THROW_RELEASE = 0.44;
const ATTACK1_DURATION = 1.04;
const ATTACK2_DURATION = 0.84;
const ATTACK3_DURATION = 2.6;
const ULT_CAST_DURATION = 0.66;
const ULT_STOMP_AT = 0.4;
const VIBRATION_DURATION = 7.0;
const ULT_COOLDOWN = 27.0;

export class Player {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.effects = game.effects;
    this.audio = game.audio;
    this.world = game.world;

    this.character = createSpeedster();
    this.root = this.character.root;
    this.rig = this.character.rig;
    this.scene.add(this.root);

    this.spawn = PLAYER_SPAWN.clone();
    this.pos = PLAYER_SPAWN.clone();
    this.vel = new THREE.Vector3();
    this.heading = 0;
    this.y = 0;
    this.vy = 0;
    this.grounded = true;
    this.landTimer = 0;
    this.radius = 0.42;
    this.speed = 0;
    this.time = 0;

    this.movePhase = 0;
    this.rigSpinYaw = 0;

    // Actions & cooldowns
    this.action = null;
    this.actionT = 0;
    this.actionDur = 0;
    this.actionFlags = {};
    this.cooldowns = { p1: 0, p2: 0, p3: 0, p4: 0, ult: 0 };

    // Additive Molecular Vibration layer
    this.vibration = { active: false, timeLeft: 0, duration: VIBRATION_DURATION };

    // Animation state
    this.curPose = emptyPose();
    this.crossfadeFrom = emptyPose();
    this.targetPose = emptyPose();
    this.stateKey = 'loco';
    this.crossfadeT = 0.1;
    this.jitterT = 0;

    // VFX timers
    this.superGhostTimer = 0;
    this.superTrailTimer = 0;
    this.armGhostTimer = 0;
    this.vibGhostTimer = 0;
    this.vibArcTimer = 0;
    this.orbArcTimer = 0;
    this.wasSuper = false;
    this.trailLast = {};
    for (const k of ['back', 'elbowL', 'elbowR', 'heelL', 'heelR']) this.trailLast[k] = new THREE.Vector3();
    this.trailInit = false;
    this._tmpV = new THREE.Vector3();
    this._tmpV2 = new THREE.Vector3();
    this._tmpV3 = new THREE.Vector3();

    // Charge orb (static electricity sphere held at chest/right hand)
    this._buildChargeOrb();

    // Every part of the hero (and the charge orb) lives on render layer 1.
    // The world is layer 0: normally both render together, but while time is
    // frozen only layer 0 is graded blue and layer 1 is composited on top in
    // full colour, proving the speedster is unaffected by the time stop.
    this.root.traverse((o) => { o.layers.set(1); });

    // Filters for afterimage snapshots
    this.ghostCoreFilter = (m) => !!m.userData.ghostCore;
    this.armFilterL = (m) => m.userData.arm === 'L';
    this.armFilterR = (m) => m.userData.arm === 'R';

    this._applyPoseToRig(this.curPose, 0, 0, 0);
    this.root.position.copy(this.pos);
  }

  _buildChargeOrb() {
    const g = new THREE.Group();
    g.position.set(-0.2, 1.42, 0.32);
    g.visible = false;
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.13, 1),
      new THREE.MeshBasicMaterial({ color: 0xfff6c4, toneMapped: false }),
    );
    g.add(core);
    const shell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.19, 1),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, wireframe: true, toneMapped: false }),
    );
    g.add(shell);
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.27, 0.018, 5, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe45c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    ring1.rotation.x = Math.PI / 2.4;
    g.add(ring1);
    const ring2 = ring1.clone();
    ring2.material = ring1.material.clone();
    ring2.rotation.set(0.8, 0.4, 0.3);
    g.add(ring2);
    const halo = this.effects.glowSprite(0xffd23f, 0.85, 1.6);
    g.add(halo);
    const light = new THREE.PointLight(0xffd23f, 0, 9, 2);
    g.add(light);
    this.root.add(g);
    this.chargeOrb = { group: g, core, shell, ring1, ring2, halo, light };
  }

  // ------------------------------------------------------------- public API
  isSuper() { return this.speed >= SUPER_SPEED; }
  isPhasing() { return this.vibration.active; }
  isLocked() { return this.action === 'attack2' || this.action === 'attack3' || this.action === 'ultimate'; }

  /** Called by input / HUD buttons. Returns true if the action started. */
  tryPower(id) {
    if (id === 'p4') return this._tryVibration();

    if (this.isLocked()) {
      this.game.onPlayerDenied(id, 'locked');
      return false;
    }
    if (this.cooldowns[id] > 0) {
      this.game.onPlayerDenied(id, 'cooldown');
      return false;
    }
    if (id === 'ult' && this.game.timeStop.active) {
      this.game.onPlayerDenied(id, 'locked');
      return false;
    }

    if (id === 'p1') {
      this._cancelAction();
      this.action = 'attack1';
      this.actionT = 0;
      this.actionDur = ATTACK1_DURATION;
      this.actionFlags = { punchIndex: -1 };
      this.cooldowns.p1 = 1.65;
      const target = this.game.findAimTarget(this, 6.0, 70);
      if (target) this.heading = Math.atan2(target.pos.x - this.pos.x, target.pos.z - this.pos.z);
      this.armGhostTimer = 0;
      return true;
    }
    if (id === 'p2') {
      this._cancelAction();
      this.action = 'attack2';
      this.actionT = 0;
      this.actionDur = ATTACK2_DURATION;
      const target = this.game.findAimTarget(this, 42, 55);
      this.actionFlags = { aimDummy: target, released: false, chargeAudio: false };
      if (target) this.heading = Math.atan2(target.pos.x - this.pos.x, target.pos.z - this.pos.z);
      this.cooldowns.p2 = 1.9;
      this.audio.thunderChargeCharge();
      this.actionFlags.chargeAudio = true;
      return true;
    }
    if (id === 'p3') {
      this._cancelAction();
      this.action = 'attack3';
      this.actionT = 0;
      this.actionDur = ATTACK3_DURATION;
      const funnel = this.effects.spawnTornadoFunnel(this.root);
      funnel.setIntensity(1);
      this.actionFlags = { exploded: false, funnel, pulseTimer: 0.24, closed: false };
      this.cooldowns.p3 = 7.2;
      this.audio.setTornado(true);
      this.game.shake(0.2);
      return true;
    }
    if (id === 'ult') {
      this._cancelAction();
      this.action = 'ultimate';
      this.actionT = 0;
      this.actionDur = ULT_CAST_DURATION;
      this.actionFlags = { triggered: false };
      this.cooldowns.ult = ULT_COOLDOWN;
      this.audio.timeCast();
      this.game.onUltimateCastStart?.(this);
      return true;
    }
    return false;
  }

  tryJump() {
    if (!this.grounded) return false;
    if (this.action && this.action !== 'attack1') return false;
    if (this.action === 'attack1') this._cancelAction();
    this.vy = JUMP_IMPULSE;
    this.grounded = false;
    this.landTimer = 0;
    this.audio.jump();
    const feet = new THREE.Vector3(this.pos.x, 0.06, this.pos.z);
    this.effects.spawnShockwave({ position: feet, radius: 1.9, duration: 0.3, color: 0xffd23f, color2: 0x6fe6ff, clock: 'player', thickness: 0.22, glow: true, rings: 1 });
    this.effects.spawnBurst({ position: new THREE.Vector3(this.pos.x, 0.25, this.pos.z), count: 10, colors: [0xffd23f, 0xfff3b0], speed: 4.2, spread: 2.6, life: 0.3, size: 0.16, gravity: -10, clock: 'player', upBias: 0.25 });
    return true;
  }

  _tryVibration() {
    if (this.vibration.active) {
      this.game.onPlayerDenied('p4', 'locked');
      return false;
    }
    if (this.cooldowns.p4 > 0) {
      this.game.onPlayerDenied('p4', 'cooldown');
      return false;
    }
    this.vibration.active = true;
    this.vibration.timeLeft = VIBRATION_DURATION;
    this.cooldowns.p4 = 13.5;
    this.character.setGhostMode(true, 0.42);
    this.audio.setVibration(true);
    this.audio.vibrationToggle(true);
    this.vibGhostTimer = 0;
    this.vibArcTimer = 0;
    this.game.onVibrationStart?.(this);
    return true;
  }

  _endVibration(silent = false) {
    if (!this.vibration.active) return;
    this.vibration.active = false;
    this.vibration.timeLeft = 0;
    this.character.setGhostMode(false);
    this.audio.setVibration(false);
    if (!silent) this.audio.vibrationToggle(false);
    this.game.onVibrationEnd?.(this, silent);
  }

  _closeTornado() {
    if (this.actionFlags.closed) return;
    this.actionFlags.closed = true;
    if (this.actionFlags.funnel) this.actionFlags.funnel.close();
    this.audio.setTornado(false);
  }

  _cancelAction(silent = false) {
    if (!this.action) return;
    if (this.action === 'attack3') this._closeTornado(silent);
    this._hideChargeOrb();
    this.action = null;
    this.actionT = 0;
    this.actionDur = 0;
    this.actionFlags = {};
    this.rigSpinYaw = 0;
  }

  _hideChargeOrb() {
    if (this.chargeOrb) {
      this.chargeOrb.group.visible = false;
      this.chargeOrb.light.intensity = 0;
    }
  }

  reset() {
    this._cancelAction(true);
    this._endVibration(true);
    this.pos.copy(this.spawn);
    this.vel.set(0, 0, 0);
    this.heading = 0;
    this.y = 0; this.vy = 0;
    this.grounded = true;
    this.landTimer = 0;
    this.speed = 0;
    this.movePhase = 0;
    this.rigSpinYaw = 0;
    for (const k of Object.keys(this.cooldowns)) this.cooldowns[k] = 0;
    this.curPose = idlePose(0);
    copyPose(this.crossfadeFrom, this.curPose);
    copyPose(this.targetPose, this.curPose);
    this.stateKey = 'loco';
    this.crossfadeT = 0.1;
    this.trailInit = false;
    this.wasSuper = false;
    this.root.position.set(this.pos.x, 0, this.pos.z);
    this.root.rotation.y = 0;
    this._applyPoseToRig(this.curPose, 0, 0, 0);
  }

  // ------------------------------------------------------------ combat events
  _updateActionEvents(dt) {
    if (!this.action) return;
    // Dedicated forward vector: _updateChargeOrb uses _tmpV for world positions.
    const f = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    if (this.action === 'attack1') {
      const idx = Math.floor((this.actionT - 0.025) / 0.05 + 1e-6);
      while (this.actionFlags.punchIndex < idx && this.actionFlags.punchIndex < 24) {
        this.actionFlags.punchIndex += 1;
        const n = this.actionFlags.punchIndex;
        if (n < 0) continue;
        const hand = n % 2 === 0 ? 'R' : 'L';
        this.game.onBarragePulse(this, n, hand);
      }
    } else if (this.action === 'attack2') {
      const charging = this.actionT < THROW_RELEASE;
      if (charging) this._updateChargeOrb(dt);
      else if (this.chargeOrb.group.visible) this._hideChargeOrb();
      if (!this.actionFlags.released && this.actionT >= THROW_RELEASE) {
        this.actionFlags.released = true;
        this._hideChargeOrb();
        const origin = this._tmpV2.set(this.pos.x, 1.42 + this.y, this.pos.z)
          .addScaledVector(f, 0.82)
          .addScaledVector(this._tmpV3.set(-Math.cos(this.heading), 0, Math.sin(this.heading)), 0.22);
        const aim = this.actionFlags.aimDummy;
        const dir = new THREE.Vector3();
        if (aim && aim.isTargetable()) {
          const tp = aim.getTargetPoint(new THREE.Vector3());
          dir.subVectors(tp, origin).normalize();
        } else {
          dir.copy(f);
        }
        this.game.spawnLightningProjectile(this, origin.clone(), dir);
      }
    } else if (this.action === 'attack3') {
      if (this.actionT < TORNADO_SPIN_END) {
        this.rigSpinYaw = tornadoSpinAngle(this.actionT);
        this.actionFlags.pulseTimer -= dt;
        if (this.actionT > 0.12 && this.actionFlags.pulseTimer <= 0) {
          this.actionFlags.pulseTimer = 0.26;
          this.game.onTornadoPulse(this);
        }
      } else {
        this.rigSpinYaw = TORNADO_TOTAL_SPIN;
        if (!this.actionFlags.exploded) {
          this.actionFlags.exploded = true;
          this._closeTornado();
          this.game.onTornadoExplosion(this);
        }
      }
    } else if (this.action === 'ultimate') {
      if (!this.actionFlags.triggered && this.actionT >= ULT_STOMP_AT) {
        this.actionFlags.triggered = true;
        this.game.onUltimateImpact(this);
      }
    }
  }

  _updateChargeOrb(dt) {
    const orb = this.chargeOrb;
    const p = clamp01(this.actionT / CHARGE_DURATION);
    orb.group.visible = true;
    const sc = 0.35 + 1.0 * smooth(p) + 0.05 * Math.sin(this.actionT * 38);
    orb.group.scale.setScalar(sc);
    orb.shell.rotation.y += dt * 9;
    orb.shell.rotation.x += dt * 5;
    orb.ring1.rotation.z += dt * 7;
    orb.ring2.rotation.y -= dt * 8;
    orb.light.intensity = 14 * p;
    orb.halo.material.opacity = 0.55 + 0.35 * p;
    this.orbArcTimer -= dt;
    if (this.orbArcTimer <= 0) {
      this.orbArcTimer = 0.035;
      this.root.updateWorldMatrix(true, true);
      orb.group.getWorldPosition(this._tmpV);
      const to = this._tmpV2.copy(this._tmpV).add(new THREE.Vector3(
        (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 1.0 + 0.2,
      ));
      this.effects.spawnArc({
        from: this._tmpV.clone(), to: to.clone(), color: 0xffd23f, color2: 0xfffbe0,
        jitter: 0.12, segments: 4, duration: 0.1, opacity: 0.85, clock: 'player', halo: false, endGlow: false,
      });
    }
  }

  // ------------------------------------------------------------------ update
  update(dt, input) {
    this.time += dt;
    // Cooldowns & vibration use the player's real-time clock.
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    if (this.vibration.active) {
      this.vibration.timeLeft -= dt;
      if (this.vibration.timeLeft <= 0) this._endVibration();
    }

    // Advance the active action timers.
    if (this.action) {
      this.actionT += dt;
      this._updateActionEvents(dt);
      if (this.actionT >= this.actionDur) {
        if (this.action === 'attack3') this._closeTornado();
        const finished = this.action;
        this._cancelAction();
        this.game.onPlayerActionEnd?.(this, finished);
      }
    }

    // ------------------------------------------------------------ movement
    const action = this.action;
    const control = action === 'attack1' ? 0.24 : (action === 'attack2' || action === 'attack3' || action === 'ultimate') ? 0 : 1;
    let targetVx = 0, targetVz = 0, wantsMove = false;
    if (input.active && control > 0) {
      const yaw = this.game.cameraYaw;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      // Screen-right when looking along camera forward.
      const rx = -Math.cos(yaw), rz = Math.sin(yaw);
      let dx = fx * input.y + rx * input.x;
      let dz = fz * input.y + rz * input.x;
      const dl = Math.hypot(dx, dz);
      if (dl > 1e-4) {
        dx /= dl; dz /= dl;
        let sp = speedForIntensity(input.intensity) * control;
        if (this.vibration.active) sp *= 1.08;
        if (action === 'attack1') sp = Math.min(sp, 4.6);
        targetVx = dx * sp; targetVz = dz * sp;
        wantsMove = true;
      }
    }
    const accelRate = wantsMove ? (this.grounded ? 11 : 4.2) : 13;
    const a = 1 - Math.exp(-accelRate * dt);
    this.vel.x += (targetVx - this.vel.x) * a;
    this.vel.z += (targetVz - this.vel.z) * a;
    if (Math.abs(this.vel.x) < 0.002) this.vel.x = 0;
    if (Math.abs(this.vel.z) < 0.002) this.vel.z = 0;

    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    resolveMovement(this.pos, this.radius, this.world.colliders, this.vibration.active);
    this.speed = Math.hypot(this.vel.x, this.vel.z);

    // Heading follows movement unless an action locks facing.
    const headingLocked = action === 'attack1' || action === 'attack2' || action === 'attack3' || action === 'ultimate';
    if (!headingLocked && this.speed > 0.35) {
      const targetYaw = Math.atan2(this.vel.x, this.vel.z);
      this.heading = dampAngle(this.heading, targetYaw, this.vibration.active ? 14 : 12, dt);
    }

    // Vertical motion / landing.
    if (!this.grounded) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        const impact = clamp(Math.abs(this.vy) / JUMP_IMPULSE, 0.3, 1.3);
        this.y = 0; this.vy = 0; this.grounded = true; this.landTimer = 0.24;
        this._onLand(impact);
      }
    } else if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - dt);
    }

    // ------------------------------------------------------------- animation
    const stateKey = action || (!this.grounded ? (this.vy > 0 ? 'jump' : 'fall') : (this.landTimer > 0 ? 'land' : 'loco'));
    if (stateKey !== this.stateKey) {
      copyPose(this.crossfadeFrom, this.curPose);
      this.crossfadeT = 0;
      this.stateKey = stateKey;
    }
    this._computeTargetPose(stateKey, dt);
    this.crossfadeT = Math.min(0.1, this.crossfadeT + dt);
    const alpha = smooth(this.crossfadeT / 0.1);
    if (this.crossfadeT >= 0.1) copyPose(this.curPose, this.targetPose);
    else blendInto(this.curPose, this.crossfadeFrom, this.targetPose, alpha);

    // Root transforms + additive vibration layer.
    this.root.position.set(this.pos.x, this.y, this.pos.z);
    this.root.rotation.y = this.heading;
    let jx = 0, jz = 0, roll = 0;
    if (this.vibration.active) {
      const jt = (this.jitterT += dt);
      jx = Math.sin(jt * 96) * 0.045 + Math.sin(jt * 151 + 1.3) * 0.024;
      jz = Math.cos(jt * 83 + 0.5) * 0.018;
      roll = Math.sin(jt * 118) * 0.022;
    }
    this._applyPoseToRig(this.curPose, jx, jz, roll);
    this.root.updateWorldMatrix(true, true);

    // --------------------------------------------------------------- VFX
    this._updateTrails(dt);
    this._updateVibrationFX(dt);
    this._updatePunchFX(dt);
  }

  _computeTargetPose(stateKey, dt) {
    const t = this.time;
    if (stateKey === 'loco') {
      if (this.speed > 0.18) {
        const rate = 2.2 + this.speed * 0.72 + Math.max(0, this.speed - 14) * 0.08;
        this.movePhase += rate * dt;
      }
      if (this.movePhase > 100 * TAU) this.movePhase -= 100 * TAU;
      const w = locoWeights(this.speed);
      const out = this.targetPose;
      // Reset then accumulate weighted poses.
      out.rigY = 0; out.rigPitch = 0; out.rigRoll = 0;
      for (const k of JOINT_NAMES) { out[k][0] = 0; out[k][1] = 0; out[k][2] = 0; }
      if (w[0] > 0) addWeighted(out, idlePose(t), w[0]);
      if (w[1] > 0) addWeighted(out, cyclePose(emptyPose(), WALK, this.movePhase, t), w[1]);
      if (w[2] > 0) addWeighted(out, cyclePose(emptyPose(), JOG, this.movePhase, t), w[2]);
      if (w[3] > 0) addWeighted(out, cyclePose(emptyPose(), RUN, this.movePhase, t), w[3]);
      if (w[4] > 0) addWeighted(out, cyclePose(emptyPose(), SUPER, this.movePhase, t), w[4]);
      return;
    }
    let p;
    switch (stateKey) {
      case 'jump': p = jumpPose(t); break;
      case 'fall': p = fallPose(t); break;
      case 'land': p = landPose(1 - this.landTimer / 0.24); break;
      case 'attack1': p = punchPose(this.actionT); break;
      case 'attack2': p = throwPose(this.actionT, t); break;
      case 'attack3': p = tornadoPose(this.actionT, t); break;
      case 'ultimate': p = ultimatePose(this.actionT, t); break;
      default: p = idlePose(t);
    }
    copyPose(this.targetPose, p);
  }

  _applyPoseToRig(pose, jx, jz, roll) {
    const joints = this.character.joints;
    for (const k of JOINT_NAMES) {
      const r = pose[k];
      joints[k].rotation.set(r[0], r[1], r[2]);
    }
    this.rig.position.set(jx, pose.rigY, jz);
    this.rig.rotation.set(pose.rigPitch, this.rigSpinYaw, pose.rigRoll + roll);
  }

  _anchorWorld(name, out) {
    this.character.anchors[name].getWorldPosition(out);
    return out;
  }

  _onLand(impact) {
    this.audio.land();
    this.game.shake(0.22 + 0.28 * impact);
    const c = this.effects;
    const ground = new THREE.Vector3(this.pos.x, 0.06, this.pos.z);
    c.spawnShockwave({ position: ground, radius: 2.6 + impact, duration: 0.42, color: 0xffd23f, color2: 0x6fe6ff, clock: 'player', thickness: 0.2, rings: 2 });
    c.spawnBurst({
      position: new THREE.Vector3(this.pos.x, 0.2, this.pos.z), count: 18, colors: [0xffd23f, 0xfff3b0, 0x7fe6ff],
      speed: 5.5 + impact * 2, spread: 3.2, life: 0.45, size: 0.2, gravity: -16, clock: 'player', upBias: 0.35,
    });
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * TAU;
      const from = new THREE.Vector3(this.pos.x + Math.cos(a) * 0.35, 0.12, this.pos.z + Math.sin(a) * 0.35);
      const to = new THREE.Vector3(this.pos.x + Math.cos(a) * (1.7 + Math.random()), 0.15 + Math.random() * 0.2, this.pos.z + Math.sin(a) * (1.7 + Math.random()));
      c.spawnArc({ from, to, color: 0xffd23f, color2: 0xfff7c8, jitter: 0.24, segments: 5, duration: 0.2, opacity: 0.9, clock: 'player', halo: false, endGlow: false });
    }
    c.spawnPointLight({ position: new THREE.Vector3(this.pos.x, 0.6, this.pos.z), color: 0xffd23f, intensity: 14 + 10 * impact, distance: 9, duration: 0.3, clock: 'player' });
    this.game.onPlayerLand?.(this, impact);
  }

  _updateTrails(dt) {
    const e = this.effects;
    const superActive = this.speed > 15.8 && !this.action;
    const emitters = ['back', 'elbowL', 'elbowR', 'heelL', 'heelR'];

    // Initialize trail anchors when first needed so arcs never streak across the map.
    if (!this.trailInit) {
      for (const k of emitters) this._anchorWorld(k, this.trailLast[k]);
      this.trailInit = true;
    }

    if (superActive) {
      if (!this.wasSuper) {
        this.wasSuper = true;
        this.game.onSuperRunStart?.(this);
      }
      this.superTrailTimer -= dt;
      if (this.superTrailTimer <= 0) {
        this.superTrailTimer = 0.05;
        for (const k of emitters) {
          const cur = this._anchorWorld(k, this._tmpV);
          const last = this.trailLast[k];
          const dist = cur.distanceTo(last);
          if (dist > 0.12) {
            if (dist < 5.5) {
              e.spawnArc({
                from: last.clone(), to: cur.clone(), color: 0xffd63f, color2: 0xfff8cf,
                jitter: 0.1 + Math.min(0.18, dist * 0.05), segments: 4, duration: 0.16, opacity: 0.88,
                clock: 'player', halo: k === 'back', endGlow: false,
              });
            }
            last.copy(cur);
          } else {
            last.copy(cur);
          }
        }
      }
      // Fire / speed ghost afterimages.
      this.superGhostTimer -= dt;
      if (this.superGhostTimer <= 0) {
        this.superGhostTimer = 0.075;
        e.spawnGhost({
          source: this.rig, filter: this.ghostCoreFilter, color: 0xffd23f, duration: 0.2,
          opacity: 0.27, clock: 'player',
        });
      }
    } else {
      this.wasSuper = false;
      this.superTrailTimer = 0;
      this.superGhostTimer = 0;
      for (const k of emitters) this._anchorWorld(k, this.trailLast[k]);
    }
  }

  _updateVibrationFX(dt) {
    if (!this.vibration.active) return;
    const e = this.effects;
    this.vibGhostTimer -= dt;
    if (this.vibGhostTimer <= 0) {
      this.vibGhostTimer = 0.05;
      e.spawnGhost({
        source: this.rig, filter: this.ghostCoreFilter, color: 0xffe56b, duration: 0.19,
        opacity: 0.3, clock: 'player',
      });
    }
    this.vibArcTimer -= dt;
    if (this.vibArcTimer <= 0) {
      this.vibArcTimer = 0.075 + Math.random() * 0.05;
      const from = new THREE.Vector3(
        this.pos.x + (Math.random() - 0.5) * 0.7, this.y + 0.7 + Math.random() * 1.0, this.pos.z + (Math.random() - 0.5) * 0.7,
      );
      const to = new THREE.Vector3(
        from.x + (Math.random() - 0.5) * 0.9, from.y + (Math.random() - 0.5) * 0.9, from.z + (Math.random() - 0.5) * 0.9,
      );
      e.spawnArc({
        from, to, color: 0xffe35a, color2: 0xe8fbff, jitter: 0.14, segments: 4, duration: 0.12,
        opacity: 0.7, clock: 'player', halo: false, endGlow: false,
      });
    }
  }

  _updatePunchFX(dt) {
    if (this.action !== 'attack1') return;
    const phase = (this.actionT / 0.05) * Math.PI;
    const s = Math.sin(phase);
    const useR = s >= 0;
    this.armGhostTimer -= dt;
    if (this.armGhostTimer <= 0) {
      this.armGhostTimer = 0.042;
      this.effects.spawnGhost({
        source: this.rig, filter: useR ? this.armFilterR : this.armFilterL,
        color: 0xffe45c, duration: 0.13, opacity: 0.44, clock: 'player',
      });
    }
  }
}
