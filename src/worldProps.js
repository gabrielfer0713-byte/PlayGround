import * as THREE from 'three';
import {
  makeSidingTexture, makeBrickTexture, makeWoodTexture,
} from './worldTextures.js';

/**
 * worldProps.js — Hand-built park and residential landmarks for the city map:
 *  - The Regular Show-style park house (two storeys, front gable, porch,
 *    chimneys, attic window, shutters, railings and steps)
 *  - Tiered park fountain with animated jets
 *  - Slatted park benches, lamp posts, mailbox
 *  - Suburban houses along the south street
 */

const TAU = Math.PI * 2;

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.04, ...opts });
}

function addDirectBox(parent, geo, mat, pos, rot = null, cast = true) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...pos);
  if (rot) mesh.rotation.set(...rot);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function gablePrism(width, depth, height, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: false, steps: 1, curveSegments: 1,
  });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function gableShape(width, height, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

// Local -> world helper for 90-degree / arbitrary Y rotations.
function localToWorld(ox, oz, rotY, lx, lz) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  return [ox + lx * c + lz * s, oz - lx * s + lz * c];
}

// ============================================================ park house
export function buildParkHouse(ctx) {
  const { scene, renderer } = ctx;
  const ox = 0, oz = 13.5;
  const mats = {
    wall: new THREE.MeshStandardMaterial({
      map: makeSidingTexture('#e6cc9d', '#c7a97a', 'rgba(255,248,228,0.55)', renderer),
      roughness: 0.85, metalness: 0.02,
    }),
    roof: std(0x764430, { roughness: 0.88 }),
    roofDark: std(0x553022, { roughness: 0.9 }),
    stone: std(0x9a968d, { roughness: 0.92 }),
    brick: new THREE.MeshStandardMaterial({
      map: makeBrickTexture('#ad5a41', '#d3b59c', renderer), roughness: 0.92,
    }),
    deck: new THREE.MeshStandardMaterial({
      map: makeWoodTexture('#b98a5b', '#8a613b', renderer), roughness: 0.82,
    }),
    glass: std(0xa9dcf5, { roughness: 0.16, metalness: 0.32, emissive: 0x2b5878, emissiveIntensity: 0.35 }),
    door: std(0x7d3427, { roughness: 0.62 }),
    doorDark: std(0x59231b, { roughness: 0.7 }),
    trim: std(0xfff5e2, { roughness: 0.6 }),
    brass: std(0xf2c247, { roughness: 0.28, metalness: 0.7 }),
  };

  const group = new THREE.Group();
  group.position.set(ox, 0, oz);
  scene.add(group);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const direct = (mat, x, y, z, sx, sy, sz, rot = null) => {
    const m = addDirectBox(group, boxGeo, mat, [x, y, z], rot);
    m.scale.set(sx, sy, sz);
    return m;
  };

  // Local detail helper (instanced boxes, world coordinates).
  const det = (lx, ly, lz, sx, sy, sz, color, rotY = 0, rotZ = 0) => {
    ctx.addBox(ox + lx, ly, oz + lz, sx, sy, sz, color, rotY, rotZ);
  };
  const C = {
    trim: 0xfff5e2, roof: 0x764430, roofDark: 0x553022, deck: 0x8a613b,
    stone: 0xcbc4b6, door: 0x7d3427, doorDark: 0x59231b, brass: 0xf2c247,
    glass: 0xa9dcf5, shutter: 0x5f3d2a, brick: 0x9c4b37, metal: 0x3a3f47,
  };

  // --- foundation + body
  direct(mats.stone, 0, 0.27, 0.05, 8.9, 0.54, 6.5);
  direct(mats.wall, 0, 3.35, 0, 8.4, 5.6, 6.0);

  // corner boards + floor belt line on the front
  det(-4.18, 3.35, -3.04, 0.2, 5.6, 0.16, C.trim);
  det(4.18, 3.35, -3.04, 0.2, 5.6, 0.16, C.trim);
  det(0, 3.28, -3.04, 8.42, 0.16, 0.14, C.trim);
  det(-4.2, 3.35, 3.02, 0.18, 5.6, 0.14, C.trim);
  det(4.2, 3.35, 3.02, 0.18, 5.6, 0.14, C.trim);

  // --- gable roof + front gable wall
  const roof = gablePrism(9.75, 6.95, 2.8, mats.roof);
  roof.position.set(0, 6.15, 0);
  group.add(roof);
  const gableFront = gableShape(8.42, 2.5, mats.wall);
  gableFront.material.side = THREE.DoubleSide;
  gableFront.position.set(0, 6.15, -3.05);
  group.add(gableFront);
  const gableBack = gableShape(8.42, 2.5, mats.wall);
  gableBack.position.set(0, 6.15, 3.05);
  gableBack.rotation.y = Math.PI;
  group.add(gableBack);

  // white bargeboards along the front roof slopes
  const slopeLen = Math.hypot(4.875, 2.8);
  const slopeAng = Math.atan2(2.8, 4.875);
  det(-2.44, 7.55, -3.5, slopeLen, 0.17, 0.14, C.trim, 0, slopeAng);
  det(2.44, 7.55, -3.5, slopeLen, 0.17, 0.14, C.trim, 0, -slopeAng);

  // --- brick chimney on the left slope with cap + flues
  const chimney = direct(mats.brick, -2.75, 8.0, 1.15, 1.0, 2.8, 1.0);
  chimney.castShadow = true;
  det(-2.75, 9.46, 1.15, 1.22, 0.18, 1.22, 0x7d5c50);
  det(-2.98, 9.68, 1.15, 0.3, 0.34, 0.3, 0x8d4d3d);
  det(-2.5, 9.68, 1.15, 0.3, 0.34, 0.3, 0x8d4d3d);

  // --- attic round window (front gable)
  const atticTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 20), mats.trim);
  atticTrim.rotation.x = Math.PI / 2;
  atticTrim.position.set(0, 7.18, -3.09);
  group.add(atticTrim);
  const atticGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 20), mats.glass);
  atticGlass.rotation.x = Math.PI / 2;
  atticGlass.position.set(0, 7.18, -3.14);
  group.add(atticGlass);
  det(0, 7.18, -3.23, 0.05, 0.72, 0.05, C.trim);
  det(0, 7.18, -3.23, 0.72, 0.05, 0.05, C.trim);

  // --- helper for a framed, mullioned window on a front wall
  const frontWindow = (lx, ly, w, h, shutters = false, planter = false) => {
    const lz = -3.02;
    det(lx, ly, lz - 0.05, w + 0.24, h + 0.24, 0.12, C.trim);
    det(lx, ly, lz - 0.13, w, h, 0.06, C.glass);
    det(lx, ly, lz - 0.18, 0.055, h, 0.05, C.trim);
    det(lx, ly, lz - 0.18, w, 0.055, 0.05, C.trim);
    det(lx, ly - h / 2 - 0.13, lz - 0.1, w + 0.36, 0.12, 0.22, C.trim);
    if (shutters) {
      det(lx - w / 2 - 0.28, ly, lz - 0.03, 0.32, h + 0.16, 0.08, C.shutter);
      det(lx + w / 2 + 0.28, ly, lz - 0.03, 0.32, h + 0.16, 0.08, C.shutter);
    }
    if (planter) {
      det(lx, ly - h / 2 - 0.35, lz - 0.24, w + 0.14, 0.2, 0.26, 0x7a4b30);
      for (let i = 0; i < 5; i++) {
        const fx = lx - w * 0.4 + (i / 4) * w * 0.8;
        ctx.addFlower(ox + fx, ly - h / 2 - 0.2, oz + lz - 0.25, 0.11,
          i % 2 ? 0xff6b82 : 0xffd75e);
      }
    }
  };

  // side window (rotated 90°)
  const sideWindow = (side, ly, lz, w = 0.92, h = 1.32) => {
    const lx = side * 4.26;
    det(lx, ly, lz, 0.12, h + 0.24, w + 0.24, C.trim, Math.PI / 2);
    det(lx + side * 0.06, ly, lz, 0.06, h, w, C.glass, Math.PI / 2);
    det(lx + side * 0.1, ly, lz, 0.05, h, 0.055, C.trim, Math.PI / 2);
    det(lx + side * 0.1, ly, lz, 0.05, 0.055, w, C.trim, Math.PI / 2);
    det(lx + side * 0.04, ly - h / 2 - 0.13, lz, 0.22, 0.12, w + 0.36, C.trim, Math.PI / 2);
    det(lx, ly + h / 2 + 0.3, lz, 0.16, 0.2, w + 0.3, C.trim, Math.PI / 2);
  };

  // second floor front windows + side windows
  frontWindow(-2.25, 4.62, 0.95, 1.3, true);
  frontWindow(2.25, 4.62, 0.95, 1.3, true);
  sideWindow(-1, 4.62, 0.45);
  sideWindow(1, 4.62, 0.45);

  // first floor front windows with flower boxes
  frontWindow(-2.35, 1.95, 1.05, 1.35, true, true);
  frontWindow(2.35, 1.95, 1.05, 1.35, true, true);
  sideWindow(-1, 1.95, 0.45, 0.95, 1.3);
  sideWindow(1, 1.95, 0.45, 0.95, 1.3);

  // --- front door + frame + panels + knob
  det(0, 1.62, -3.05, 1.28, 2.34, 0.14, C.trim);
  det(0, 1.56, -3.15, 1.02, 2.15, 0.1, C.door);
  det(0, 2.15, -3.21, 0.68, 0.66, 0.05, C.glass);
  det(0, 2.15, -3.25, 0.045, 0.66, 0.05, C.trim);
  det(0, 2.15, -3.25, 0.68, 0.045, 0.05, C.trim);
  det(-0.24, 1.05, -3.215, 0.36, 0.72, 0.05, C.doorDark);
  det(0.24, 1.05, -3.215, 0.36, 0.72, 0.05, C.doorDark);
  det(0.39, 1.49, -3.24, 0.09, 0.16, 0.09, C.brass);
  det(0, 2.92, -3.12, 1.5, 0.16, 0.22, C.trim);

  // --- porch deck + skirt
  const deck = direct(mats.deck, 0, 0.225, -4.1, 5.9, 0.45, 2.25);
  deck.receiveShadow = true;
  det(0, 0.16, -5.24, 5.92, 0.28, 0.1, C.roofDark);
  // porch steps
  det(0, 0.18, -5.42, 2.5, 0.36, 0.46, C.stone);
  det(0, 0.12, -5.85, 2.5, 0.24, 0.46, C.stone);
  det(0, 0.06, -6.28, 2.5, 0.12, 0.46, C.stone);
  // step side cheeks
  det(-1.31, 0.15, -5.85, 0.12, 0.3, 1.3, C.roofDark);
  det(1.31, 0.15, -5.85, 0.12, 0.3, 1.3, C.roofDark);

  // --- porch columns, roof and pediment
  for (const sx of [-2.78, 2.78]) {
    det(sx, 1.96, -5.02, 0.17, 3.02, 0.17, C.trim);
    det(sx, 0.56, -5.02, 0.27, 0.14, 0.27, C.trim);
    det(sx, 3.38, -5.02, 0.28, 0.14, 0.28, C.trim);
    det(sx, 1.96, -3.28, 0.17, 3.02, 0.17, C.trim);
  }
  det(0, 3.57, -4.14, 6.45, 0.22, 2.55, C.roof);
  det(0, 3.55, -5.42, 6.55, 0.2, 0.12, C.trim);
  det(-3.22, 3.55, -4.14, 0.12, 0.2, 2.55, C.trim);
  det(3.22, 3.55, -4.14, 0.12, 0.2, 2.55, C.trim);
  const porchGable = gableShape(6.35, 0.66, mats.roof);
  porchGable.position.set(0, 3.66, -5.44);
  group.add(porchGable);
  det(0, 3.6, -5.5, 6.45, 0.1, 0.12, C.trim);

  // --- porch railings with balusters
  const rail = (lx, lz, sx, sz, len, alongX) => {
    det(lx, 1.32, lz, alongX ? len : 0.09, 0.09, alongX ? 0.09 : len, C.trim);
    det(lx, 0.7, lz, alongX ? len : 0.09, 0.09, alongX ? 0.09 : len, C.trim);
    const n = Math.max(2, Math.round(len / 0.4));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      if (alongX) det(lx + t * len, 1.01, lz, 0.06, 0.58, 0.06, C.trim);
      else det(lx, 1.01, lz + t * len, 0.06, 0.58, 0.06, C.trim);
    }
  };
  rail(-2.82, -4.12, 0, 0, 1.85, false);
  rail(2.82, -4.12, 0, 0, 1.85, false);
  rail(-2.08, -5.01, 0, 0, 1.4, true);
  rail(2.08, -5.01, 0, 0, 1.4, true);

  // --- foundation bushes and flowers around the house
  const bushSpots = [
    [-3.5, -5.75, 0.72], [-2.65, -5.95, 0.58], [2.65, -5.95, 0.6], [3.55, -5.7, 0.74],
    [-4.55, -3.8, 0.66], [-4.65, -1.2, 0.62], [4.55, -3.8, 0.66], [4.65, -1.2, 0.62],
    [-4.5, 1.9, 0.6], [4.5, 1.9, 0.6], [-4.1, 3.55, 0.64], [4.1, 3.55, 0.64],
  ];
  for (const [bx, bz, bs] of bushSpots) {
    ctx.addBush(ox + bx, oz + bz, bs, 0x3f7a3c);
  }
  for (let i = 0; i < 10; i++) {
    const bx = -3.2 + i * 0.71;
    ctx.addFlower(ox + bx, 0.18, oz - 6.75 + Math.sin(i * 1.7) * 0.14, 0.1,
      i % 3 === 0 ? 0xffe16b : (i % 3 === 1 ? 0xff7f93 : 0xfff6ec));
  }

  // --- mailbox by the front path
  det(3.15, 0.62, -6.9, 0.1, 1.24, 0.1, 0x6b4a32);
  det(3.15, 1.34, -6.9, 0.46, 0.32, 0.28, 0x39688d);
  det(3.42, 1.46, -6.9, 0.08, 0.22, 0.06, 0xd2453d);

  // --- collider covering the house + porch + steps
  ctx.world.colliders.push({
    type: 'box', minX: ox - 4.55, maxX: ox + 4.55,
    minZ: oz - 6.65, maxZ: oz + 3.35, height: 9.4,
  });
}

// ============================================================== fountain
export function buildFountain(ctx) {
  const { scene } = ctx;
  const fx = -7.5, fz = 6.5;
  const group = new THREE.Group();
  group.position.set(fx, 0, fz);
  scene.add(group);

  const stone = std(0xc3bba9, { roughness: 0.82, metalness: 0.04 });
  const stoneLight = std(0xdcd4c1, { roughness: 0.75 });
  const water = std(0x4db8e4, {
    roughness: 0.18, metalness: 0.25, emissive: 0x1c6f98, emissiveIntensity: 0.45,
    transparent: true, opacity: 0.92,
  });
  const spray = new THREE.MeshStandardMaterial({
    color: 0xbdeaff, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.58,
    emissive: 0x6dc9ff, emissiveIntensity: 0.35,
  });

  // lower basin
  addDirectBox(group, new THREE.CylinderGeometry(2.55, 2.72, 0.72, 28), stone, [0, 0.36, 0]);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.15, 8, 36), stoneLight);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.74;
  rim.castShadow = true;
  group.add(rim);
  // decorative stone ring cladding around basin
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const panel = addDirectBox(
      group, new THREE.BoxGeometry(0.08, 0.48, 0.78),
      stoneLight, [Math.sin(a) * 2.66, 0.36, Math.cos(a) * 2.66],
      [0, a, 0],
    );
    panel.receiveShadow = true;
  }
  // water surface
  const lowerWater = new THREE.Mesh(new THREE.CircleGeometry(2.32, 36), water);
  lowerWater.rotation.x = -Math.PI / 2;
  lowerWater.position.y = 0.69;
  group.add(lowerWater);

  // central pedestal + middle bowl
  addDirectBox(group, new THREE.CylinderGeometry(0.46, 0.6, 1.1, 14), stone, [0, 1.14, 0]);
  addDirectBox(group, new THREE.CylinderGeometry(1.08, 0.72, 0.26, 22), stone, [0, 1.78, 0]);
  const bowlRim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.095, 7, 28), stoneLight);
  bowlRim.rotation.x = Math.PI / 2;
  bowlRim.position.y = 1.9;
  group.add(bowlRim);
  const upperWater = new THREE.Mesh(new THREE.CircleGeometry(0.98, 26), water);
  upperWater.rotation.x = -Math.PI / 2;
  upperWater.position.y = 1.88;
  group.add(upperWater);
  // top stem + finial
  addDirectBox(group, new THREE.CylinderGeometry(0.25, 0.36, 0.72, 12), stoneLight, [0, 2.24, 0]);
  addDirectBox(group, new THREE.CylinderGeometry(0.52, 0.28, 0.18, 16), stone, [0, 2.62, 0]);
  const topBowlWater = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), water);
  topBowlWater.rotation.x = -Math.PI / 2;
  topBowlWater.position.y = 2.72;
  group.add(topBowlWater);
  addDirectBox(group, new THREE.CylinderGeometry(0.07, 0.16, 0.55, 10), stoneLight, [0, 3.0, 0]);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), stoneLight);
  finial.position.y = 3.33;
  finial.castShadow = true;
  group.add(finial);

  // central vertical jet + ring of outer jets
  const jets = [];
  const centerJet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.1, 1.6, 7), spray);
  centerJet.position.y = 3.95;
  group.add(centerJet);
  jets.push({ mesh: centerJet, baseY: 3.95, phase: 0, amp: 0.08 });

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const holder = new THREE.Group();
    holder.rotation.y = a;
    group.add(holder);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.07, 1.1, 6), spray);
    jet.position.set(0.78, 2.08, 0);
    jet.rotation.z = 0.72;
    holder.add(jet);
    jets.push({ mesh: jet, baseY: 2.08, baseX: 0.78, phase: i * 0.8, amp: 0.1 });
    // falling water streaks into the basin
    const streak = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 0.85, 5), spray);
    streak.position.set(1.55, 1.25, 0);
    streak.rotation.z = -0.1;
    holder.add(streak);
  }
  ctx.fountainJets.push(...jets);

  // collider
  ctx.world.colliders.push({ type: 'circle', x: fx, z: fz, r: 2.86, height: 1.3 });
}

// ============================================================== furniture
export function addParkBenches(ctx) {
  const benches = [
    // around the fountain plaza
    { x: -7.5, z: 2.15, dir: Math.PI },
    { x: -3.25, z: 6.5, dir: -Math.PI / 2 },
    { x: -11.75, z: 6.5, dir: Math.PI / 2 },
    { x: -7.5, z: 10.85, dir: 0 },
    // along paths
    { x: -3.35, z: 3.2, dir: Math.PI / 2 },
    { x: 3.35, z: -4.6, dir: -Math.PI / 2 },
    { x: 2.75, z: -12.5, dir: -Math.PI / 2 },
  ];

  for (const b of benches) {
    const rot = b.dir;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const put = (lx, ly, lz, sx, sy, sz, color, rotZ = 0) => {
      const wx = b.x + lx * cos + lz * sin;
      const wz = b.z - lx * sin + lz * cos;
      ctx.addBox(wx, ly, wz, sx, sy, sz, color, rot, rotZ);
    };
    const wood = 0xb7773e;
    const woodDark = 0x9b5f2f;
    const metal = 0x3a3f47;
    // legs / back supports
    put(-0.8, 0.26, 0, 0.11, 0.52, 0.52, metal);
    put(0.8, 0.26, 0, 0.11, 0.52, 0.52, metal);
    put(-0.82, 0.7, -0.27, 0.09, 0.9, 0.09, metal);
    put(0.82, 0.7, -0.27, 0.09, 0.9, 0.09, metal);
    // seat slats
    put(0, 0.54, -0.17, 1.95, 0.075, 0.17, wood);
    put(0, 0.54, 0.02, 1.95, 0.075, 0.17, woodDark);
    put(0, 0.54, 0.21, 1.95, 0.075, 0.17, wood);
    // backrest slats
    put(0, 0.83, -0.32, 1.95, 0.14, 0.07, wood);
    put(0, 1.02, -0.33, 1.95, 0.14, 0.07, woodDark);
    put(0, 1.21, -0.34, 1.95, 0.14, 0.07, wood);
    // armrests
    put(-0.93, 0.86, -0.02, 0.09, 0.08, 0.58, metal);
    put(0.93, 0.86, -0.02, 0.09, 0.08, 0.58, metal);
    ctx.world.colliders.push({ type: 'circle', x: b.x, z: b.z, r: 0.62, height: 1.3 });
  }
}

export function addParkLamps(ctx) {
  const lamps = [
    [-2.35, -6.5], [2.35, -6.5], [-3.3, 10.6], [3.3, 10.6],
    [-14.5, 2.6], [14.5, 2.6], [-12.8, -4.3], [12.8, -4.3],
  ];
  const glowMat = new THREE.SpriteMaterial({
    map: ctx.glowTex, color: 0xffe2a0, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  for (const [x, z] of lamps) {
    ctx.addBox(x, 0.16, z, 0.3, 0.32, 0.3, 0x30353f);
    ctx.addBox(x, 1.55, z, 0.13, 3.1, 0.13, 0x2c323b);
    ctx.addBox(x, 3.12, z, 0.32, 0.1, 0.32, 0x30353f);
    ctx.addBox(x, 3.3, z, 0.26, 0.34, 0.26, 0xffe6a8);
    ctx.addBox(x, 3.51, z, 0.36, 0.09, 0.36, 0x30353f);
    const sprite = new THREE.Sprite(glowMat);
    sprite.position.set(x, 3.32, z);
    sprite.scale.setScalar(1.5);
    ctx.scene.add(sprite);
    ctx.world.colliders.push({ type: 'circle', x, z, r: 0.24, height: 3.2 });
  }
}

// ========================================================== suburban house
export function buildSuburbanHouse(ctx, spec) {
  const {
    x, z, w = 5.6, d = 4.8, wall, wallLine, wallHi, roofColor, roofDark,
    doorColor, accent, shutterColor,
  } = spec;
  const { scene, renderer } = ctx;
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);

  const mats = {
    wall: new THREE.MeshStandardMaterial({
      map: makeSidingTexture(wall, wallLine, wallHi, renderer), roughness: 0.87,
    }),
    roof: std(roofColor, { roughness: 0.88 }),
    roofDark: std(roofDark, { roughness: 0.9 }),
    stone: std(0xb2aea4, { roughness: 0.92 }),
    door: std(doorColor, { roughness: 0.65 }),
    trim: std(0xfff7ea, { roughness: 0.62 }),
    glass: std(0xa7d8f0, { roughness: 0.16, metalness: 0.3, emissive: 0x244c68, emissiveIntensity: 0.35 }),
    deck: new THREE.MeshStandardMaterial({
      map: makeWoodTexture('#b98a5b', '#8a613b', renderer), roughness: 0.85,
    }),
  };

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const direct = (mat, lx, ly, lz, sx, sy, sz) => {
    const m = addDirectBox(group, boxGeo, mat, [lx, ly, lz]);
    m.scale.set(sx, sy, sz);
    return m;
  };
  const det = (lx, ly, lz, sx, sy, sz, color, rotY = 0, rotZ = 0) => {
    ctx.addBox(x + lx, ly, z + lz, sx, sy, sz, color, rotY, rotZ);
  };
  const h = 3.35;
  const baseTop = 0.32;
  const C = {
    trim: 0xfff7ea, roof: roofColor, roofDark, door: doorColor,
    shutter: shutterColor, stone: 0xbdb6a8, glass: 0xa7d8f0, accent,
  };

  // body + foundation
  direct(mats.stone, 0, 0.16, 0, w + 0.2, 0.32, d + 0.2);
  direct(mats.wall, 0, baseTop + h / 2, 0, w, h, d);
  // roof prism + gable walls
  const roof = gablePrism(w + 0.95, d + 0.95, 1.9, mats.roof);
  roof.position.set(0, baseTop + h, 0);
  group.add(roof);
  const gableF = gableShape(w, 1.72, mats.wall);
  gableF.material.side = THREE.DoubleSide;
  gableF.position.set(0, baseTop + h, -d / 2 - 0.03);
  group.add(gableF);
  const gableB = gableShape(w, 1.72, mats.wall);
  gableB.position.set(0, baseTop + h, d / 2 + 0.03);
  gableB.rotation.y = Math.PI;
  group.add(gableB);

  // corner boards + belt line
  det(-w / 2 + 0.02, baseTop + h / 2, -d / 2 - 0.03, 0.16, h, 0.12, C.trim);
  det(w / 2 - 0.02, baseTop + h / 2, -d / 2 - 0.03, 0.16, h, 0.12, C.trim);
  det(0, baseTop + h - 0.25, -d / 2 - 0.03, w, 0.14, 0.12, C.trim);
  // bargeboards
  const slopeLen = Math.hypot((w + 0.95) / 2, 1.9);
  const ang = Math.atan2(1.9, (w + 0.95) / 2);
  det(-(w + 0.95) / 4, baseTop + h + 0.95, -d / 2 - 0.51, slopeLen, 0.14, 0.12, C.trim, 0, ang);
  det((w + 0.95) / 4, baseTop + h + 0.95, -d / 2 - 0.51, slopeLen, 0.14, 0.12, C.trim, 0, -ang);

  // chimney
  det(w * 0.27, baseTop + h + 1.1, d * 0.16, 0.62, 1.8, 0.62, 0x9d5544);
  det(w * 0.27, baseTop + h + 2.03, d * 0.16, 0.78, 0.13, 0.78, 0x6d4e44);

  // front windows flanking the door
  const frontWindow = (lx, ly, ww, wh) => {
    const lz = -d / 2;
    det(lx, ly, lz - 0.05, ww + 0.2, wh + 0.2, 0.1, C.trim);
    det(lx, ly, lz - 0.11, ww, wh, 0.05, C.glass);
    det(lx, ly, lz - 0.16, 0.045, wh, 0.04, C.trim);
    det(lx, ly, lz - 0.16, ww, 0.045, 0.04, C.trim);
    det(lx, ly - wh / 2 - 0.12, lz - 0.08, ww + 0.3, 0.1, 0.2, C.trim);
    det(lx - ww / 2 - 0.21, ly, lz - 0.02, 0.25, wh + 0.12, 0.07, C.shutter);
    det(lx + ww / 2 + 0.21, ly, lz - 0.02, 0.25, wh + 0.12, 0.07, C.shutter);
  };
  frontWindow(-1.62, 1.72, 0.86, 1.22);
  frontWindow(1.62, 1.72, 0.86, 1.22);
  // little gable-face window
  det(0, baseTop + h + 0.72, -d / 2 - 0.06, 0.72, 0.66, 0.08, C.trim);
  det(0, baseTop + h + 0.72, -d / 2 - 0.11, 0.54, 0.48, 0.05, C.glass);
  det(0, baseTop + h + 0.72, -d / 2 - 0.15, 0.04, 0.48, 0.04, C.trim);
  det(0, baseTop + h + 0.72, -d / 2 - 0.15, 0.54, 0.04, 0.04, C.trim);
  // side window
  det(w / 2 + 0.03, 1.8, 0.2, 0.1, 1.3, 1.0, C.trim, Math.PI / 2);
  det(w / 2 + 0.07, 1.8, 0.2, 0.05, 1.0, 0.8, C.glass, Math.PI / 2);

  // door + trim + glass + knob
  det(0, 1.4, -d / 2 - 0.04, 1.12, 2.16, 0.12, C.trim);
  det(0, 1.34, -d / 2 - 0.12, 0.9, 2.0, 0.09, C.door);
  det(0, 1.78, -d / 2 - 0.18, 0.5, 0.58, 0.05, C.glass);
  det(0.34, 1.28, -d / 2 - 0.2, 0.08, 0.14, 0.08, 0xf2c247);
  // door stoop + step
  det(0, 0.16, -d / 2 - 0.62, 1.9, 0.32, 1.0, C.stone);
  det(0, 0.08, -d / 2 - 1.27, 1.9, 0.16, 0.42, C.stone);
  // small porch roof + brackets
  det(0, 2.68, -d / 2 - 0.52, 2.25, 0.14, 1.05, C.roofDark);
  det(-1.0, 2.5, -d / 2 - 0.88, 0.1, 0.35, 0.1, C.trim);
  det(1.0, 2.5, -d / 2 - 0.88, 0.1, 0.35, 0.1, C.trim);

  // foundation bushes + flowers
  ctx.addBush(x - w / 2 + 0.5, z - d / 2 - 0.35, 0.52, 0x3f7a3c);
  ctx.addBush(x + w / 2 - 0.5, z - d / 2 - 0.35, 0.52, 0x4c8c44);
  for (let i = 0; i < 6; i++) {
    const fx = -w / 2 + 0.7 + i * (w - 1.4) / 5;
    if (Math.abs(fx) < 1.1) continue;
    ctx.addFlower(x + fx, 0.16, z - d / 2 - 0.85, 0.1,
      i % 2 ? 0xff7c93 : 0xffdf65);
  }

  // collider
  ctx.world.colliders.push({
    type: 'box', minX: x - w / 2 - 0.2, maxX: x + w / 2 + 0.2,
    minZ: z - d / 2 - 1.45, maxZ: z + d / 2 + 0.2, height: 5.6,
  });
}
