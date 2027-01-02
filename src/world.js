import * as THREE from 'three';
import {
  BUILDING_PALETTES, mulberry32, toTexture,
  makeWorldGlowTexture, makeGroundTexture, makeFacadeTexture, makeSkylineTexture,
} from './worldTextures.js';
import {
  buildParkHouse, buildFountain, addParkBenches, addParkLamps, buildSuburbanHouse,
} from './worldProps.js';

/**
 * world.js — Central Park City: a daytime low-poly city built around a large
 * central park with the Regular Show-style park house, fountain, benches and
 * trees. Three building heights (tall / medium / small) in four colours
 * (gray / red / blue / yellow) ring the park, with suburban houses south of it.
 *
 * Collision contract:
 *  - Ground is the y = 0 plane; gameplay clamps to BOUNDARY_RADIUS.
 *  - Buildings, houses, the park house, fountain, trees, benches and lamps
 *    expose simple circle / AABB colliders.
 */

export const BOUNDARY_RADIUS = 36;
export const PLAYER_SPAWN = new THREE.Vector3(0, 0, 0);
export const DUMMY_SPAWNS = [
  new THREE.Vector3(0, 0, 5.5),
  new THREE.Vector3(-9, 0, -9),
  new THREE.Vector3(9, 0, -9),
  new THREE.Vector3(-15, 0, 4),
  new THREE.Vector3(15, 0, 4),
];

const TAU = Math.PI * 2;

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.04, ...opts });
}

// ------------------------------------------------------------------- sky
function buildSky(scene) {
  const skyGeo = new THREE.SphereGeometry(480, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(0x2357a0) },
      uMid: { value: new THREE.Color(0x6fa9e0) },
      uHorizon: { value: new THREE.Color(0xffd9b3) },
      uWarm: { value: new THREE.Color(0xffa36a) },
      uGlowDir: { value: new THREE.Vector3(0.32, 0.3, 0.9).normalize() },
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
        vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.28, h));
        col = mix(col, uTop, smoothstep(0.18, 0.82, h));
        // warm sun haze
        float glow = pow(max(dot(d, uGlowDir), 0.0), 7.0);
        col += uWarm * glow * 0.42 * (1.0 - smoothstep(0.0, 0.45, h) * 0.55);
        // sun disc
        float sun = pow(max(dot(d, uGlowDir), 0.0), 260.0);
        col += vec3(1.0, 0.9, 0.72) * sun * 0.85;
        // soft cloud bands near the horizon
        float band = sin(h * 34.0 + sin(d.x * 6.0) * 1.5 + d.z * 2.4) * 0.5 + 0.5;
        float cloud = smoothstep(0.74, 1.0, band) * (1.0 - smoothstep(0.03, 0.26, abs(h - 0.1)));
        col = mix(col, vec3(1.0, 0.96, 0.92), cloud * 0.28);
        // below horizon haze
        col = mix(col, vec3(0.64, 0.74, 0.83), smoothstep(0.0, -0.18, h));
        col += (hash(gl_FragCoord.xy) - 0.5) * 0.01;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.renderOrder = -10;
  scene.add(sky);
}

function buildClouds(scene) {
  const rand = mulberry32(9001);
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mat = std(0xffffff, {
    roughness: 1, metalness: 0, flatShading: true,
    emissive: 0xdce8f5, emissiveIntensity: 0.45, fog: false,
  });
  const puffs = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU + rand() * 0.35;
    const r = 85 + rand() * 95;
    const y = 48 + rand() * 34;
    const cx = Math.cos(a) * r;
    const cz = Math.sin(a) * r;
    const s = 0.8 + rand() * 0.8;
    const n = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      puffs.push({
        x: cx + (k - (n - 1) / 2) * 5.5 * s + (rand() - 0.5) * 3,
        y: y + (rand() - 0.5) * 2.2,
        z: cz + (rand() - 0.5) * 4,
        sx: (5.5 + rand() * 4) * s, sy: (2.1 + rand() * 1.4) * s, sz: (4.2 + rand() * 3) * s,
      });
    }
  }
  const mesh = new THREE.InstancedMesh(geo, mat, puffs.length);
  const dummy = new THREE.Object3D();
  puffs.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(p.sx, p.sy, p.sz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
}

function buildSkyline(scene, renderer) {
  const rand = mulberry32(7713);
  const tex = makeSkylineTexture(renderer);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.02, color: 0xffffff });
  const list = [];
  const colors = [0xb9c4d3, 0xc9b9b5, 0xb7c7d9, 0xd6c7a9, 0xaab7c8];
  let guard = 0;
  while (list.length < 76 && guard++ < 600) {
    const a = rand() * TAU;
    const r = 56 + Math.pow(rand(), 0.85) * 78;
    const w = 7 + rand() * 8;
    const d = 7 + rand() * 8;
    const h = 12 + Math.pow(rand(), 1.35) * 34;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    // keep the inner ring free of overlapping city buildings
    if (Math.abs(x) < 39 && Math.abs(z) < 39 && r < 47) continue;
    list.push({
      x, z, w, d, h, rot: rand() * 0.5,
      color: colors[Math.floor(rand() * colors.length)],
    });
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  list.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2 - 0.1, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.rotation.set(0, b.rot, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, col.setHex(b.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
}

// ------------------------------------------------------------- city buildings
function buildCityBuilding(ctx, spec) {
  const { scene, renderer } = ctx;
  const { x, z, w, d, h, variant, color, rot = 0 } = spec;
  const p = BUILDING_PALETTES[color];
  const key = `${color}:${variant}`;
  if (!ctx.facadeCache.has(key)) {
    const sideTex = makeFacadeTexture(color, variant, false, renderer);
    const frontTex = makeFacadeTexture(color, variant, true, renderer);
    const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.82, metalness: 0.03 });
    const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.82, metalness: 0.03 });
    const roofMat = std(p.roof, { roughness: 0.9 });
    const bottomMat = std(0x3a3d44, { roughness: 0.95 });
    ctx.facadeCache.set(key, { sideMat, frontMat, roofMat, bottomMat });
  }
  const mats = ctx.facadeCache.get(key);
  const mesh = new THREE.Mesh(
    ctx.boxGeo,
    [mats.sideMat, mats.sideMat, mats.roofMat, mats.bottomMat, mats.frontMat, mats.sideMat],
  );
  mesh.position.set(x, h / 2, z);
  mesh.rotation.y = rot;
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Local detail transform
  const c = Math.cos(rot), s = Math.sin(rot);
  const put = (lx, ly, lz, sx, sy, sz, colHex, rotZ = 0) => {
    const wx = x + lx * c + lz * s;
    const wz = z - lx * s + lz * c;
    ctx.addBox(wx, ly, wz, sx, sy, sz, colHex, rot, rotZ);
  };

  // roof cap / parapet
  put(0, h + 0.14, 0, w + 0.34, 0.28, d + 0.34, p.roof);
  // rooftop mechanical boxes + antenna
  put(w * 0.22, h + 0.54, -d * 0.16, Math.min(2.0, w * 0.28), 0.52, Math.min(1.6, d * 0.26), 0x8b929d);
  put(-w * 0.2, h + 0.42, d * 0.12, 1.0, 0.32, 0.85, 0x9aa2ad);
  if (variant === 'tall') {
    put(-w * 0.24, h + 1.45, d * 0.08, 0.09, 2.3, 0.09, 0x4d545f);
    put(-w * 0.24, h + 2.2, d * 0.08, 0.85, 0.06, 0.06, 0x4d545f);
  }
  if (variant !== 'small') {
    put(w * 0.2, h + 0.86, d * 0.16, 0.9, 0.5, 0.9, 0x7b838e);
  }

  // storefront / entrance awning + steps on the +Z face
  const frontZ = d / 2;
  const awnY = variant === 'small' ? 2.42 : 2.72;
  const awnW = Math.min(w * 0.56, 3.3);
  put(0, awnY, frontZ + 0.44, awnW, 0.17, 0.9, p.awning);
  put(0, awnY - 0.24, frontZ + 0.86, 0.09, 0.36, 0.09, p.dark);
  put(-awnW * 0.44, awnY - 0.24, frontZ + 0.86, 0.09, 0.36, 0.09, p.dark);
  put(awnW * 0.44, awnY - 0.24, frontZ + 0.86, 0.09, 0.36, 0.09, p.dark);
  put(0, 0.09, frontZ + 0.38, 2.75, 0.18, 0.74, p.step);
  put(0, 0.26, frontZ + 0.16, 2.3, 0.16, 0.42, p.step);
  // side AC / vents
  put(w / 2 + 0.07, h * 0.45, -d * 0.15, 0.12, 0.8, 1.15, 0x9aa2ac);

  // collider
  const quarter = Math.abs(Math.abs(rot) - Math.PI / 2) < 0.25;
  const halfX = (quarter ? d : w) / 2 + 0.15;
  const halfZ = (quarter ? w : d) / 2 + 0.15;
  ctx.world.colliders.push({
    type: 'box', minX: x - halfX, maxX: x + halfX,
    minZ: z - halfZ, maxZ: z + halfZ, height: h,
  });
}

// ------------------------------------------------------------------ trees
function addRoundTree(ctx, x, z, s, collider = true) {
  ctx.trunks.push({ x, y: 0.9 * s, z, sx: s, sy: 1.8 * s, sz: s, color: 0x6f4a32 });
  const greens = [0x4c8b3e, 0x5a9c49, 0x427b37, 0x63a552];
  const base = greens[Math.floor(ctx.rand() * greens.length)];
  const alt = greens[Math.floor(ctx.rand() * greens.length)];
  ctx.leaves.push({ x, y: 2.55 * s, z, sx: 1.38 * s, sy: 1.15 * s, sz: 1.38 * s, color: base });
  ctx.leaves.push({
    x: x - 0.78 * s, y: 2.05 * s, z: z + 0.25 * s,
    sx: 0.95 * s, sy: 0.85 * s, sz: 0.95 * s, color: alt,
  });
  ctx.leaves.push({
    x: x + 0.72 * s, y: 2.15 * s, z: z - 0.32 * s,
    sx: 1.0 * s, sy: 0.88 * s, sz: 1.0 * s, color: base,
  });
  ctx.leaves.push({
    x: x + 0.12 * s, y: 3.18 * s, z: z + 0.12 * s,
    sx: 0.88 * s, sy: 0.78 * s, sz: 0.88 * s, color: 0x6dac5a,
  });
  if (collider) ctx.world.colliders.push({ type: 'circle', x, z, r: 0.55 * s, height: 2.6 * s });
}

function addPineTree(ctx, x, z, s, collider = true) {
  ctx.trunks.push({ x, y: 0.85 * s, z, sx: s * 0.9, sy: 1.7 * s, sz: s * 0.9, color: 0x5e402d });
  ctx.pines.push({ x, y: 2.15 * s, z, sx: 1.35 * s, sy: 1.55 * s, sz: 1.35 * s, color: 0x38703c });
  ctx.pines.push({ x, y: 3.05 * s, z, sx: 1.02 * s, sy: 1.35 * s, sz: 1.02 * s, color: 0x417b43 });
  ctx.pines.push({ x, y: 3.85 * s, z, sx: 0.7 * s, sy: 1.1 * s, sz: 0.7 * s, color: 0x4b884b });
  if (collider) ctx.world.colliders.push({ type: 'circle', x, z, r: 0.5 * s, height: 3.2 * s });
}

function buildInstanced(ctx, geo, mat, items, { castShadow = true, receiveShadow = true } = {}) {
  if (!items.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  items.forEach((it, i) => {
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    dummy.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (it.color !== undefined) mesh.setColorAt(i, col.setHex(it.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.frustumCulled = false;
  ctx.scene.add(mesh);
  return mesh;
}

// ====================================================================== build
export function buildWorld(scene, renderer) {
  const world = { colliders: [], pulsing: [], time: 0 };
  const rand = mulberry32(31415);
  const glowTex = makeWorldGlowTexture();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  const ctx = {
    scene, renderer, world, glowTex, rand, boxGeo,
    details: [], trunks: [], leaves: [], pines: [],
    bushItems: [], flowerItems: [], fountainJets: [],
    facadeCache: new Map(),
    addBox(x, y, z, sx, sy, sz, color, rotY = 0, rotZ = 0) {
      ctx.details.push({ x, y, z, sx, sy, sz, color, ry: rotY, rz: rotZ });
    },
    addFlower(x, y, z, size, color) {
      ctx.flowerItems.push({ x, y, z, size, color });
    },
    addBush(x, z, scale, color) {
      ctx.bushItems.push({ x, z, scale, color });
    },
  };

  // ---------------------------------------------------------------- atmosphere
  scene.fog = new THREE.Fog(0xc8d9e7, 62, 215);
  buildSky(scene);
  buildClouds(scene);
  buildSkyline(scene, renderer);

  const hemi = new THREE.HemisphereLight(0xdcecff, 0x8a7b66, 1.18);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.65);
  sun.position.set(-32, 48, -24);
  sun.target.position.set(0, 0, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -46;
  sun.shadow.camera.right = 46;
  sun.shadow.camera.top = 46;
  sun.shadow.camera.bottom = -46;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0x9fc8ff, 0.5);
  fill.position.set(28, 22, 34);
  scene.add(fill);

  // ---------------------------------------------------------------- ground
  const groundTex = makeGroundTexture(renderer);
  const groundGeo = new THREE.PlaneGeometry(180, 180);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94, metalness: 0.02 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = 0;
  ground.receiveShadow = true;
  scene.add(ground);
  const outerGeo = new THREE.PlaneGeometry(720, 720);
  outerGeo.rotateX(-Math.PI / 2);
  const outer = new THREE.Mesh(outerGeo, std(0x3d434e, { roughness: 0.97 }));
  outer.position.y = -0.06;
  scene.add(outer);

  // ---------------------------------------------------------------- city ring
  const N = 0, S = Math.PI, E = -Math.PI / 2, W = Math.PI / 2;
  const cityBuildings = [
    // north row (fronts face south toward the park)
    { x: -32, z: -32, w: 8.4, d: 8.0, h: 22, variant: 'tall', color: 'gray', rot: N },
    { x: -19, z: -32, w: 8.0, d: 7.6, h: 20, variant: 'tall', color: 'blue', rot: N },
    { x: -6, z: -32, w: 7.6, d: 7.2, h: 12.5, variant: 'medium', color: 'yellow', rot: N },
    { x: 6, z: -32, w: 8.2, d: 7.6, h: 23, variant: 'tall', color: 'red', rot: N },
    { x: 19, z: -32, w: 7.6, d: 7.2, h: 13.5, variant: 'medium', color: 'gray', rot: N },
    { x: 32, z: -32, w: 8.0, d: 7.8, h: 19, variant: 'tall', color: 'yellow', rot: N },
    // south corners
    { x: -32, z: 32, w: 7.4, d: 7.0, h: 6.8, variant: 'small', color: 'blue', rot: S },
    { x: 32, z: 32, w: 7.4, d: 7.0, h: 7.2, variant: 'small', color: 'red', rot: S },
    // east column
    { x: 32, z: -19, w: 7.2, d: 7.0, h: 6.9, variant: 'small', color: 'gray', rot: E },
    { x: 32, z: -6, w: 8.0, d: 7.4, h: 21, variant: 'tall', color: 'blue', rot: E },
    { x: 32, z: 6, w: 7.8, d: 7.4, h: 12.8, variant: 'medium', color: 'yellow', rot: E },
    { x: 32, z: 19, w: 7.6, d: 7.2, h: 11.5, variant: 'medium', color: 'red', rot: E },
    // west column
    { x: -32, z: -19, w: 7.8, d: 7.4, h: 12.2, variant: 'medium', color: 'red', rot: W },
    { x: -32, z: -6, w: 8.2, d: 7.6, h: 20.5, variant: 'tall', color: 'gray', rot: W },
    { x: -32, z: 6, w: 7.8, d: 7.2, h: 11.8, variant: 'medium', color: 'blue', rot: W },
    { x: -32, z: 19, w: 7.2, d: 7.0, h: 7.1, variant: 'small', color: 'yellow', rot: W },
  ];
  for (const spec of cityBuildings) buildCityBuilding(ctx, spec);

  // -------------------------------------------------------- suburban houses
  const houseSpecs = [
    {
      x: -19, z: 32, w: 5.7, d: 4.8, wall: '#ead6b2', wallLine: '#cab68e',
      wallHi: 'rgba(255,252,240,0.55)', roofColor: 0x8b4737, roofDark: 0x6b3328,
      doorColor: 0x2f7873, accent: '#2f7873', shutterColor: 0x3c6d69,
    },
    {
      x: -6, z: 32, w: 5.6, d: 4.5, wall: '#bd6f63', wallLine: '#98544b',
      wallHi: 'rgba(255,232,220,0.45)', roofColor: 0x4d5666, roofDark: 0x373f4c,
      doorColor: 0xf0d9b2, accent: '#f0d9b2', shutterColor: 0x3b4351,
    },
    {
      x: 6, z: 32, w: 5.8, d: 4.9, wall: '#9dbdd4', wallLine: '#7c9cb4',
      wallHi: 'rgba(240,250,255,0.5)', roofColor: 0x5f4436, roofDark: 0x453024,
      doorColor: 0xd9a53a, accent: '#d9a53a', shutterColor: 0x3f5568,
    },
    {
      x: 19, z: 32, w: 5.6, d: 4.6, wall: '#e5c86f', wallLine: '#c2a64f',
      wallHi: 'rgba(255,252,232,0.55)', roofColor: 0x704736, roofDark: 0x503124,
      doorColor: 0x7e3f2d, accent: '#7e3f2d', shutterColor: 0x5f4630,
    },
  ];
  for (const spec of houseSpecs) buildSuburbanHouse(ctx, spec);

  // -------------------------------------------------------------- park props
  buildParkHouse(ctx);
  buildFountain(ctx);
  addParkBenches(ctx);
  addParkLamps(ctx);

  // -------------------------------------------------------------- park trees
  const parkTrees = [
    [-4.8, -7.0, 1.05], [4.8, -6.5, 1.0], [10.5, -5.0, 0.95], [-10.5, -5.5, 1.0],
    [-12.8, -9.5, 0.9], [12.5, -9.5, 0.95], [15.0, -3.0, 0.9], [-15.0, -3.0, 0.95],
    [6.0, 5.5, 1.0], [10.0, 10.5, 0.92], [-13.0, 8.5, 0.95], [13.5, 9.0, 1.0],
    [-7.0, 17.3, 0.9], [7.5, 17.5, 0.9],
  ];
  for (const [tx, tz, ts] of parkTrees) addRoundTree(ctx, tx, tz, ts, true);
  // corner conifers
  for (const [tx, tz] of [[-13.8, -13.8], [13.8, -13.8], [-13.8, 13.8], [13.8, 13.8]]) {
    addPineTree(ctx, tx, tz, 0.92, true);
  }
  // yard trees between the south houses
  for (const [tx, tz] of [[-25.5, 28.4], [-12.5, 28.5], [12.5, 28.5], [25.5, 28.4]]) {
    addRoundTree(ctx, tx, tz, 0.78, false);
  }

  // ------------------------------------------------------------- park flowers
  const beds = [
    [-3.4, 9.2, 1.0, 2.0, 0.1], [3.4, 9.2, 1.0, 2.0, -0.1],
    [-11.6, 3.0, 2.4, 1.1, -0.45], [4.6, -3.5, 1.15, 2.2, 0.05],
    [-4.5, -4.0, 1.15, 2.0, -0.05], [12.5, 3.0, 1.9, 1.0, 0.5],
    [-12.8, 13.8, 1.8, 0.95, 0.35],
  ];
  const flowerColors = [0xff6a7f, 0xffd447, 0xfff2e4, 0xd98bff, 0xff9a4d];
  for (const [bx, bz, rx, rz, rot] of beds) {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < 26; i++) {
      const a = rand() * TAU;
      const rr = Math.sqrt(rand());
      const lx = Math.cos(a) * rx * rr * 0.84;
      const lz = Math.sin(a) * rz * rr * 0.84;
      const fx = bx + lx * c + lz * s;
      const fz = bz - lx * s + lz * c;
      ctx.addFlower(fx, 0.24 + rand() * 0.08, fz, 0.1 + rand() * 0.05,
        flowerColors[Math.floor(rand() * flowerColors.length)]);
    }
    ctx.addBush(bx, bz, 0.35, 0x3f7a3c);
  }
  // a few scattered bushes along the park edge / gates
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.18;
    const r = 19.7;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 2.2 || Math.abs(z) < 2.2) continue;
    if (Math.abs(x) < 5.5 && z > 6) continue;
    ctx.addBush(x, z, 0.42 + rand() * 0.18, 0x3e7b3b);
  }

  // ---------------------------------------------------------------- instancing
  // details: all small boxes (trim, steps, awnings, roof units, railings...)
  const detailMat = std(0xffffff, { roughness: 0.68, metalness: 0.08 });
  buildInstanced(ctx, boxGeo, detailMat, ctx.details);
  // trees
  const trunkMat = std(0xffffff, { roughness: 0.9 });
  const leafMat = std(0xffffff, { roughness: 0.88, flatShading: true });
  buildInstanced(ctx, new THREE.CylinderGeometry(0.17, 0.27, 1, 7), trunkMat, ctx.trunks);
  buildInstanced(ctx, new THREE.IcosahedronGeometry(1, 1), leafMat, ctx.leaves);
  buildInstanced(ctx, new THREE.ConeGeometry(1, 1, 8), leafMat, ctx.pines);
  // bushes
  buildInstanced(ctx, new THREE.IcosahedronGeometry(1, 1), leafMat,
    ctx.bushItems.map((b) => ({
      x: b.x, y: b.scale * 0.46, z: b.z,
      sx: b.scale * 1.08, sy: b.scale * 0.72, sz: b.scale * 1.08, color: b.color,
    })));
  // flowers
  const flowerMat = std(0xffffff, { roughness: 0.6, emissive: 0x2a1a05, emissiveIntensity: 0.15 });
  buildInstanced(ctx, new THREE.OctahedronGeometry(1, 0), flowerMat,
    ctx.flowerItems.map((f) => ({
      x: f.x, y: f.y, z: f.z,
      sx: f.size, sy: f.size * 0.9, sz: f.size, color: f.color,
    })), { castShadow: false });

  // -------------------------------------------------------------- dummy pads
  const padGeo = new THREE.RingGeometry(1.35, 1.52, 40);
  padGeo.rotateX(-Math.PI / 2);
  const padInnerGeo = new THREE.RingGeometry(1.0, 1.06, 40);
  padInnerGeo.rotateX(-Math.PI / 2);
  DUMMY_SPAWNS.forEach((p) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffc65c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const ring = new THREE.Mesh(padGeo, mat);
    ring.position.set(p.x, 0.045, p.z);
    scene.add(ring);
    const innerMat = mat.clone();
    innerMat.color.setHex(0xffe6a8);
    innerMat.opacity = 0.38;
    const inner = new THREE.Mesh(padInnerGeo, innerMat);
    inner.position.set(p.x, 0.047, p.z);
    scene.add(inner);
    world.pulsing.push({ padMat: mat, padInnerMat: innerMat, phase: p.x * 0.2 + p.z * 0.13 });
  });
  // extra rings at the four cardinal park gates (pure decoration)
  const gateMat = new THREE.MeshBasicMaterial({
    color: 0xfff1c4, transparent: true, opacity: 0.35, side: THREE.DoubleSide,
    depthWrite: false, toneMapped: false,
  });
  for (const [gx, gz] of [[0, -20.5], [0, 20.5], [-20.5, 0], [20.5, 0]]) {
    const gate = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.78, 36), gateMat);
    gate.rotation.x = -Math.PI / 2;
    gate.position.set(gx, 0.035, gz);
    scene.add(gate);
  }

  // ------------------------------------------------------------ ambient motes
  const MOTE_N = 90;
  const motePos = new Float32Array(MOTE_N * 3);
  const moteSeeds = [];
  for (let i = 0; i < MOTE_N; i++) {
    moteSeeds.push({
      x: -18 + rand() * 36,
      z: -19 + rand() * 38,
      y: 0.7 + rand() * 3.4,
      phase: rand() * TAU,
      speed: 0.25 + rand() * 0.55,
      amp: 0.4 + rand() * 1.0,
    });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.18, map: glowTex, color: 0xffe6ae, transparent: true, opacity: 0.62,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  function updateMotes(t) {
    for (let i = 0; i < MOTE_N; i++) {
      const s = moteSeeds[i];
      motePos[i * 3] = s.x + Math.sin(t * s.speed + s.phase) * s.amp;
      motePos[i * 3 + 1] = s.y + Math.sin(t * s.speed * 1.7 + s.phase * 1.6) * 0.35;
      motePos[i * 3 + 2] = s.z + Math.cos(t * s.speed * 0.8 + s.phase) * s.amp;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }
  updateMotes(0);

  function update(worldDt, worldTime) {
    world.time = worldTime;
    updateMotes(worldTime);
    for (const jet of ctx.fountainJets) {
      const k = 1 + Math.sin(worldTime * 4.2 + jet.phase) * (jet.amp || 0.08);
      jet.mesh.scale.y = k;
      if (jet.baseX !== undefined) jet.mesh.position.x = jet.baseX + Math.sin(worldTime * 2.1 + jet.phase) * 0.03;
    }
    for (const p of world.pulsing) {
      if (p.padMat) {
        p.padMat.opacity = 0.46 + Math.sin(worldTime * 2.4 + p.phase) * 0.15;
        p.padInnerMat.opacity = 0.3 + Math.sin(worldTime * 2.4 + p.phase + 1.2) * 0.1;
      }
    }
  }

  // Every light also illuminates render layer 1 (the hero) during Time Stop.
  scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });

  return { ...world, update, groundTex, padGeo };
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
