import * as THREE from 'three';

/**
 * stage.js — WebGL stage, smooth orbit camera, and the Time Stop renderer.
 *
 * Normal frames render straight to the canvas. While Time Stop is active the
 * frame is drawn in three explicit steps:
 *   1. World (render layer 0) → offscreen HDR target.
 *   2. A fullscreen grading pass desaturates the world and pushes it toward
 *      deep blue, then tone-maps/outputs it to the canvas.
 *   3. The speedster and all player-clock effects (render layer 1) are drawn
 *      on top in full colour, unaffected by the frozen-time grade.
 * Camera and shake are smoothed here so gameplay code only supplies a target.
 */

const UP = new THREE.Vector3(0, 1, 0);
const _focus = new THREE.Vector3();
const _screen = new THREE.Vector3();

const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const GRADE_VERTEX = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const GRADE_FRAGMENT = /* glsl */`
  uniform sampler2D tDiffuse;
  uniform float uBlend;
  uniform float uTime;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec3 c = texture2D(tDiffuse, vUv).rgb;
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));

    // Heavily desaturated, cold blue version of the frozen world.
    vec3 cool = mix(vec3(lum), c, 0.10) * vec3(0.50, 0.74, 1.16);
    cool += vec3(0.012, 0.036, 0.105) * (1.0 - 0.35 * lum);

    // Energised highlights (neon, electricity) turn icy cyan-white.
    float hi = smoothstep(0.55, 1.7, lum);
    cool = mix(cool, vec3(0.58, 0.84, 1.30) * (0.55 + lum), hi * 0.34);

    // Slow horizontal scan shimmer.
    float scan = 0.5 + 0.5 * sin(vUv.y * 860.0 + uTime * 2.0);
    cool *= 1.0 - 0.03 * scan;

    // Cold vignette that darkens the corners with deep blue.
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float vig = 1.0 - smoothstep(0.32, 0.86, length(p));
    cool = mix(cool * vec3(0.58, 0.70, 0.94), cool, vig);
    cool += vec3(0.012, 0.035, 0.10) * (1.0 - vig);

    vec3 col = mix(c, cool, clamp(uBlend, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x040814, 1);
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, 1, 0.12, 900);
    this.camera.layers.enableAll();

    // Orbit camera state (yaw 0 looks toward +Z, same as the player's heading).
    this.yaw = 0;
    this.pitch = 0.34;
    this.zoom = 0;
    this.distance = 9.4;
    this._targetYaw = 0;
    this._targetPitch = 0.34;
    this._targetZoom = 0;
    this.look = new THREE.Vector3(0, 1.45, 0);

    // Camera shake (decays exponentially).
    this._shake = 0;
    this.time = 0;

    this._buildTimeStopPipeline();

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    this.resize();
  }

  // --------------------------------------------------------- freeze pipeline
  _buildTimeStopPipeline() {
    this.freezeTarget = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples: 4,
      depthBuffer: true,
      stencilBuffer: false,
    });
    this.gradeUniforms = {
      tDiffuse: { value: null },
      uBlend: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
    };
    this.gradeMaterial = new THREE.ShaderMaterial({
      uniforms: this.gradeUniforms,
      vertexShader: GRADE_VERTEX,
      fragmentShader: GRADE_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      toneMapped: true,
    });
    this.gradeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.gradeScene = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.gradeMaterial);
    quad.frustumCulled = false;
    this.gradeScene.add(quad);
  }

  // ---------------------------------------------------------------- resizing
  resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    const portrait = w / h < 0.82;
    this.camera.fov = portrait ? 60 : 54;
    this.camera.updateProjectionMatrix();

    const bw = Math.max(1, Math.round(w * pr));
    const bh = Math.max(1, Math.round(h * pr));
    this.freezeTarget.setSize(bw, bh);
    this.gradeUniforms.uAspect.value = w / h;
  }

  // ------------------------------------------------------------ camera input
  get baseDistance() {
    const aspect = this.camera.aspect;
    if (aspect < 0.82) return 12.8;       // portrait phones need extra pull-back
    if (aspect < 1.25) return 10.6;       // square / tablet
    return 9.2;
  }

  dragCamera(dx, dy) {
    this._targetYaw -= dx * 0.0052;
    this._targetPitch = clamp(this._targetPitch + dy * 0.0042, 0.08, 1.05);
  }

  zoomCamera(dir) {
    this._targetZoom = clamp(this._targetZoom + dir * 0.9, -2.4, 5.6);
  }

  resetCamera() {
    this._targetYaw = 0;
    this._targetPitch = 0.34;
    this._targetZoom = 0;
    this.yaw = 0;
    this.pitch = 0.34;
    this.zoom = 0;
    this.distance = this.baseDistance;
  }

  addShake(amount) {
    this._shake = Math.min(1.4, Math.max(this._shake, amount));
  }

  resetShake() {
    this._shake = 0;
  }

  /** Smoothly follow the player's ground position (player.y handled separately). */
  updateCamera(dt, playerPos, playerY = 0, yawLocked = false) {
    this.time += dt;
    // In portrait the virtual joystick / buttons frame the view; keep it snappy.
    this.yaw = damp(this.yaw, this._targetYaw, 10, dt);
    this.pitch = damp(this.pitch, this._targetPitch, 10, dt);
    this.zoom = damp(this.zoom, this._targetZoom, 9, dt);
    this.distance = damp(this.distance, this.baseDistance + this.zoom, 7, dt);

    _focus.set(playerPos.x, 1.45 + playerY * 0.55, playerPos.z);
    this.look.x = damp(this.look.x, _focus.x, 11, dt);
    this.look.y = damp(this.look.y, _focus.y, 8, dt);
    this.look.z = damp(this.look.z, _focus.z, 11, dt);

    const horiz = Math.cos(this.pitch) * this.distance;
    const camX = this.look.x - Math.sin(this.yaw) * horiz;
    const camZ = this.look.z - Math.cos(this.yaw) * horiz;
    const camY = Math.max(0.62, this.look.y + Math.sin(this.pitch) * this.distance);

    this.camera.position.set(camX, camY, camZ);
    this._applyShakeOffset();
    this.camera.up.copy(UP);
    this.camera.lookAt(this.look.x, this.look.y, this.look.z);
    this._shake = Math.max(0, this._shake - dt * (2.8 + this._shake * 3.2));
  }

  _applyShakeOffset() {
    const s = this._shake;
    if (s <= 0.0005) return;
    const t = this.time;
    const amp = s * 0.32;
    this.camera.position.x += Math.sin(t * 73.0) * amp;
    this.camera.position.y += Math.sin(t * 91.0 + 1.7) * amp * 0.75;
    this.camera.position.z += Math.cos(t * 67.0 + 0.4) * amp;
    this.look.x += Math.sin(t * 61.0 + 2.1) * amp * 0.35;
    this.look.y += Math.cos(t * 79.0) * amp * 0.28;
  }

  /** Place the camera immediately (used during boot before the first frame). */
  snapCamera(playerPos) {
    this.look.set(playerPos.x, 1.45, playerPos.z);
    this.distance = this.baseDistance + this.zoom;
    const horiz = Math.cos(this.pitch) * this.distance;
    this.camera.position.set(
      this.look.x - Math.sin(this.yaw) * horiz,
      this.look.y + Math.sin(this.pitch) * this.distance,
      this.look.z - Math.cos(this.yaw) * horiz,
    );
    this.camera.lookAt(this.look);
  }

  /** Project a world position into CSS pixel coordinates for floating UI. */
  project(vec) {
    _screen.copy(vec).project(this.camera);
    const nx = _screen.x;
    const ny = _screen.y;
    const nz = _screen.z;
    return {
      x: (nx * 0.5 + 0.5) * window.innerWidth,
      y: (-ny * 0.5 + 0.5) * window.innerHeight,
      visible: nz > -1 && nz < 1 && nx > -1.25 && nx < 1.25 && ny > -1.25 && ny < 1.25,
    };
  }

  // ------------------------------------------------------------------ render
  render(dt, freezeBlend = 0) {
    const r = this.renderer;
    const blend = clamp(freezeBlend, 0, 1);

    if (blend > 0.003) {
      this.gradeUniforms.uTime.value += dt;
      this.gradeUniforms.uBlend.value = blend;

      // 1) Frozen world on layer 0 into the HDR target.
      this.camera.layers.set(0);
      r.setRenderTarget(this.freezeTarget);
      r.clear();
      r.render(this.scene, this.camera);

      // 2) Fullscreen blue/desaturated grade to the canvas.
      this.gradeUniforms.tDiffuse.value = this.freezeTarget.texture;
      r.setRenderTarget(null);
      r.render(this.gradeScene, this.gradeCamera);

      // 3) Speedster + player-clock effects in full colour on top.
      r.clearDepth();
      this.camera.layers.set(1);
      const prevAutoClear = r.autoClear;
      r.autoClear = false;
      r.render(this.scene, this.camera);
      r.autoClear = prevAutoClear;

      this.camera.layers.enableAll();
      r.setRenderTarget(null);
    } else {
      this.camera.layers.enableAll();
      r.setRenderTarget(null);
      r.render(this.scene, this.camera);
    }
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onResize);
    this.freezeTarget.dispose();
    this.gradeMaterial.dispose();
  }
}
