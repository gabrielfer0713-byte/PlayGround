import * as THREE from 'three';

/**
 * effects.js — Pooled, clock-aware visual effects.
 * Every effect belongs either to the "world" clock (frozen by Time Stop) or
 * the "player" clock (keeps running while the world is frozen). This lets the
 * ultimate freeze projectiles, sparks and wind while the speedster keeps
 * attacking at normal speed.
 */

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _q1 = new THREE.Quaternion();

function makeGlowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.22, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.34)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStreakTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,1)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 8, 128, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.glowTex = makeGlowTexture();
    this.streakTex = makeStreakTexture();
    this.frozen = false;
  }

  /**
   * Register a custom effect item. update(step, age) returns false to remove.
   * Player-clock effects live on render layer 1 so the time-stop post-process
   * can render them in full colour on top of the frozen, blue-graded world.
   */
  addEffect({ object = null, clock = 'world', update, dispose, autoAdd = true }) {
    const item = { object, clock, age: 0, update, dispose };
    if (object && clock === 'player') {
      object.traverse((child) => { child.layers.set(1); });
    }
    if (object && autoAdd) this.scene.add(object);
    this.items.push(item);
    return item;
  }

  update(dt, worldDt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      const step = it.clock === 'player' ? dt : worldDt;
      let alive = true;
      if (step > 0) {
        it.age += step;
        alive = it.update(step, it.age);
      }
      if (alive === false) {
        if (it.object) this.scene.remove(it.object);
        try { it.dispose?.(); } catch (err) { console.warn('[effects] dispose', err); }
        this.items.splice(i, 1);
      }
    }
  }

  clear() {
    for (const it of this.items) {
      if (it.object) this.scene.remove(it.object);
      try { it.dispose?.(); } catch { /* noop */ }
    }
    this.items.length = 0;
  }

  // --------------------------------------------------------------- primitives
  glowSprite(color, opacity = 1, scale = 1) {
    const mat = new THREE.SpriteMaterial({
      map: this.glowTex, color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.setScalar(scale);
    return sprite;
  }

  /** Ground ring + soft ground glow. Good for shockwaves, bursts, landings. */
  spawnShockwave({
    position = new THREE.Vector3(), radius = 5, duration = 0.45, color = 0xffd23f,
    color2 = 0x48dfff, clock = 'world', thickness = 0.12, y = 0.07, delay = 0,
    glow = true, rings = 1, ease = 'out',
  }) {
    const group = new THREE.Group();
    group.position.copy(position);
    group.visible = delay <= 0;
    const ringMeshes = [];
    for (let r = 0; r < rings; r++) {
      const geo = new THREE.RingGeometry(1 - thickness, 1, 72);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: r === 0 ? color : color2, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = y + r * 0.035;
      group.add(mesh);
      ringMeshes.push({ mesh, geo, mat, offset: r * 0.12 });
    }
    let glowTexMat = null;
    if (glow) {
      glowTexMat = new THREE.MeshBasicMaterial({
        map: this.glowTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowTexMat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = y - 0.01;
      plane.renderOrder = -1;
      group.add(plane);
      ringMeshes.push({ mesh: plane, geo: plane.geometry, mat: glowTexMat, offset: -0.08, glow: true });
    }
    const item = this.addEffect({
      object: group, clock,
      update: (step, age) => {
        const local = age - delay;
        if (local < 0) { group.visible = false; return true; }
        group.visible = true;
        for (const r of ringMeshes) {
          const p = Math.min(1, Math.max(0, (local - Math.max(0, r.offset)) / (duration * (r.glow ? 0.85 : 1))));
          if (r.glow) {
            const gs = radius * (0.8 + 0.9 * p);
            r.mesh.scale.set(gs, gs, 1);
            r.mat.opacity = Math.pow(1 - p, 1.6) * 0.5;
          } else {
            const t = ease === 'out' ? 1 - Math.pow(1 - p, 3) : p;
            const s = 0.3 + (radius - 0.3) * t;
            r.mesh.scale.set(s, 1, s);
            r.mat.opacity = Math.pow(1 - p, 1.25) * 0.95;
          }
        }
        return local < duration;
      },
      dispose: () => {
        ringMeshes.forEach((r) => r.geo.dispose());
        new Set(ringMeshes.map((r) => r.mat)).forEach((m) => m.dispose());
      },
    });
    return item;
  }

  spawnPointLight({ position, color = 0xffd23f, intensity = 18, distance = 12, duration = 0.25, clock = 'world', parent = null }) {
    const light = new THREE.PointLight(color, intensity, distance, 2);
    light.position.copy(position);
    const item = this.addEffect({
      object: light, clock, autoAdd: !parent,
      update: (step, age) => {
        const p = age / duration;
        light.intensity = intensity * Math.pow(1 - p, 2);
        return p < 1;
      },
    });
    if (parent) {
      parent.add(light);
      const oldDispose = item.dispose;
      item.dispose = () => { parent.remove(light); oldDispose?.(); };
    }
    return item;
  }

  // ----------------------------------------------------------- sparks & pulses
  spawnBurst({
    position = new THREE.Vector3(), count = 18, colors = [0xffd23f, 0xfff2a8], speed = 7,
    spread = 1, life = 0.55, size = 0.24, gravity = -14, drag = 0.96, clock = 'world',
    direction = null, upBias = 0.4, jitter = 0.15, additive = true,
  }) {
    const positions = new Float32Array(count * 3);
    const colorsArr = new Float32Array(count * 3);
    const velocities = [];
    const base = new THREE.Color();
    const dir = direction ? _v1.copy(direction).normalize() : new THREE.Vector3(0, 1, 0);
    const colA = new THREE.Color(colors[0]);
    const colB = new THREE.Color(colors[1] ?? colors[0]);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = position.x + (Math.random() - 0.5) * jitter;
      positions[i * 3 + 1] = position.y + (Math.random() - 0.5) * jitter;
      positions[i * 3 + 2] = position.z + (Math.random() - 0.5) * jitter;
      const rx = Math.random() * 2 - 1;
      const ry = Math.random() * 2 - 1;
      const rz = Math.random() * 2 - 1;
      _v2.set(rx, ry, rz).normalize().multiplyScalar(spread * (0.3 + Math.random() * 0.7));
      _v2.addScaledVector(dir, speed * (0.35 + Math.random() * 0.65));
      _v2.y += upBias * speed * Math.random();
      velocities.push(_v2.clone());
      base.copy(colA).lerp(colB, Math.random());
      colorsArr[i * 3] = base.r; colorsArr[i * 3 + 1] = base.g; colorsArr[i * 3 + 2] = base.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colorsArr, 3));
    const mat = new THREE.PointsMaterial({
      size, map: this.glowTex, transparent: true, opacity: 1, vertexColors: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false, sizeAttenuation: true, toneMapped: false,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    const lifeVar = Array.from({ length: count }, () => life * (0.65 + Math.random() * 0.5));
    return this.addEffect({
      object: points, clock,
      update: (step, age) => {
        const dt = step;
        let maxP = 0;
        for (let i = 0; i < count; i++) {
          const v = velocities[i];
          v.y += gravity * dt;
          const d = Math.pow(drag, dt * 60);
          v.x *= d; v.y *= d; v.z *= d;
          positions[i * 3] += v.x * dt;
          positions[i * 3 + 1] += v.y * dt;
          positions[i * 3 + 2] += v.z * dt;
          const p = Math.min(1, age / lifeVar[i]);
          if (p > maxP) maxP = p;
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = Math.pow(1 - Math.min(1, age / life), 1.3);
        return age < life;
      },
      dispose: () => { geo.dispose(); mat.dispose(); },
    });
  }

  /** Jagged electric arc between two points (static snapshot). */
  spawnArc({
    from, to, color = 0xffe45c, color2 = 0xfff8d0, jitter = 0.28, segments = 7,
    duration = 0.16, opacity = 0.95, clock = 'world', halo = true, endGlow = true,
  }) {
    const a = from.clone();
    const b = to.clone();
    const dir = _v1.subVectors(b, a);
    const len = dir.length() || 0.001;
    dir.multiplyScalar(1 / len);
    const up = Math.abs(dir.y) > 0.9 ? _v2.set(1, 0, 0) : _v2.set(0, 1, 0);
    const side = _v3.crossVectors(dir, up).normalize();
    const up2 = new THREE.Vector3().crossVectors(side, dir).normalize();
    const makeLine = (jit, colorHex, opacityMul) => {
      const pts = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const p = new THREE.Vector3().lerpVectors(a, b, t);
        if (i > 0 && i < segments) {
          const falloff = Math.sin(t * Math.PI);
          const j = jit * falloff;
          p.addScaledVector(side, (Math.random() * 2 - 1) * j);
          p.addScaledVector(up2, (Math.random() * 2 - 1) * j);
        }
        pts.push(p);
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: colorHex, transparent: true, opacity: opacityMul, blending: THREE.AdditiveBlending,
        depthWrite: false, toneMapped: false,
      });
      return { line: new THREE.Line(geo, mat), geo, mat };
    };
    const group = new THREE.Group();
    const lines = [];
    if (halo) {
      lines.push({ ...makeLine(jitter * 1.5, color, opacity * 0.55), delay: 0.02 });
    }
    lines.push({ ...makeLine(jitter, color2, opacity), delay: 0 });
    lines.forEach((l) => { l.line.renderOrder = 4; l.line.frustumCulled = false; group.add(l.line); });
    if (endGlow) {
      const s1 = this.glowSprite(color, opacity * 0.85, 0.55 + jitter);
      s1.position.copy(b);
      group.add(s1);
      const s2 = this.glowSprite(color, opacity * 0.5, 0.35 + jitter * 0.5);
      s2.position.copy(a);
      group.add(s2);
      lines.push({ mat: s1.material, geo: null, delay: 0, sprite: true, base: opacity * 0.85 });
      lines.push({ mat: s2.material, geo: null, delay: 0, sprite: true, base: opacity * 0.5 });
    }
    return this.addEffect({
      object: group, clock,
      update: (step, age) => {
        const p = Math.min(1, age / duration);
        const fade = Math.pow(1 - p, 1.4);
        for (const l of lines) {
          if (l.geo) l.mat.opacity = (l.delay ? (opacity * 0.55) : opacity) * fade;
          else if (l.sprite) {
            l.mat.opacity = l.base * fade;
            l.mat.rotation += step * 3;
          }
        }
        return age < duration;
      },
      dispose: () => {
        for (const l of lines) {
          l.geo?.dispose();
          l.mat.dispose();
          if (l.sprite) { /* material disposed above, sprite has no geometry */ }
        }
      },
    });
  }

  /** Horizontal/arbitrary jagged lightning pillar (used by Time Stop impacts). */
  spawnLightningPillar({ position, height = 9, color = 0xffe45c, color2 = 0x5cd8ff, duration = 0.5, clock = 'player', radius = 0.35 }) {
    const bottom = new THREE.Vector3(position.x, 0.1, position.z);
    const top = new THREE.Vector3(position.x + (Math.random() - 0.5) * 1.2, height, position.z + (Math.random() - 0.5) * 1.2);
    const items = [];
    items.push(this.spawnArc({ from: bottom, to: top, color: color2, color2: 0xffffff, jitter: 0.65, segments: 11, duration, opacity: 1, clock, halo: true, endGlow: true }));
    items.push(this.spawnArc({
      from: new THREE.Vector3(position.x, 0.15, position.z),
      to: new THREE.Vector3(position.x + radius * 2.5, 1.5 + Math.random() * 2, position.z + (Math.random() - 0.5) * 3),
      color, color2: 0xfff6c0, jitter: 0.32, segments: 6, duration: duration * 0.75, opacity: 0.9, clock, halo: false, endGlow: false,
    }));
    this.spawnBurst({
      position: new THREE.Vector3(position.x, 0.6, position.z), count: 22, colors: [color, color2],
      speed: 9, spread: 2.2, life: duration * 1.15, size: 0.3, gravity: -6, clock, upBias: 0.8,
    });
    this.spawnPointLight({ position: new THREE.Vector3(position.x, 2.2, position.z), color, intensity: 28, distance: 16, duration: duration * 1.2, clock });
    return items;
  }

  /** Bright impact flash + sparks + micro arcs. */
  spawnHitSpark({ position, color = 0xffd23f, color2 = 0xfff5b0, count = 14, power = 1, clock = 'world', light = true, ring = true }) {
    const origin = position.clone();
    if (ring) {
      this.spawnShockwave({ position: origin, radius: 1.6 * power, duration: 0.28, color, color2, clock, thickness: 0.16, y: 0.02, glow: false, rings: 1 });
    }
    const flash = this.glowSprite(color, 1, 1.2 * power);
    flash.position.copy(origin);
    const item = this.addEffect({
      object: flash, clock,
      update: (step, age) => {
        const p = Math.min(1, age / 0.2);
        flash.scale.setScalar((1.2 + p * 2.6) * power);
        flash.material.opacity = Math.pow(1 - p, 1.6);
        flash.material.rotation += step * 5;
        return p < 1;
      },
      dispose: () => flash.material.dispose(),
    });
    this.spawnBurst({
      position: origin, count, colors: [color, color2], speed: 7.5 * power, spread: 4.2 * power,
      life: 0.42, size: 0.25, gravity: -16, clock, upBias: 0.35, jitter: 0.12,
    });
    // Radial cross rays for a comic-book "hit" look.
    const crossGeo = new THREE.BufferGeometry();
    const crossMat = new THREE.LineBasicMaterial({ color: color2, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const rayPts = [];
    for (let i = 0; i < 6; i++) {
      const ang = Math.random() * Math.PI * 2;
      const r0 = 0.15 * power, r1 = (0.7 + Math.random() * 0.8) * power;
      rayPts.push(new THREE.Vector3(Math.cos(ang) * r0, Math.sin(ang) * r0, (Math.random() - 0.5) * 0.5));
      rayPts.push(new THREE.Vector3(Math.cos(ang) * r1, Math.sin(ang) * r1, (Math.random() - 0.5) * 0.5));
    }
    crossGeo.setFromPoints(rayPts);
    const rays = new THREE.LineSegments(crossGeo, crossMat);
    rays.position.copy(origin);
    const rayItem = this.addEffect({
      object: rays, clock,
      update: (step, age) => {
        const p = Math.min(1, age / 0.18);
        rays.scale.setScalar(0.7 + p * 1.2);
        crossMat.opacity = Math.pow(1 - p, 1.2);
        return p < 1;
      },
      dispose: () => { crossGeo.dispose(); crossMat.dispose(); },
    });
    if (light) {
      this.spawnPointLight({ position: origin, color, intensity: 16 * power, distance: 10, duration: 0.22, clock });
    }
    return { item, rayItem };
  }

  /**
   * Snapshot a translucent afterimage from a rig's current world pose.
   * `filter(mesh)` allows arm-only afterimages (by userData.arm) or a reduced
   * ghost silhouette (userData.ghostCore).
   */
  spawnGhost({
    source, color = 0xffd23f, duration = 0.24, opacity = 0.4, offset = null,
    filter = null, clock = 'player', blending = 'additive', expand = 1.0, delay = 0,
    rise = 0,
  }) {
    source.updateWorldMatrix(true, true);
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, depthWrite: false,
      blending: blending === 'additive' ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: THREE.FrontSide, toneMapped: false, fog: false,
    });
    const meshes = [];
    source.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.visible) return;
      if (mesh.userData.noAfterimage) return;
      if (filter && !filter(mesh)) return;
      const g = new THREE.Mesh(mesh.geometry, mat);
      g.matrixAutoUpdate = false;
      g.matrix.copy(mesh.matrixWorld);
      g.frustumCulled = false;
      group.add(g);
      meshes.push(g);
    });
    if (offset) group.position.copy(offset);
    group.visible = delay <= 0;
    const startPos = group.position.clone();
    const item = this.addEffect({
      object: group, clock,
      update: (step, age) => {
        const local = age - delay;
        if (local < 0) { group.visible = false; return true; }
        group.visible = true;
        const p = Math.min(1, local / duration);
        mat.opacity = opacity * Math.pow(1 - p, 1.35);
        const s = 1 + (expand - 1) * p;
        group.scale.setScalar(s);
        if (rise) group.position.y = startPos.y + rise * p;
        return local < duration;
      },
      dispose: () => { mat.dispose(); },
    });
    return item;
  }

  /**
   * Vacuum Tornado funnel: 4 scrolling ribbons + spiralling particles + ground
   * glow. Follows `anchor` (the player root) and is driven by the player clock
   * so it keeps spinning while the rest of the world is time-frozen.
   */
  spawnTornadoFunnel(anchor) {
    const group = new THREE.Group();
    const uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color(0x5be7ff) },
      uColorB: { value: new THREE.Color(0xffe066) },
    };
    const ribbonMat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float edgeX = smoothstep(0.0, 0.3, vUv.x) * (1.0 - smoothstep(0.7, 1.0, vUv.x));
          float edgeY = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.8, 1.0, vUv.y));
          float swirl = sin((vUv.y * 11.0 - uTime * 8.5) + sin(vUv.x * 6.2831) * 1.4);
          float fine = 0.5 + 0.5 * sin((vUv.y * 26.0 - uTime * 14.0));
          float bands = 0.5 + 0.5 * swirl;
          float alpha = uOpacity * edgeX * edgeY * (0.16 + 0.7 * bands + 0.14 * fine);
          vec3 col = mix(uColorA, uColorB, smoothstep(0.05, 0.95, vUv.y));
          gl_FragColor = vec4(col * (0.8 + bands * 1.2), alpha * 0.82);
        }
      `,
    });

    const makeRibbon = (phase, radiusMul, turns, widthMul, leanX) => {
      const segs = 80;
      const positions = [];
      const uvs = [];
      const indices = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const y = 0.05 + t * 7.6;
        const r = (0.38 + 3.0 * Math.pow(t, 1.62)) * radiusMul;
        const ang = phase + t * Math.PI * 2 * turns;
        const cx = Math.cos(ang) * r + Math.sin(t * 3.2 + phase) * 0.22 * t + leanX * t * t;
        const cz = Math.sin(ang) * r + Math.cos(t * 2.6 + phase) * 0.18 * t;
        const w = (0.1 + 0.62 * Math.pow(t, 0.85)) * widthMul;
        const tx = -Math.sin(ang), tz = Math.cos(ang);
        positions.push(cx - tx * w, y, cz - tz * w, cx + tx * w, y, cz + tz * w);
        uvs.push(0, t, 1, t);
        if (i < segs) {
          const a = i * 2;
          indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      const mesh = new THREE.Mesh(geo, ribbonMat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 2;
      return { mesh, geo, phase };
    };

    const ribbons = [
      makeRibbon(0.0, 0.78, 2.15, 0.95, 0.12),
      makeRibbon(2.1, 1.0, 2.55, 1.15, -0.08),
      makeRibbon(4.3, 0.62, 1.8, 0.7, 0.22),
      makeRibbon(5.4, 1.14, 2.3, 1.3, 0.0),
    ];
    ribbons.forEach((r) => group.add(r.mesh));

    // Spiralling wind particles.
    const N = 150;
    const pPositions = new Float32Array(N * 3);
    const pColors = new Float32Array(N * 3);
    const pData = [];
    const cA = new THREE.Color(0x9ff4ff);
    const cB = new THREE.Color(0xffe27a);
    const tmpC = new THREE.Color();
    for (let i = 0; i < N; i++) {
      pData.push({
        angle: Math.random() * Math.PI * 2,
        y: Math.random(), speed: 0.55 + Math.random() * 0.95,
        radiusMul: 0.7 + Math.random() * 0.58, offset: Math.random() * 1.6,
        size: 0.6 + Math.random() * 0.8,
      });
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.2, map: this.glowTex, transparent: true, opacity: 0, vertexColors: true,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true, toneMapped: false,
    });
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    group.add(points);

    const groundRingGeo = new THREE.RingGeometry(0.78, 1.0, 64);
    groundRingGeo.rotateX(-Math.PI / 2);
    const groundRingMat = new THREE.MeshBasicMaterial({
      color: 0x66e9ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const groundRing = new THREE.Mesh(groundRingGeo, groundRingMat);
    groundRing.position.y = 0.05;
    group.add(groundRing);

    const light = new THREE.PointLight(0x7fe8ff, 0, 16, 2);
    light.position.y = 2.4;
    group.add(light);

    const handle = {
      type: 'tornado',
      anchor,
      group,
      targetOpacity: 0,
      opacity: 0,
      closing: false,
      age: 0,
      setIntensity(v) { this.targetOpacity = v; if (v > 0) this.closing = false; },
      close() { this.closing = true; this.targetOpacity = 0; },
    };

    handle.effect = this.addEffect({
      object: group, clock: 'player', autoAdd: true,
      update: (step) => {
        handle.age += step;
        handle.opacity += (handle.targetOpacity - handle.opacity) * Math.min(1, step * 7);
        if (handle.closing && handle.opacity < 0.03) return false;
        const t = handle.age;
        const op = handle.opacity;
        uniforms.uTime.value = t;
        uniforms.uOpacity.value = op;
        group.visible = op > 0.005;
        group.position.set(anchor.position.x, anchor.position.y, anchor.position.z);
        ribbons.forEach((r, idx) => {
          r.mesh.rotation.y = t * (2.4 + idx * 0.55) * (idx === 2 ? 1.25 : 1);
          r.mesh.rotation.z = Math.sin(t * 1.3 + idx) * 0.03;
        });
        for (let i = 0; i < N; i++) {
          const d = pData[i];
          const frac = (d.y + t * (0.16 + d.speed * 0.2)) % 1;
          const rad = (0.42 + 3.1 * Math.pow(frac, 1.58)) * d.radiusMul;
          const ang = d.angle + t * (6.4 + d.speed * 2.6) * (1 - 0.42 * frac);
          pPositions[i * 3] = Math.cos(ang) * rad;
          pPositions[i * 3 + 1] = 0.1 + frac * 7.5 + Math.sin(t * 5 + d.offset) * 0.08;
          pPositions[i * 3 + 2] = Math.sin(ang) * rad;
          tmpC.copy(cA).lerp(cB, frac);
          pColors[i * 3] = tmpC.r; pColors[i * 3 + 1] = tmpC.g; pColors[i * 3 + 2] = tmpC.b;
        }
        pGeo.attributes.position.needsUpdate = true;
        pGeo.attributes.color.needsUpdate = true;
        pMat.opacity = op * 0.95;
        pMat.size = 0.2 * (0.8 + 0.25 * Math.sin(t * 9));
        const ringS = 1.05 + 0.12 * Math.sin(t * 9) + op * 0.35;
        groundRing.scale.setScalar(ringS);
        groundRingMat.opacity = op * 0.75;
        light.intensity = op * 9;
        return true;
      },
      dispose: () => {
        ribbons.forEach((r) => r.geo.dispose());
        ribbonMat.dispose();
        pGeo.dispose();
        pMat.dispose();
        groundRingGeo.dispose();
        groundRingMat.dispose();
        handle.group.removeFromParent();
      },
    });
    return handle;
  }

  /** Speed-line burst for super-run takeoff / phase snap. */
  spawnSpeedBurst({ position, direction = new THREE.Vector3(0, 0, 1), color = 0xffd84a, clock = 'player' }) {
    const dir = direction.clone().normalize();
    this.spawnShockwave({ position: position.clone(), radius: 2.6, duration: 0.34, color, color2: 0xfff4b0, clock, thickness: 0.2, glow: false, rings: 1 });
    this.spawnBurst({
      position: position.clone().add(new THREE.Vector3(0, 0.9, 0)), count: 16, colors: [color, 0xfff4b0],
      speed: 11, spread: 2.4, life: 0.4, size: 0.2, gravity: -2, clock,
      direction: dir.clone().multiplyScalar(-1), upBias: 0.25,
    });
  }

  // ---------------------------------------------------------- Superman VFX
  /**
   * Energy beam with a bright core, additive halo, outer glow, muzzle/tip
   * glows and a point light. `setPoints(from, to, power)` may be called every
   * frame to reconnect the beam to moving anchors. Call `close()` when done.
   */
  spawnBeam({
    color = 0xff3b2e, color2 = 0xfff2c8, coreRadius = 0.085, haloRadius = 0.24,
    outerRadius = 0.46, clock = 'player', maxLight = 18, spriteScale = 1,
  } = {}) {
    const group = new THREE.Group();
    group.name = 'EnergyBeam';
    const geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
    const mkMat = (c, op) => new THREE.MeshBasicMaterial({
      color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
    });
    const coreMat = mkMat(color2, 0.95);
    const haloMat = mkMat(color, 0.58);
    const outerMat = mkMat(color, 0.2);
    const core = new THREE.Mesh(geo, coreMat);
    const halo = new THREE.Mesh(geo, haloMat);
    const outer = new THREE.Mesh(geo, outerMat);
    core.frustumCulled = halo.frustumCulled = outer.frustumCulled = false;
    core.renderOrder = 6; halo.renderOrder = 5; outer.renderOrder = 4;
    const muzzle = this.glowSprite(color, 0.85, 1.4 * spriteScale);
    const tip = this.glowSprite(color2, 0.95, 1.6 * spriteScale);
    const light = new THREE.PointLight(color, 0, 16, 2);
    group.add(outer, halo, core, muzzle, tip, light);
    if (clock === 'player') group.traverse((o) => o.layers.set(1));
    this.scene.add(group);

    const up = new THREE.Vector3(0, 1, 0);
    const dirV = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const handle = {
      group, core, halo, outer, muzzle, tip, light, closed: false,
      setPoints(from, to, power = 1) {
        if (this.closed) return;
        dirV.subVectors(to, from);
        const len = Math.max(0.02, dirV.length());
        dirV.multiplyScalar(1 / len);
        mid.copy(from).addScaledVector(dirV, len * 0.5);
        const p = Math.max(0.02, power);
        group.quaternion.setFromUnitVectors(up, dirV);
        group.position.copy(from);
        // Children are positioned along local +Y from the group origin.
        core.position.set(0, len * 0.5, 0);
        halo.position.set(0, len * 0.5, 0);
        outer.position.set(0, len * 0.5, 0);
        core.scale.set(coreRadius * p, len, coreRadius * p);
        halo.scale.set(haloRadius * p, len, haloRadius * p);
        outer.scale.set(outerRadius * p, len, outerRadius * p);
        muzzle.position.set(0, 0, 0);
        muzzle.scale.setScalar((1.1 + p * 0.5) * spriteScale);
        tip.position.set(0, len, 0);
        tip.scale.setScalar((1.25 + p * 0.6) * spriteScale);
        coreMat.opacity = Math.min(1, 0.55 + 0.45 * p);
        haloMat.opacity = Math.min(1, 0.32 + 0.4 * p);
        outerMat.opacity = Math.min(1, 0.1 + 0.22 * p);
        light.position.set(0, len * 0.55, 0);
        light.intensity = maxLight * p;
        group.visible = true;
      },
      setVisible(v) { group.visible = v; },
      close() {
        if (this.closed) return;
        this.closed = true;
        this.scene?.remove?.(group);
        group.removeFromParent();
        geo.dispose();
        coreMat.dispose(); haloMat.dispose(); outerMat.dispose();
        muzzle.material.dispose(); tip.material.dispose();
      },
    };
    // Store scene locally for close (handle is exposed to callers).
    handle.scene = this.scene;
    handle.close = handle.close.bind(handle);
    return handle;
  }

  /**
   * Freezing breath cone that follows an origin/direction provider. The cone
   * lives on the player clock and self-fades when `close()` is called.
   */
  spawnFreezeBreath({
    getOrigin, getDir, range = 11.5, halfAngle = 0.5, duration = 1.35,
    color = 0x9eeeff, color2 = 0xffffff,
  } = {}) {
    const group = new THREE.Group();
    group.name = 'FreezeBreathCone';
    const radius = Math.tan(halfAngle) * range;
    const coneGeo = new THREE.ConeGeometry(radius, range, 26, 12, true);
    coneGeo.translate(0, -range / 2, 0);
    coneGeo.rotateX(-Math.PI / 2);

    const uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uRange: { value: range },
      uColorA: { value: new THREE.Color(color) },
      uColorB: { value: new THREE.Color(color2) },
    };
    const coneMat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      vertexShader: /* glsl */`
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform float uTime;
        uniform float uOpacity;
        uniform float uRange;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vLocal;
        void main() {
          float zN = clamp(vLocal.z / uRange, 0.0, 1.0);
          float ang = atan(vLocal.y, vLocal.x);
          float streakA = 0.5 + 0.5 * sin(zN * 36.0 - uTime * 22.0 + ang * 3.0);
          float streakB = 0.5 + 0.5 * sin(zN * 17.0 - uTime * 13.0 - ang * 5.0 + 1.7);
          float streaks = pow(streakA * streakB, 1.5);
          float inFade = smoothstep(0.0, 0.12, zN);
          float outFade = 1.0 - smoothstep(0.72, 1.0, zN);
          float alpha = uOpacity * inFade * outFade * (0.16 + 0.58 * streaks);
          vec3 col = mix(uColorA, uColorB, clamp(zN * 0.55 + streaks * 0.45, 0.0, 1.0));
          gl_FragColor = vec4(col * (0.9 + streaks * 0.9), alpha * 0.62);
        }
      `,
    });
    const outerCone = new THREE.Mesh(coneGeo, coneMat);
    const innerCone = new THREE.Mesh(coneGeo, coneMat.clone());
    innerCone.material.uniforms = uniforms;
    innerCone.scale.set(0.52, 0.52, 0.94);
    outerCone.frustumCulled = innerCone.frustumCulled = false;
    outerCone.renderOrder = 3; innerCone.renderOrder = 4;
    group.add(outerCone, innerCone);

    // Swirling frost motes inside the cone.
    const N = 120;
    const pPositions = new Float32Array(N * 3);
    const pColors = new Float32Array(N * 3);
    const pData = [];
    const cA = new THREE.Color(color);
    const cB = new THREE.Color(color2);
    const tmpC = new THREE.Color();
    const tanA = Math.tan(halfAngle);
    for (let i = 0; i < N; i++) {
      pData.push({
        t: Math.random(), speed: 0.75 + Math.random() * 1.15,
        angle: Math.random() * Math.PI * 2,
        radial: Math.pow(Math.random(), 0.65) * 0.92,
        spin: (Math.random() - 0.5) * 1.4,
      });
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.24, map: this.glowTex, transparent: true, opacity: 0,
      vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false,
      sizeAttenuation: true, toneMapped: false, fog: false,
    });
    const points = new THREE.Points(pGeo, pMat);
    points.frustumCulled = false;
    group.add(points);

    const light = new THREE.PointLight(color, 0, 12, 2);
    group.add(light);
    group.traverse((o) => o.layers.set(1));

    const handle = {
      group, closing: false, opacity: 0, targetOpacity: 1, closed: false,
      close() { this.closing = true; this.targetOpacity = 0; },
    };

    const origin = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const zAxis = new THREE.Vector3(0, 0, 1);

    handle.effect = this.addEffect({
      object: group, clock: 'player', autoAdd: true,
      update: (step, age) => {
        if (handle.closed) return false;
        handle.opacity += (handle.targetOpacity - handle.opacity) * Math.min(1, step * 11);
        if (handle.closing && handle.opacity < 0.025) return false;
        if (!handle.closing && age > duration) handle.close();
        const op = handle.opacity;
        uniforms.uTime.value += step;
        uniforms.uOpacity.value = op;
        pMat.opacity = op * 0.9;
        light.intensity = op * 8;
        if (typeof getOrigin === 'function') {
          getOrigin(origin);
          group.position.copy(origin);
        }
        if (typeof getDir === 'function') {
          getDir(dir);
          if (dir.lengthSq() > 1e-5) {
            dir.normalize();
            group.quaternion.setFromUnitVectors(zAxis, dir);
          }
        }
        for (let i = 0; i < N; i++) {
          const d = pData[i];
          const frac = (d.t + age * (0.42 + d.speed * 0.5)) % 1;
          const r = frac * range * tanA * d.radial;
          const ang = d.angle + age * d.spin * (0.4 + frac);
          pPositions[i * 3] = Math.cos(ang) * r;
          pPositions[i * 3 + 1] = Math.sin(ang) * r;
          pPositions[i * 3 + 2] = frac * range;
          tmpC.copy(cA).lerp(cB, Math.min(1, frac * 1.2 + Math.random() * 0.05));
          pColors[i * 3] = tmpC.r; pColors[i * 3 + 1] = tmpC.g; pColors[i * 3 + 2] = tmpC.b;
        }
        pGeo.attributes.position.needsUpdate = true;
        pGeo.attributes.color.needsUpdate = true;
        return true;
      },
      dispose: () => {
        handle.closed = true;
        coneGeo.dispose(); coneMat.dispose(); innerCone.material.dispose();
        pGeo.dispose(); pMat.dispose();
        group.removeFromParent();
      },
    });
    return handle;
  }

  /** Builds a jagged lightning-bolt line geometry between two points (used for projectiles). */
  makeBoltGeometry(length, radius = 0.16, segments = 8) {
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const env = Math.sin(t * Math.PI);
      pts.push(new THREE.Vector3((Math.random() * 2 - 1) * radius * env, (Math.random() * 2 - 1) * radius * env, (t - 0.5) * length));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }
}

/** Projectile visual: bright bolt core + crackling jagged lines + glow. */
export function createLightningProjectileMesh(effects) {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff7c8, toneMapped: false, fog: false });
  const core = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.5, 4, 8), coreMat);
  core.rotation.x = Math.PI / 2;
  group.add(core);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffc526, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, fog: false,
  });
  const halo = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.9, 4, 10), haloMat);
  halo.rotation.x = Math.PI / 2;
  group.add(halo);
  const lines = [];
  const lineMats = [];
  for (let i = 0; i < 3; i++) {
    const geo = effects.makeBoltGeometry(2.6, 0.3 - i * 0.06, 8);
    const mat = new THREE.LineBasicMaterial({
      color: i === 0 ? 0xfffbe0 : 0xffd23f, transparent: true, opacity: 0.95 - i * 0.18,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    group.add(line);
    lines.push({ line, geo });
    lineMats.push(mat);
  }
  const glow = effects.glowSprite(0xffd23f, 0.85, 2.4);
  group.add(glow);
  const light = new THREE.PointLight(0xffd23f, 14, 11, 2);
  group.add(light);
  return {
    group, core, halo, lines, lineMats, glow, light, coreMat, haloMat,
    dispose() {
      core.geometry.dispose(); coreMat.dispose();
      halo.geometry.dispose(); haloMat.dispose();
      lines.forEach((l) => { l.geo.dispose(); });
      lineMats.forEach((m) => m.dispose());
      glow.material.dispose();
    },
  };
}
