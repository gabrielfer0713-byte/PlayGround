import * as THREE from 'three';

/**
 * world.js — The Helix Plaza arena: low-poly city backdrop, neon floor,
 * solid training obstacles and ambient wind/weather effects.
 *
 * Collision contract:
 *  - The floor is an infinite-feeling plane at y = 0; gameplay keeps the
 *    player inside a circular boundary (BOUNDARY_RADIUS).
 *  - Obstacles expose simple circle/AABB colliders. During Molecular Vibration
 *    the player ignores them but still clamps to the floor boundary.
 */

export const BOUNDARY_RADIUS = 36;
export const PLAYER_SPAWN = new THREE.Vector3(0, 0, 0);
export const DUMMY_SPAWNS = [
  new THREE.Vector3(0, 0, 14),
  new THREE.Vector3(-8, 0, 7),
  new THREE.Vector3(8, 0, 7),
  new THREE.Vector3(-17, 0, 1),
  new THREE.Vector3(17, 0, 1),
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;

// ------------------------------------------------------------------ textures
function makeWorldGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.3, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFloorTexture(renderer) {
  const S = 2048;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const C = S / 2;

  // Deep radial base
  const base = g.createRadialGradient(C, C, 40, C, C, C);
  base.addColorStop(0, '#1d3358');
  base.addColorStop(0.32, '#142544');
  base.addColorStop(0.72, '#0b1730');
  base.addColorStop(1, '#071022');
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);

  // Subtle hex grid
  const hr = 76;
  const hw = Math.sqrt(3) * hr;
  const hh = 1.5 * hr;
  g.strokeStyle = 'rgba(105,190,255,0.075)';
  g.lineWidth = 2;
  for (let row = -1; row < S / hh + 2; row++) {
    for (let col = -1; col < S / hw + 2; col++) {
      const cx = col * hw + (row & 1 ? hw / 2 : 0);
      const cy = row * hh;
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        const px = cx + Math.cos(a) * hr;
        const py = cy + Math.sin(a) * hr;
        if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.stroke();
    }
  }

  // Soft colored pools of light
  const pools = [
    [0.3, 0.7, 0.1, 'rgba(255,180,70,0.10)'],
    [0.72, 0.34, 0.16, 'rgba(50,200,255,0.10)'],
    [0.64, 0.82, 0.12, 'rgba(255,80,170,0.06)'],
  ];
  for (const [px, py, pr, color] of pools) {
    const rg = g.createRadialGradient(px * S, py * S, 0, px * S, py * S, pr * S);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, S, S);
  }

  g.save();
  g.translate(C, C);

  // Concentric tech rings
  const ring = (r, width, color, dash = null) => {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.setLineDash(dash || []);
    g.stroke();
    g.setLineDash([]);
  };
  ring(0.2 * C, 10, 'rgba(255,211,70,0.85)');
  ring(0.212 * C, 3, 'rgba(255,236,170,0.55)');
  ring(0.225 * C, 2, 'rgba(90,210,255,0.6)');
  ring(0.45 * C, 7, 'rgba(70,185,255,0.42)');
  ring(0.46 * C, 2, 'rgba(170,230,255,0.32)', [18, 16]);
  ring(0.66 * C, 4, 'rgba(255,180,70,0.36)', [40, 22]);
  ring(0.7 * C, 2, 'rgba(90,205,255,0.32)');
  ring(0.875 * C, 12, 'rgba(60,165,255,0.34)');
  ring(0.89 * C, 3, 'rgba(190,235,255,0.5)');
  ring(0.945 * C, 8, 'rgba(255,200,80,0.6)', [54, 26]);
  ring(0.985 * C, 14, 'rgba(70,210,255,0.6)');

  // Radial ticks + spokes
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    const major = i % 6 === 0;
    const r0 = major ? 0.455 * C : 0.89 * C;
    const r1 = major ? 0.47 * C : (i % 2 === 0 ? 0.91 * C : 0.9 * C);
    g.beginPath();
    g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    g.strokeStyle = major ? 'rgba(160,225,255,0.5)' : 'rgba(130,200,255,0.28)';
    g.lineWidth = major ? 4 : 2;
    g.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + Math.PI / 12;
    g.beginPath();
    g.moveTo(Math.cos(a) * 0.228 * C, Math.sin(a) * 0.228 * C);
    g.lineTo(Math.cos(a) * 0.45 * C, Math.sin(a) * 0.45 * C);
    g.strokeStyle = 'rgba(95,185,255,0.15)';
    g.lineWidth = 3;
    g.stroke();
  }

  // Four lane axes with chevrons pointing toward the center
  for (let axis = 0; axis < 4; axis++) {
    const a = (axis * Math.PI) / 2;
    const dx = Math.cos(a), dy = Math.sin(a);
    const nx = -dy, ny = dx;
    // Lane rails
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(dx * 0.24 * C + nx * side * 42, dy * 0.24 * C + ny * side * 42);
      g.lineTo(dx * 0.86 * C + nx * side * 42, dy * 0.86 * C + ny * side * 42);
      g.strokeStyle = axis % 2 === 0 ? 'rgba(255,205,80,0.38)' : 'rgba(90,205,255,0.38)';
      g.lineWidth = 5;
      g.setLineDash([38, 26]);
      g.stroke();
      g.setLineDash([]);
    }
    // Center dashed line
    g.beginPath();
    g.moveTo(dx * 0.24 * C, dy * 0.24 * C);
    g.lineTo(dx * 0.86 * C, dy * 0.86 * C);
    g.strokeStyle = 'rgba(200,230,255,0.22)';
    g.lineWidth = 4;
    g.setLineDash([20, 22]);
    g.stroke();
    g.setLineDash([]);
    // Chevrons
    for (let j = 0; j < 6; j++) {
      const r = (0.29 + j * 0.095) * C;
      const cx = dx * r, cy = dy * r;
      const size = 34;
      g.beginPath();
      g.moveTo(cx - dx * size - nx * size * 0.8, cy - dy * size - ny * size * 0.8);
      g.lineTo(cx, cy);
      g.lineTo(cx - dx * size + nx * size * 0.8, cy - dy * size + ny * size * 0.8);
      g.strokeStyle = axis % 2 === 0 ? 'rgba(255,214,96,0.7)' : 'rgba(108,222,255,0.7)';
      g.lineWidth = 8;
      g.lineJoin = 'miter';
      g.stroke();
    }
  }

  // Center dais glow disc
  const dais = g.createRadialGradient(0, 0, 0, 0, 0, 0.2 * C);
  dais.addColorStop(0, 'rgba(48,104,186,0.5)');
  dais.addColorStop(0.7, 'rgba(24,52,108,0.5)');
  dais.addColorStop(1, 'rgba(10,22,48,0.15)');
  g.fillStyle = dais;
  g.beginPath();
  g.arc(0, 0, 0.198 * C, 0, TAU);
  g.fill();

  // Lightning bolt crest
  const bolt = [
    [0.08, -0.72], [-0.32, -0.04], [-0.07, -0.01], [-0.2, 0.68],
    [0.35, -0.12], [0.09, -0.14], [0.3, -0.72],
  ];
  const bs = C * 0.2;
  g.save();
  g.shadowColor = 'rgba(255,205,55,0.85)';
  g.shadowBlur = 46;
  const grad = g.createLinearGradient(0, -bs, 0, bs);
  grad.addColorStop(0, '#fff7cf');
  grad.addColorStop(0.48, '#ffd43b');
  grad.addColorStop(1, '#ff9d27');
  g.fillStyle = grad;
  g.beginPath();
  bolt.forEach(([x, y], i) => {
    if (i === 0) g.moveTo(x * bs, y * bs); else g.lineTo(x * bs, y * bs);
  });
  g.closePath();
  g.fill();
  g.restore();
  // Inner outline ring around crest
  ring(0.145 * C, 4, 'rgba(255,240,185,0.45)', [12, 10]);
  ring(0.172 * C, 2, 'rgba(255,212,82,0.55)');

  // Danger arcs near the rim
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * TAU + 0.12;
    const a1 = a0 + 0.34;
    g.beginPath();
    g.arc(0, 0, 0.918 * C, a0, a1);
    g.strokeStyle = 'rgba(255,185,64,0.7)';
    g.lineWidth = 12;
    g.stroke();
  }

  g.restore();

  // Arena caption text
  g.fillStyle = 'rgba(160,220,255,0.5)';
  g.textAlign = 'center';
  g.font = '700 44px "Barlow Condensed", "Arial Narrow", sans-serif';
  g.fillText('HELIX PLAZA  //  SECTOR 07', C, S - 146);
  g.font = '600 28px "Rajdhani", "Arial Narrow", sans-serif';
  g.fillStyle = 'rgba(150,200,240,0.36)';
  g.fillText('SPEED FORCE CONTAINMENT GRID  ·  AUTHORIZED SPEEDSTERS ONLY', C, S - 102);
  g.save();
  g.translate(C, 142);
  g.fillText('HELIX PLAZA  //  SECTOR 07', 0, 0);
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function makeContainerTexture(baseColor, accentColor) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = baseColor;
  g.fillRect(0, 0, 512, 384);
  // Corrugated ribs
  for (let x = 0; x < 512; x += 32) {
    g.fillStyle = x % 64 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.16)';
    g.fillRect(x, 0, 12, 384);
  }
  // Frame
  g.strokeStyle = 'rgba(160,210,255,0.28)';
  g.lineWidth = 14;
  g.strokeRect(7, 7, 498, 370);
  // Hazard stripes bottom
  g.save();
  g.beginPath();
  g.rect(0, 306, 512, 62);
  g.clip();
  g.fillStyle = accentColor;
  g.fillRect(0, 306, 512, 62);
  g.fillStyle = 'rgba(8,14,28,0.9)';
  for (let x = -80; x < 620; x += 64) {
    g.beginPath();
    g.moveTo(x, 368);
    g.lineTo(x + 36, 368);
    g.lineTo(x + 92, 306);
    g.lineTo(x + 56, 306);
    g.closePath();
    g.fill();
  }
  g.restore();
  g.fillStyle = 'rgba(220,240,255,0.75)';
  g.font = '800 58px "Barlow Condensed", "Arial Narrow", sans-serif';
  g.fillText('CARGO 07', 36, 102);
  g.font = '600 26px "Rajdhani", "Arial Narrow", sans-serif';
  g.fillStyle = 'rgba(160,205,240,0.55)';
  g.fillText('CONTAINMENT UNIT · 2.4T', 38, 142);
  // Warning diamond
  g.save();
  g.translate(432, 108);
  g.rotate(Math.PI / 4);
  g.fillStyle = accentColor;
  g.fillRect(-34, -34, 68, 68);
  g.fillStyle = '#0a1122';
  g.font = '800 44px "Barlow Condensed", sans-serif';
  g.textAlign = 'center';
  g.fillText('!', 0, 16);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ------------------------------------------------------------------- sky
function buildSky(scene) {
  const skyGeo = new THREE.SphereGeometry(480, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x030614) },
      uMid: { value: new THREE.Color(0x111b4a) },
      uHorizon: { value: new THREE.Color(0x4a3a85) },
      uWarm: { value: new THREE.Color(0xff7a4d) },
      uGlowDir: { value: new THREE.Vector3(0.1, 0.12, 1.0).normalize() },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uWarm; uniform vec3 uGlowDir;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -1.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.3, h));
        col = mix(col, uTop, smoothstep(0.22, 0.78, h));
        // Warm sunset haze toward the far city + reactor glow
        float glow = pow(max(dot(d, uGlowDir), 0.0), 7.0);
        col += uWarm * glow * 0.42 * (1.0 - smoothstep(0.0, 0.42, h) * 0.5);
        col += vec3(0.18, 0.35, 0.62) * pow(max(dot(d, vec3(0.0, 0.04, 1.0)), 0.0), 22.0) * 0.55;
        // Thin stylised cloud bands near the horizon
        float band = sin(h * 46.0 + sin(d.x * 7.0) * 1.8 + d.z * 3.0) * 0.5 + 0.5;
        col += vec3(0.24, 0.2, 0.42) * smoothstep(0.72, 1.0, band) * (1.0 - smoothstep(0.02, 0.22, abs(h - 0.08))) * 0.16;
        // Below horizon darkens into the abyss
        col = mix(col, vec3(0.015, 0.025, 0.065), smoothstep(0.0, -0.22, h));
        // Faint dithering to avoid banding
        col += (hash(gl_FragCoord.xy) - 0.5) * 0.012;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  scene.add(sky);

  // Stars
  const rand = mulberry32(7331);
  const N = 520;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const az = rand() * TAU;
    const el = 0.08 + rand() * 1.35;
    const r = 430;
    pos[i * 3] = Math.cos(el) * Math.sin(az) * r;
    pos[i * 3 + 1] = Math.sin(el) * r;
    pos[i * 3 + 2] = Math.cos(el) * Math.cos(az) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xbfd8ff, size: 1.55, sizeAttenuation: false, transparent: true, opacity: 0.85,
    depthWrite: false, fog: false, toneMapped: false,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Low-poly ringed moon / planet
  const moon = new THREE.Group();
  const moonMat = new THREE.MeshStandardMaterial({
    color: 0xa8b8ee, emissive: 0x33447a, emissiveIntensity: 0.85, flatShading: true,
    roughness: 0.95, metalness: 0, fog: false,
  });
  const moonMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(21, 2), moonMat);
  moon.add(moonMesh);
  const ringGeo = new THREE.RingGeometry(27, 39, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x8fa4ff, transparent: true, opacity: 0.4, side: THREE.DoubleSide,
    depthWrite: false, fog: false, toneMapped: false,
  });
  const moonRing = new THREE.Mesh(ringGeo, ringMat);
  moonRing.rotation.x = Math.PI / 2.45;
  moonRing.rotation.y = 0.35;
  moon.add(moonRing);
  moon.position.set(-96, 88, 228);
  scene.add(moon);

  // Distant Speed Force gateway ring on the horizon
  const gate = new THREE.Group();
  const gt = new THREE.TorusGeometry(25, 0.95, 8, 80);
  const gm = new THREE.MeshBasicMaterial({ color: 0x3fdcff, toneMapped: false, fog: false });
  gate.add(new THREE.Mesh(gt, gm));
  const gt2 = new THREE.TorusGeometry(17.5, 0.45, 6, 64);
  const gm2 = new THREE.MeshBasicMaterial({ color: 0xffd34d, toneMapped: false, fog: false });
  const inner = new THREE.Mesh(gt2, gm2);
  inner.rotation.z = 0.35;
  gate.add(inner);
  const discMat = new THREE.MeshBasicMaterial({
    color: 0x57c8ff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(17, 48), discMat);
  disc.position.z = -0.3;
  gate.add(disc);
  // Radial pylons on the ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 5.5, 1.5),
      i % 2 === 0 ? gm : gm2,
    );
    pillar.position.set(Math.cos(a) * 25, Math.sin(a) * 25, 0.2);
    pillar.rotation.z = a;
    gate.add(pillar);
  }
  gate.position.set(8, 41, 178);
  scene.add(gate);
}

// -------------------------------------------------------------- city backdrop
function buildCity(scene) {
  const rand = mulberry32(90210);
  const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
  const buildingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.82, metalness: 0.22, flatShading: true,
  });
  const palette = [0x0b1730, 0x101c3c, 0x141b3b, 0x0d2338, 0x181a3e, 0x0a142a];
  const buildings = [];
  const count = 112;
  let guard = 0;
  while (buildings.length < count && guard++ < 2000) {
    const a = rand() * TAU;
    const r = 58 + Math.pow(rand(), 0.8) * 100;
    // Keep a dramatic corridor clear for the gateway ring.
    const front = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
    if (Math.abs(front) < 0.26 && r < 148) continue;
    const w = 5 + rand() * 9;
    const d = 5 + rand() * 9;
    const h = 9 + Math.pow(rand(), 1.65) * (r > 95 ? 68 : 46);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    // Avoid overlapping towers
    if (buildings.some((b) => Math.hypot(b.x - x, b.z - z) < (Math.max(b.w, b.d) + Math.max(w, d)) * 0.62)) continue;
    buildings.push({ x, z, w, d, h, a, color: palette[Math.floor(rand() * palette.length)] });
  }
  const inst = new THREE.InstancedMesh(buildingGeo, buildingMat, buildings.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  buildings.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2 - 2.4, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, col.setHex(b.color));
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.instanceColor.needsUpdate = true;
  inst.frustumCulled = false;
  scene.add(inst);

  // Horizontal neon bands wrapped around the towers.
  const bands = [];
  const strips = [];
  const bandColors = [0x34d9ff, 0x34d9ff, 0xffb347, 0xffb347, 0xff4f9a, 0x79aaff, 0xffe066];
  buildings.forEach((b) => {
    const n = 1 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const y = -2.4 + b.h * (0.18 + rand() * 0.7);
      bands.push({
        x: b.x, y, z: b.z, w: b.w + 0.22, h: 0.25 + rand() * 0.35, d: b.d + 0.22,
        color: bandColors[Math.floor(rand() * bandColors.length)],
      });
    }
    if (b.h > 24 && rand() > 0.3) {
      const sx = b.x > 0 ? -1 : 1;
      const sz = b.z > 0 ? -1 : 1;
      strips.push({
        x: b.x + sx * (b.w / 2 + 0.12), y: -2.4 + b.h * 0.5 + 1.5, z: b.z + sz * (b.d / 2 + 0.12),
        w: 0.26, h: b.h * (0.45 + rand() * 0.3), d: 0.26,
        color: bandColors[Math.floor(rand() * bandColors.length)],
      });
    }
  });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const bandMesh = new THREE.InstancedMesh(buildingGeo, neonMat, bands.length);
  bands.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    bandMesh.setMatrixAt(i, dummy.matrix);
    bandMesh.setColorAt(i, col.setHex(b.color));
  });
  bandMesh.instanceMatrix.needsUpdate = true;
  bandMesh.instanceColor.needsUpdate = true;
  bandMesh.frustumCulled = false;
  scene.add(bandMesh);

  const stripMesh = new THREE.InstancedMesh(buildingGeo, neonMat, strips.length);
  strips.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    stripMesh.setMatrixAt(i, dummy.matrix);
    stripMesh.setColorAt(i, col.setHex(b.color));
  });
  stripMesh.instanceMatrix.needsUpdate = true;
  stripMesh.instanceColor.needsUpdate = true;
  stripMesh.frustumCulled = false;
  scene.add(stripMesh);

  // Dark ground beneath the city
  const groundGeo = new THREE.PlaneGeometry(900, 900);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x040814, roughness: 0.95, metalness: 0.1 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -2.6;
  scene.add(ground);
}

// ------------------------------------------------------------- arena pieces
function makePylon(ctx, x, z, { color = 0x4ce4ff, height = 3.5, radius = 0.95, light = false } = {}) {
  const { glowTex, world } = ctx;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x13213d, roughness: 0.42, metalness: 0.75, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b2a4c, roughness: 0.5, metalness: 0.65, flatShading: true });
  const glowMat = new THREE.MeshBasicMaterial({ color, toneMapped: false });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.38, radius * 1.55, 0.42, 8), baseMat);
  base.position.y = 0.21;
  base.castShadow = true; base.receiveShadow = true;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.74, radius * 0.96, height - 0.85, 8), darkMat);
  shaft.position.y = 0.42 + (height - 0.85) / 2;
  shaft.castShadow = true; shaft.receiveShadow = true;
  g.add(shaft);

  // Neon rings + vertical light slit
  for (const ry of [0.72, height * 0.6, height - 0.7]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, 0.12, 8, 1, true), glowMat);
    band.position.y = ry;
    g.add(band);
  }
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.1, height * 0.36, 0.08), glowMat);
  slit.position.set(0, height * 0.48, radius * 0.86);
  g.add(slit);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.94, radius * 0.7, 0.26, 8), baseMat);
  cap.position.y = height - 0.44;
  cap.castShadow = true;
  g.add(cap);

  // Floating energy crystal
  const crystalMat = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 2.2, roughness: 0.2, metalness: 0.2, flatShading: true,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), crystalMat);
  crystal.position.y = height + 0.35;
  crystal.scale.y = 1.5;
  g.add(crystal);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  }));
  sprite.scale.setScalar(2.6);
  sprite.position.y = height + 0.35;
  g.add(sprite);

  let pointLight = null;
  if (light) {
    pointLight = new THREE.PointLight(color, 26, 15, 2);
    pointLight.position.y = height + 0.3;
    g.add(pointLight);
  }
  world.add(g);
  world.pulsing.push({ crystal, sprite, light: pointLight, baseY: height + 0.35, phase: Math.random() * TAU, baseIntensity: 26 });
  world.colliders.push({ type: 'circle', x, z, r: radius * 1.08, height });
}

function makeContainer(ctx, x, z, { w = 3.6, h = 2.3, d = 2.7, baseColor = '#20355e', accent = '#ffb13d' } = {}) {
  const { world } = ctx;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const tex = makeContainerTexture(baseColor, accent);
  const sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.55 });
  const plainMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(baseColor).multiplyScalar(0.8), roughness: 0.55, metalness: 0.6 });
  const mats = [sideMat, sideMat, plainMat, plainMat, sideMat, sideMat];
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  box.position.y = h / 2;
  box.castShadow = true; box.receiveShadow = true;
  g.add(box);
  // Roof frame
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2f4a78, roughness: 0.4, metalness: 0.75 });
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, 0.16), frameMat);
    rail.position.set(0, h + 0.02, sz * (d / 2 - 0.1));
    g.add(rail);
  }
  // Small hazard beacon
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0xffb13d, toneMapped: false }));
  beacon.position.set(w / 2 - 0.55, h + 0.16, 0);
  g.add(beacon);
  world.add(g);
  world.colliders.push({ type: 'box', minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, height: h });
}

function makeCratePair(ctx, x, z, size = 1.55) {
  const { world } = ctx;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const mat = new THREE.MeshStandardMaterial({ color: 0x24324f, roughness: 0.55, metalness: 0.5, flatShading: true });
  const makeCrate = (sx, sy, sz, px, py, pz, tint = 0xffc24d) => {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const crate = new THREE.Mesh(geo, mat);
    crate.position.set(px, py, pz);
    crate.castShadow = true; crate.receiveShadow = true;
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: tint, transparent: true, opacity: 0.85, toneMapped: false }),
    );
    crate.add(edges);
    g.add(crate);
  };
  makeCrate(size, size, size, 0, size / 2, 0);
  makeCrate(size * 0.72, size * 0.72, size * 0.72, 0.18, size + size * 0.36, -0.1, 0x5fe4ff);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(size * 0.8, 0.08, 0.04), new THREE.MeshBasicMaterial({ color: 0x5fe4ff, toneMapped: false }));
  strip.position.set(0, size * 0.66, size / 2 + 0.02);
  g.add(strip);
  world.add(g);
  world.colliders.push({ type: 'box', minX: x - size / 2, maxX: x + size / 2, minZ: z - size / 2, maxZ: z + size / 2, height: size * 1.7 });
}

function makeBarricade(ctx, x, z, length = 7, color = 0xff9e3d) {
  const { world } = ctx;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const steel = new THREE.MeshStandardMaterial({ color: 0x1a2744, roughness: 0.45, metalness: 0.72, flatShading: true });
  const neon = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, length), steel);
  base.position.y = 0.18;
  base.castShadow = true; base.receiveShadow = true;
  g.add(base);
  // Glowing energy core between rails
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, length - 0.9), neon);
  core.position.y = 0.95;
  g.add(core);
  const coreGlow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, length - 0.7), new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  coreGlow.position.y = 0.95;
  g.add(coreGlow);
  for (const sz of [-1, 0, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.78, 0.34), steel);
    post.position.set(0, 0.89, sz * (length / 2 - 0.2));
    post.castShadow = true;
    g.add(post);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.38), neon);
    lamp.position.set(0, 1.6, sz * (length / 2 - 0.2));
    g.add(lamp);
  }
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, length), steel);
  topRail.position.y = 1.58;
  topRail.castShadow = true;
  g.add(topRail);
  world.add(g);
  world.colliders.push({ type: 'box', minX: x - 0.48, maxX: x + 0.48, minZ: z - length / 2, maxZ: z + length / 2, height: 1.8 });
}

function makeLightMast(ctx, angle, color = 0xffd23f) {
  const { world } = ctx;
  const r = 42.5;
  const x = Math.cos(angle) * r;
  const z = Math.sin(angle) * r;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = -angle + Math.PI / 2; // arm points toward arena center
  const mat = new THREE.MeshStandardMaterial({ color: 0x17233f, roughness: 0.45, metalness: 0.75, flatShading: true });
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 0.8, 8), mat);
  foot.position.y = 0.4;
  g.add(foot);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 9.2, 8), mat);
  pole.position.y = 4.8;
  pole.castShadow = true;
  g.add(pole);
  // Arm points along local -Z? Rotate group so local +X? Compute arm toward center in local space:
  // Group's +Z axis after rotation points toward world (-cos angle, 0, -sin angle)? We'll simply place
  // the lamp in local +Z and orient using lookAt below.
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 2.8), mat);
  arm.position.set(0, 9.25, 1.1);
  g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.9), mat);
  head.position.set(0, 9.12, 2.35);
  g.add(head);
  const lampMat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.64), lampMat);
  lamp.position.set(0, 8.94, 2.35);
  g.add(lamp);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: ctx.glowTex, color, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  }));
  halo.scale.setScalar(3.8);
  halo.position.set(0, 8.9, 2.35);
  g.add(halo);
  // Point the arm toward the arena center.
  g.lookAt(0, 0, 0);
  world.add(g);
}

// ---------------------------------------------------------------------- build
export function buildWorld(scene, renderer) {
  const world = {
    colliders: [],
    pulsing: [],
    time: 0,
  };
  // Obstacle builders call world.add(group); forward that to the scene.
  world.add = (object) => { scene.add(object); return world; };
  const glowTex = makeWorldGlowTexture();
  const ctx = { world, glowTex };
  const rand = mulberry32(4242);

  scene.fog = new THREE.FogExp2(0x0a1030, 0.0052);
  buildSky(scene);

  // --- Lighting
  const hemi = new THREE.HemisphereLight(0x89a8ff, 0x1a1436, 1.35);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe4bf, 2.4);
  key.position.set(-20, 42, -16);
  key.target.position.set(0, 0, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -44;
  key.shadow.camera.right = 44;
  key.shadow.camera.top = 44;
  key.shadow.camera.bottom = -44;
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 100;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.035;
  key.shadow.radius = 2.5;
  scene.add(key, key.target);
  const rimLight = new THREE.DirectionalLight(0x55b8ff, 1.25);
  rimLight.position.set(18, 24, 34);
  rimLight.target.position.set(0, 0, -4);
  scene.add(rimLight, rimLight.target);
  const warmRim = new THREE.DirectionalLight(0xff7d4f, 0.55);
  warmRim.position.set(24, 12, -22);
  scene.add(warmRim);

  // --- City
  buildCity(scene);

  // --- Arena floor
  const floorTex = makeFloorTexture(renderer);
  const floorGeo = new THREE.CircleGeometry(40, 96);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex, roughness: 0.56, metalness: 0.4,
    emissive: 0x2b3f66, emissiveMap: floorTex, emissiveIntensity: 0.32,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  scene.add(floor);

  const apronGeo = new THREE.RingGeometry(40, 56, 96);
  apronGeo.rotateX(-Math.PI / 2);
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x070f20, roughness: 0.8, metalness: 0.35 });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.position.y = -0.04;
  apron.receiveShadow = true;
  scene.add(apron);

  // Outer rim torus + neon inlay ring marking the playable boundary
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x172746, roughness: 0.35, metalness: 0.85, flatShading: true });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(40.25, 0.55, 8, 96), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.22;
  scene.add(rim);
  const rimNeonMat = new THREE.MeshBasicMaterial({ color: 0x45dcff, toneMapped: false });
  const rimNeon = new THREE.Mesh(new THREE.TorusGeometry(39.72, 0.085, 6, 128), rimNeonMat);
  rimNeon.rotation.x = Math.PI / 2;
  rimNeon.position.y = 0.07;
  scene.add(rimNeon);
  world.rimNeonMat = rimNeonMat;

  // Short rim posts every 30 degrees
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.85, 0.42), rimMat);
    post.position.set(Math.cos(a) * 40.25, 0.55, Math.sin(a) * 40.25);
    post.rotation.y = -a;
    scene.add(post);
  }

  // --- Light masts around the apron
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + Math.PI / 8;
    makeLightMast(ctx, a, i % 2 === 0 ? 0xffcf55 : 0x56dcff);
  }

  // --- Dummy target pads on the floor
  const padGeo = new THREE.RingGeometry(1.35, 1.52, 40);
  padGeo.rotateX(-Math.PI / 2);
  const padInnerGeo = new THREE.RingGeometry(1.0, 1.06, 40);
  padInnerGeo.rotateX(-Math.PI / 2);
  DUMMY_SPAWNS.forEach((p) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffb347, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const ring = new THREE.Mesh(padGeo, mat);
    ring.position.set(p.x, 0.025, p.z);
    scene.add(ring);
    const innerMat = mat.clone();
    innerMat.opacity = 0.35;
    const inner = new THREE.Mesh(padInnerGeo, innerMat);
    inner.position.set(p.x, 0.026, p.z);
    scene.add(inner);
    world.pulsing.push({ padMat: mat, padInnerMat: innerMat, phase: p.x * 0.2 + p.z * 0.13 });
  });

  // --- Solid obstacles (colliders + visuals)
  makePylon(ctx, -5.3, 8.9, { color: 0xffd23f, height: 3.7, radius: 0.92, light: true });
  makePylon(ctx, 5.3, 8.9, { color: 0x53e3ff, height: 3.7, radius: 0.92, light: true });
  makeContainer(ctx, -12.5, -1.6, { baseColor: '#1e355f', accent: '#ffb13d' });
  makeContainer(ctx, 12.5, -4.0, { baseColor: '#26365e', accent: '#53e3ff' });
  makeBarricade(ctx, -21.8, 10.0, 7.2, 0xff9e3d);
  makeBarricade(ctx, 21.8, 10.0, 7.2, 0x55dfff);
  makeCratePair(ctx, -4.9, -16.2, 1.55);
  makeCratePair(ctx, 4.9, -16.2, 1.55);
  makePylon(ctx, -12.4, 23.0, { color: 0xff6bb0, height: 3.4, radius: 0.9 });
  makePylon(ctx, 12.4, 23.0, { color: 0xffd23f, height: 3.4, radius: 0.9 });

  // --- Ambient wind streaks + floating dust motes (world clock)
  const WIND_N = 74;
  const windPos = new Float32Array(WIND_N * 6);
  const windSeeds = [];
  for (let i = 0; i < WIND_N; i++) {
    windSeeds.push({
      x: -44 + rand() * 88, y: 0.35 + rand() * 11.5, z: -38 + rand() * 76,
      speed: 5.5 + rand() * 8.5, len: 1.1 + rand() * 3.2, wobble: rand() * TAU,
      slant: (rand() - 0.5) * 0.07,
    });
  }
  const windGeo = new THREE.BufferGeometry();
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
  const windMat = new THREE.LineBasicMaterial({
    color: 0x9fdcff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  });
  const windLines = new THREE.LineSegments(windGeo, windMat);
  windLines.frustumCulled = false;
  scene.add(windLines);

  const MOTE_N = 130;
  const motePos = new Float32Array(MOTE_N * 3);
  const moteColors = new Float32Array(MOTE_N * 3);
  const moteSeeds = [];
  const cA = new THREE.Color(0xffd76a), cB = new THREE.Color(0x7fe6ff), tmpC = new THREE.Color();
  for (let i = 0; i < MOTE_N; i++) {
    moteSeeds.push({
      x: -42 + rand() * 84, y: 0.25 + rand() * 13, z: -40 + rand() * 80,
      speed: 0.9 + rand() * 2.4, phase: rand() * TAU, drift: 0.15 + rand() * 0.4,
    });
    tmpC.copy(cA).lerp(cB, rand());
    moteColors[i * 3] = tmpC.r; moteColors[i * 3 + 1] = tmpC.g; moteColors[i * 3 + 2] = tmpC.b;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColors, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.16, map: glowTex, transparent: true, opacity: 0.75, vertexColors: true,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  let windClock = 0;

  function updateWind(dt) {
    windClock += dt;
    for (let i = 0; i < WIND_N; i++) {
      const s = windSeeds[i];
      const span = 92;
      let x = ((s.x + windClock * s.speed + 46) % span + span) % span - 46;
      const y = s.y + Math.sin(windClock * 0.55 + s.wobble) * 0.35;
      const z = s.z + Math.sin(windClock * 0.31 + s.wobble) * 0.6;
      const x2 = x - s.len;
      const y2 = y + s.slant * s.len * 4;
      windPos[i * 6] = x; windPos[i * 6 + 1] = y; windPos[i * 6 + 2] = z;
      windPos[i * 6 + 3] = x2; windPos[i * 6 + 4] = y2; windPos[i * 6 + 5] = z + 0.12;
    }
    windGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i < MOTE_N; i++) {
      const s = moteSeeds[i];
      const span = 88;
      const x = ((s.x + windClock * s.speed + 44) % span + span) % span - 44;
      motePos[i * 3] = x;
      motePos[i * 3 + 1] = s.y + Math.sin(windClock * s.drift * 2 + s.phase) * 0.9;
      motePos[i * 3 + 2] = s.z + Math.cos(windClock * s.drift + s.phase) * 0.8;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }
  updateWind(0.01);

  /** worldDt is 0 during Time Stop, so wind, neon pulses and crystals freeze. */
  function update(worldDt, worldTime) {
    world.time = worldTime;
    updateWind(worldDt);
    for (const p of world.pulsing) {
      if (p.crystal) {
        p.crystal.rotation.y = worldTime * 1.15 + p.phase;
        p.crystal.position.y = p.baseY + Math.sin(worldTime * 2.1 + p.phase) * 0.13;
        if (p.sprite) p.sprite.material.opacity = 0.62 + Math.sin(worldTime * 3 + p.phase) * 0.14;
        if (p.light) p.light.intensity = p.baseIntensity * (0.85 + 0.15 * Math.sin(worldTime * 3 + p.phase));
      }
      if (p.padMat) {
        p.padMat.opacity = 0.42 + Math.sin(worldTime * 2.4 + p.phase) * 0.16;
        p.padInnerMat.opacity = 0.28 + Math.sin(worldTime * 2.4 + p.phase + 1.2) * 0.12;
      }
    }
    world.rimNeonMat.color.setHSL(0.52 + Math.sin(worldTime * 0.6) * 0.015, 0.9, 0.62);
  }

  // Every light also illuminates render layer 1 (the speedster). During Time
  // Stop the frozen world is graded on layer 0 and the hero is drawn separately
  // on layer 1; without this the hero would lose all scene lighting.
  scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });

  return { ...world, update, floorTex, padGeo };
}

// -------------------------------------------------------------- collision math
/**
 * Push a ground position (Vector3, only x/z mutated) out of circular obstacles
 * and solid AABBs, then clamp it inside the floor boundary. When
 * `ignoreObstacles` is true (Molecular Vibration) only the boundary applies.
 * Returns true when an obstacle blocked movement.
 */
export function resolveMovement(pos, radius, colliders, ignoreObstacles = false) {
  let blocked = false;
  if (!ignoreObstacles) {
    for (const c of colliders) {
      if (c.type === 'circle') {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = radius + c.r;
        const d2 = dx * dx + dz * dz;
        if (d2 < minDist * minDist) {
          const d = Math.sqrt(d2);
          if (d > 1e-5) {
            pos.x = c.x + (dx / d) * minDist;
            pos.z = c.z + (dz / d) * minDist;
          } else {
            pos.x = c.x + minDist;
            pos.z = c.z;
          }
          blocked = true;
        }
      } else if (c.type === 'box') {
        const exMinX = c.minX - radius, exMaxX = c.maxX + radius;
        const exMinZ = c.minZ - radius, exMaxZ = c.maxZ + radius;
        if (pos.x > exMinX && pos.x < exMaxX && pos.z > exMinZ && pos.z < exMaxZ) {
          // Inside expanded box. If we are inside the box core, push out via the nearest face.
          const insideCore = pos.x > c.minX && pos.x < c.maxX && pos.z > c.minZ && pos.z < c.maxZ;
          if (insideCore) {
            const dl = pos.x - c.minX, dr = c.maxX - pos.x;
            const dt = pos.z - c.minZ, db = c.maxZ - pos.z;
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) pos.x = c.minX - radius;
            else if (m === dr) pos.x = c.maxX + radius;
            else if (m === dt) pos.z = c.minZ - radius;
            else pos.z = c.maxZ + radius;
          } else {
            // Circle-vs-corner / edge: compare with closest point on the box.
            const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
            const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
            const dx = pos.x - cx;
            const dz = pos.z - cz;
            const d2 = dx * dx + dz * dz;
            if (d2 < radius * radius) {
              const d = Math.sqrt(d2);
              if (d > 1e-5) {
                const push = radius - d;
                pos.x += (dx / d) * push;
                pos.z += (dz / d) * push;
              } else {
                // Exactly on the edge: push along the shallowest axis.
                const left = pos.x - exMinX, right = exMaxX - pos.x;
                const top = pos.z - exMinZ, bottom = exMaxZ - pos.z;
                const m = Math.min(left, right, top, bottom);
                if (m === left) pos.x = exMinX;
                else if (m === right) pos.x = exMaxX;
                else if (m === top) pos.z = exMinZ;
                else pos.z = exMaxZ;
              }
            }
          }
          blocked = true;
        }
      }
    }
  }
  // Floor boundary — ALWAYS enforced, even while phasing, so nobody falls off.
  const maxR = BOUNDARY_RADIUS - radius;
  const len = Math.hypot(pos.x, pos.z);
  if (len > maxR) {
    const k = maxR / len;
    pos.x *= k;
    pos.z *= k;
    blocked = true;
  }
  return blocked;
}
