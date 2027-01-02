// Arena "Estação Chronos": cenário noturno low-poly, obstáculos, vento e luzes.
import * as THREE from 'three'

const C = {
  cyan: 0x36e6ff, magenta: 0xff3ea5, amber: 0xffc23d, violet: 0x7c5cff,
  floor: 0x0c1322, steel: 0x1c2940, deep: 0x080d1a,
}

export const ARENA_BOUNDS = 24.0

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function makeSign(text, { w = 512, h = 128, color = '#5ef1ff', bg = 'rgba(5,10,24,0.92)', size = 72, border = '#2bb7ff' } = {}) {
  const tex = canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = border; ctx.lineWidth = 5; ctx.strokeRect(7, 7, w - 14, h - 14)
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    let fs = size
    ctx.font = `800 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`
    const tw = ctx.measureText(text).width
    if (tw > w - 56) {
      fs = Math.max(12, Math.floor((size * (w - 56)) / tw))
      ctx.font = `800 ${fs}px "Barlow Condensed", "Arial Narrow", sans-serif`
    }
    ctx.fillText(text, w / 2, h / 2 + 4)
  })
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide })
  return new THREE.Mesh(new THREE.PlaneGeometry((w / h) * 1.2, 1.2), mat)
}

function makeFloorTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#121d31'); g.addColorStop(0.5, '#0d1627'); g.addColorStop(1, '#131a2c')
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    // Placas
    const n = 16
    const cs = w / n
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if ((x + y) % 2 === 0) { ctx.fillStyle = 'rgba(70,110,170,0.045)'; ctx.fillRect(x * cs, y * cs, cs, cs) }
      if (Math.random() < 0.18) { ctx.fillStyle = 'rgba(255,255,255,0.025)'; ctx.fillRect(x * cs + 3, y * cs + 3, cs - 6, cs - 6) }
    }
    ctx.strokeStyle = 'rgba(89,150,220,0.28)'; ctx.lineWidth = 2
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * cs, 0); ctx.lineTo(i * cs, h); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, i * cs); ctx.lineTo(w, i * cs); ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(4,8,16,0.7)'; ctx.lineWidth = 4
    for (let i = 0; i <= n; i += 4) {
      ctx.beginPath(); ctx.moveTo(i * cs, 0); ctx.lineTo(i * cs, h); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, i * cs); ctx.lineTo(w, i * cs); ctx.stroke()
    }
    const cx = w / 2, cy = h / 2
    // Anel central
    ctx.strokeStyle = '#3fe6ff'; ctx.lineWidth = 7; ctx.shadowColor = '#3fe6ff'; ctx.shadowBlur = 18
    ctx.beginPath(); ctx.arc(cx, cy, 154, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = '#ffbf3f'; ctx.lineWidth = 6
    ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.stroke()
    ctx.shadowBlur = 0
    ctx.strokeStyle = 'rgba(63,230,255,0.55)'; ctx.lineWidth = 3
    ctx.setLineDash([22, 16])
    ctx.beginPath(); ctx.arc(cx, cy, 232, 0, Math.PI * 2); ctx.stroke()
    ctx.setLineDash([])
    // Marcas de canto / faixas de perigo
    ctx.save(); ctx.translate(cx, cy)
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4)
      ctx.fillStyle = 'rgba(255,190,60,0.7)'
      ctx.fillRect(-9, -296, 18, 42)
      ctx.fillStyle = 'rgba(63,230,255,0.5)'
      ctx.fillRect(-4, -338, 8, 30)
    }
    ctx.restore()
    // Faixa de perigo inferior
    ctx.save()
    ctx.beginPath(); ctx.rect(70, 900, 884, 34); ctx.clip()
    for (let i = -2; i < 32; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f5b82e' : '#141821'
      ctx.beginPath(); ctx.moveTo(70 + i * 46, 934); ctx.lineTo(70 + i * 46 + 34, 934); ctx.lineTo(70 + i * 46 + 58, 900); ctx.lineTo(70 + i * 46 + 24, 900); ctx.fill()
    }
    ctx.restore()
    // Texto do piso
    ctx.fillStyle = 'rgba(124,196,255,0.36)'; ctx.textAlign = 'center'
    ctx.font = '700 34px "Barlow Condensed", sans-serif'
    ctx.fillText('CHRONO BAY  //  SECTOR 07', cx, 82)
    ctx.font = '800 52px "Barlow Condensed", sans-serif'
    ctx.fillText('V O L T   R U N N E R', cx, 850)
    ctx.fillStyle = 'rgba(255,196,74,0.5)'
    ctx.font = '700 24px "Barlow Condensed", sans-serif'
    ctx.fillText('TEST RANGE  ·  KEEP CLEAR  ·  SPEED FORCE DIVISION', cx, 890)
    // Desgaste
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '160,200,255'},${Math.random() * 0.035})`
      const sx = Math.random() * w, sy = Math.random() * h
      ctx.fillRect(sx, sy, Math.random() * 70 + 4, Math.random() * 3 + 1)
    }
  })
}

function makeWindowsTexture() {
  return canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0c1230'; ctx.fillRect(0, 0, w, h)
    for (let y = 14; y < h - 10; y += 22) {
      for (let x = 12; x < w - 10; x += 20) {
        if (Math.random() < 0.44) {
          const palette = ['#ffcc66', '#6fe9ff', '#ff6fb5', '#ffdca8', '#7d9dff']
          ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)]
          ctx.globalAlpha = 0.35 + Math.random() * 0.55
          ctx.fillRect(x, y, 10 + Math.random() * 4, 9)
        }
      }
    }
    ctx.globalAlpha = 1
  })
}

export function buildWorld(scene) {
  const world = new THREE.Group()
  world.name = 'ChronoArena'
  scene.add(world)

  scene.fog = new THREE.FogExp2(0x0b1230, 0.0065)

  // ---------- Céu ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x030616) },
      mid: { value: new THREE.Color(0x101842) },
      horizon: { value: new THREE.Color(0xff5f4a) },
      sunDir: { value: new THREE.Vector3(0, 0.16, 1).normalize() },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
        col = mix(col, top, smoothstep(0.22, 0.8, h));
        float glow = pow(max(dot(normalize(vec3(d.x, max(d.y, 0.02), d.z)), sunDir), 0.0), 8.0);
        col += vec3(1.0, 0.45, 0.25) * glow * 0.55 * (1.0 - smoothstep(0.0, 0.55, h));
        col += vec3(0.16, 0.35, 0.9) * 0.22 * pow(1.0 - abs(h), 6.0) * (d.z < 0.0 ? 1.0 : 0.35);
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
  const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 14), skyMat)
  sky.renderOrder = -10
  scene.add(sky)

  // Estrelas
  const starPos = []
  for (let i = 0; i < 420; i++) {
    const theta = Math.random() * Math.PI * 2, phi = Math.acos(0.15 + Math.random() * 0.85)
    const r = 155
    starPos.push(Math.sin(phi) * Math.cos(theta) * r, Math.cos(phi) * r, Math.sin(phi) * Math.sin(theta) * r)
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3))
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfd8ff, size: 0.8, sizeAttenuation: true, transparent: true, opacity: 0.85, fog: false, depthWrite: false }))
  scene.add(stars)

  // Sol retrô com faixas
  const sunTex = canvasTexture(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#fff3a0'); g.addColorStop(0.45, '#ffb347'); g.addColorStop(0.8, '#ff4d7a'); g.addColorStop(1, '#c426a8')
    ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); ctx.clip()
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 7; i++) {
      const y = 150 + i * 16
      ctx.fillRect(0, y, w, 3 + i * 1.4)
    }
  })
  const sun = new THREE.Mesh(new THREE.CircleGeometry(19, 48), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, toneMapped: false, depthWrite: false }))
  sun.position.set(3, 30, 132)
  sun.lookAt(0, 8, 0)
  scene.add(sun)
  const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(27, 48), new THREE.MeshBasicMaterial({ color: 0xff6a3d, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, fog: false, depthWrite: false }))
  sunHalo.position.copy(sun.position); sunHalo.lookAt(0, 8, 0)
  scene.add(sunHalo)

  // ---------- Skyline ----------
  const city = new THREE.Group()
  const winTex = makeWindowsTexture()
  const cityColors = [0x111a3e, 0x1a1648, 0x0e2240, 0x221744]
  const rng = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647 })()
  for (let i = 0; i < 34; i++) {
    const ang = (-Math.PI * 0.05) - rng() * Math.PI * 0.9 + Math.PI / 2 // arco atrás (+Z) e laterais
    const radius = 46 + rng() * 28
    const bx = Math.cos(ang + Math.PI / 2) * radius * 0.9
    const bz = Math.abs(Math.sin(ang + Math.PI / 2)) * radius * 0.75 + 24
    const bw = 5 + rng() * 7, bh = 12 + rng() * 34, bd = 5 + rng() * 6
    const mat = new THREE.MeshStandardMaterial({ color: cityColors[i % cityColors.length], roughness: 0.7, metalness: 0.2, emissive: 0x1b2c66, emissiveMap: winTex, emissiveIntensity: 1.15 })
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat)
    b.position.set(bx, bh / 2 - 1, bz)
    b.rotation.y = (rng() - 0.5) * 0.5
    city.add(b)
    if (rng() < 0.55) {
      const neon = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.82, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: rng() < 0.5 ? C.cyan : C.magenta, toneMapped: false }))
      neon.position.set(bx, bh - 2 + rng() * 2, bz - bd / 2 - 0.02)
      neon.rotation.y = b.rotation.y
      city.add(neon)
    }
  }
  // Torres laterais mais próximas
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 4; i++) {
      const bh = 20 + i * 7 + rng() * 10
      const mat = new THREE.MeshStandardMaterial({ color: 0x101a3e, roughness: 0.75, metalness: 0.2, emissive: 0x2348a0, emissiveMap: winTex, emissiveIntensity: 0.95 })
      const b = new THREE.Mesh(new THREE.BoxGeometry(8, bh, 9), mat)
      b.position.set(side * (36 + i * 2), bh / 2 - 2, -16 + i * 13)
      city.add(b)
    }
  }
  world.add(city)

  // ---------- Piso ----------
  const floorTex = makeFloorTexture()
  floorTex.wrapS = floorTex.wrapT = THREE.ClampToEdgeWrapping
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.46, metalness: 0.42, color: 0xffffff })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  world.add(floor)
  // Piso externo
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: 0x070c1b, roughness: 0.9, metalness: 0.1 }))
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.08
  world.add(outer)

  // Anéis de neon no piso
  const glowMat = (color, opacity = 0.9, side = THREE.DoubleSide) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side })
  const ring1 = new THREE.Mesh(new THREE.RingGeometry(6.05, 6.16, 72), glowMat(C.cyan, 0.8))
  ring1.rotation.x = -Math.PI / 2; ring1.position.y = 0.02; world.add(ring1)
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(9.0, 9.05, 72), glowMat(C.magenta, 0.55))
  ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.02; world.add(ring2)
  const ring3 = new THREE.Mesh(new THREE.RingGeometry(13.5, 13.58, 72), glowMat(C.amber, 0.35))
  ring3.rotation.x = -Math.PI / 2; ring3.position.y = 0.02; world.add(ring3)

  // ---------- Muralha perimetral + portal ----------
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x131e35, roughness: 0.65, metalness: 0.35 })
  const wallDark = new THREE.MeshStandardMaterial({ color: 0x0a1122, roughness: 0.8, metalness: 0.25 })
  const wallGlowC = glowMat(C.cyan, 0.85), wallGlowM = glowMat(C.magenta, 0.8)
  for (const side of [-1, 1]) {
    for (let seg = 0; seg < 5; seg++) {
      const z = -20 + seg * 10
      if (side === 1 && seg === 2) continue // vão do portal
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.3, 8.4), wallMat)
      w.position.set(side * 27.2, 0.65, z)
      w.castShadow = false; w.receiveShadow = true; world.add(w)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 8.2), side === 1 ? wallGlowC : wallGlowM)
      strip.position.set(side * 27.2, 1.32, z); world.add(strip)
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.6, 1.3), wallDark)
      post.position.set(side * 27.2, 1.3, z - 4.6); world.add(post)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 1.36), glowMat(side === 1 ? C.cyan : C.magenta, 0.9))
      cap.position.set(side * 27.2, 2.64, z - 4.6); world.add(cap)
    }
  }
  for (const side of [-1, 1]) {
    for (let seg = 0; seg < 5; seg++) {
      const x = side * (-20 + seg * 10)
      if (side === 1 && Math.abs(x) > 6) continue
      const w = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.3, 1.0), wallMat)
      w.position.set(x, 0.65, side * 27.2)
      w.receiveShadow = true; world.add(w)
      const strip = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.08, 1.04), side === 1 ? glowMat(C.amber, 0.7) : glowMat(C.magenta, 0.65))
      strip.position.set(x, 1.32, side * 27.2); world.add(strip)
    }
  }

  // Portal Chrono (fundo +Z)
  const portal = new THREE.Group()
  portal.position.set(0, 0, 26.4)
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1a2742, roughness: 0.45, metalness: 0.6 })
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.6, 1.6), pillarMat)
    p.position.set(s * 6.2, 4.3, 0); p.castShadow = true; portal.add(p)
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 8.0, 1.68), glowMat(C.cyan, 0.9))
    trim.position.set(s * 5.48, 4.3, 0.05); portal.add(trim)
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 2.2), wallDark)
    base.position.set(s * 6.2, 0.25, 0); portal.add(base)
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.25, 1.7), pillarMat)
  beam.position.set(0, 8.75, 0); portal.add(beam)
  const beamTrim = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.14, 1.76), glowMat(C.amber, 0.9))
  beamTrim.position.set(0, 8.12, 0.04); portal.add(beamTrim)
  const portalSign = makeSign('VOLT RUNNER  //  CHRONO GATE', { w: 1024, h: 128, size: 70, color: '#ffe07a', border: '#ffb23f' })
  portalSign.position.set(0, 8.75, -0.88); portalSign.scale.set(1.12, 0.82, 1); portalSign.rotation.y = Math.PI
  portal.add(portalSign)
  // Anel crono giratório
  const chronoRing = new THREE.Group()
  chronoRing.position.set(0, 4.55, 0.1)
  const torus = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.2, 6, 28), new THREE.MeshStandardMaterial({ color: 0x223b68, roughness: 0.3, metalness: 0.7, emissive: C.cyan, emissiveIntensity: 1.4 }))
  chronoRing.add(torus)
  const torusInner = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.07, 5, 24), glowMat(C.amber, 0.9))
  chronoRing.add(torusInner)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 0.3), glowMat(i % 2 ? C.cyan : C.amber, 0.95))
    tick.position.set(Math.cos(a) * 2.98, Math.sin(a) * 2.98, 0)
    tick.rotation.z = a + Math.PI / 2
    chronoRing.add(tick)
  }
  portal.add(chronoRing)
  const gateMat = new THREE.MeshBasicMaterial({ color: 0x4be3ff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  const gate = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), gateMat)
  gate.position.set(0, 4.55, -0.15); portal.add(gate)
  world.add(portal)

  // Placas laterais
  const signA = makeSign('SPEED FORCE LAB', { w: 768, h: 128, color: '#5ef1ff', border: '#2bb7ff' })
  signA.position.set(-26.6, 5.4, 1); signA.rotation.y = Math.PI / 2; signA.scale.set(3.6, 1.5, 1); world.add(signA)
  const signB = makeSign('SECTOR 07  //  BAY', { w: 768, h: 128, color: '#ff8ac7', border: '#ff3ea5' })
  signB.position.set(26.6, 5.4, -3); signB.rotation.y = -Math.PI / 2; signB.scale.set(3.6, 1.5, 1); world.add(signB)

  // Postes de luz / pilares de energia decorativos
  const pylons = []
  const orbGeo = new THREE.IcosahedronGeometry(0.22, 0)
  for (const [px, pz, color] of [[-16, 18, C.cyan], [16, 18, C.magenta], [-18, -16, C.amber], [18, -16, C.cyan], [-22, 6, C.magenta], [22, 8, C.amber]]) {
    const g = new THREE.Group(); g.position.set(px, 0, pz)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 5.4, 6), pillarMat); mast.position.y = 2.7; mast.castShadow = true; g.add(mast)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 0.4, 6), wallDark); base.position.y = 0.2; g.add(base)
    const orb = new THREE.Mesh(orbGeo, glowMat(color, 0.95)); orb.position.y = 5.6; g.add(orb)
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 4, 12), glowMat(color, 0.7)); cage.position.y = 5.6; cage.rotation.x = Math.PI / 2; g.add(cage)
    const light = new THREE.PointLight(color, 26, 15, 2); light.position.y = 4.7; g.add(light)
    g.userData = { orb, cage, light, color, baseY: 5.6, phase: px + pz }
    world.add(g); pylons.push(g)
  }

  // ---------- Obstáculos com colisão AABB ----------
  const colliders = []
  const addCollider = (x, z, hx, hz, height) => colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, height })

  function container(x, z, hx, hz, h, color, accent, label, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot
    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.45 })
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0c1424, roughness: 0.65, metalness: 0.45 })
    const body = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, h, hz * 2), bodyMat); body.position.y = h / 2 + 0.08; body.castShadow = true; body.receiveShadow = true; g.add(body)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.1, 0.14, hz * 2 + 0.1), darkMat); roof.position.y = h + 0.1; g.add(roof)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.16, 0.16, hz * 2 + 0.16), darkMat); plinth.position.y = 0.08; g.add(plinth)
    // Cantoneiras e frisos verticais
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, h + 0.08, 0.18), darkMat)
      post.position.set(sx * (hx - 0.02), h / 2 + 0.08, sz * (hz - 0.02)); g.add(post)
    }
    const ribCount = Math.max(3, Math.round(hx * 2 / 0.55))
    for (let i = 1; i < ribCount; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, h * 0.86, 0.05), darkMat)
      rib.position.set(-hx + (i / ribCount) * hx * 2, h / 2 + 0.08, hz + 0.035); g.add(rib)
    }
    // Faixa neon superior
    const neon = glowMat(accent, 0.95)
    const top1 = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.06, 0.07, 0.07), neon); top1.position.set(0, h + 0.02, hz + 0.06); g.add(top1)
    const top2 = top1.clone(); top2.position.z = -hz - 0.06; g.add(top2)
    const under = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.1, 0.04, 0.06), neon); under.position.set(0, 0.2, hz + 0.07); g.add(under)
    // Etiqueta
    const tag = makeSign(label, { w: 512, h: 256, color: '#e8f7ff', size: 58, border: `#${accent.toString(16).padStart(6, '0')}` })
    tag.scale.set(Math.min(hx * 1.25, 2.4), 1.15, 1); tag.position.set(-hx * 0.2, h * 0.62, hz + 0.075); g.add(tag)
    world.add(g)
    // Colisor levemente ampliado para acompanhar rotação
    const ex = Math.abs(Math.cos(rot)) * hx + Math.abs(Math.sin(rot)) * hz
    const ez = Math.abs(Math.sin(rot)) * hx + Math.abs(Math.cos(rot)) * hz
    addCollider(x, z, ex + 0.04, ez + 0.04, h)
    return g
  }

  container(-9.8, 2.4, 1.85, 1.1, 2.25, 0x1b3b5c, C.cyan, 'CARGO 07\nCHRONO LAB')
  container(10.1, 3.2, 1.1, 1.9, 2.35, 0x3a2350, C.magenta, 'KINETIC\nCORE', Math.PI / 2)
  container(-11.2, 10.2, 1.45, 1.45, 2.65, 0x30433a, C.amber, 'VOLT\nCELLS')

  // Barreiras de concreto
  function barrier(x, z, hx, hz, h, rot = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot
    const mat = new THREE.MeshStandardMaterial({ color: 0x7c879c, roughness: 0.82, metalness: 0.12 })
    const foot = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, 0.28, hz * 2), new THREE.MeshStandardMaterial({ color: 0x3a4356, roughness: 0.85 }))
    foot.position.y = 0.14; foot.castShadow = true; foot.receiveShadow = true; g.add(foot)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 - 0.2, h - 0.24, hz * 2 - 0.16), mat)
    wall.position.y = (h - 0.24) / 2 + 0.26; wall.castShadow = true; wall.receiveShadow = true; g.add(wall)
    // Faixa de perigo no topo
    const stripeTex = canvasTexture(256, 32, (ctx, w, hh) => {
      ctx.fillStyle = '#f2b632'; ctx.fillRect(0, 0, w, hh)
      ctx.fillStyle = '#15171d'
      for (let i = -2; i < 10; i++) { ctx.beginPath(); ctx.moveTo(i * 36, hh); ctx.lineTo(i * 36 + 20, hh); ctx.lineTo(i * 36 + 40, 0); ctx.lineTo(i * 36 + 20, 0); ctx.fill() }
    })
    stripeTex.wrapS = THREE.RepeatWrapping; stripeTex.repeat.x = Math.max(1, Math.round(hx * 1.2))
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 - 0.16, 0.18, hz * 2 - 0.12), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.7, emissive: 0x3a2600, emissiveIntensity: 0.35 }))
    stripe.position.y = h - 0.06; g.add(stripe)
    const baseGlow = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.06, 0.04, hz * 2 + 0.06), glowMat(C.cyan, 0.7)); baseGlow.position.y = 0.03; g.add(baseGlow)
    world.add(g)
    const ex = Math.abs(Math.cos(rot)) * hx + Math.abs(Math.sin(rot)) * hz
    const ez = Math.abs(Math.sin(rot)) * hx + Math.abs(Math.cos(rot)) * hz
    addCollider(x, z, ex, ez, h)
  }
  barrier(-6.8, -2.2, 2.0, 0.36, 1.08, 0)
  barrier(7.0, -1.6, 0.36, 1.9, 1.08, 0)
  barrier(3.2, 11.0, 1.8, 0.34, 1.0, -0.18)

  // Caixas empilhadas
  function crate(x, z, s, y, color) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.35 })
    const frame = new THREE.MeshStandardMaterial({ color: 0x152033, roughness: 0.6, metalness: 0.5 })
    const g = new THREE.Group(); g.position.set(x, y, z)
    const box = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat); box.castShadow = true; box.receiveShadow = true; g.add(box)
    for (const sx of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(s * 0.12, s + 0.03, s + 0.03), frame); edge.position.x = sx * s * 0.44; g.add(edge)
    }
    const glow = new THREE.Mesh(new THREE.BoxGeometry(s * 0.55, 0.05, 0.05), glowMat(C.cyan, 0.9)); glow.position.set(0, s * 0.18, s / 2 + 0.02); g.add(glow)
    world.add(g)
  }
  crate(-13.6, -3.6, 1.35, 0.72, 0x263e5c)
  crate(-13.6, -3.6, 0.92, 1.62, 0x3a2f58)
  addCollider(-13.6, -3.6, 0.74, 0.74, 2.1)
  crate(14.6, -7.6, 1.25, 0.66, 0x3d334f)
  addCollider(14.6, -7.6, 0.7, 0.7, 1.35)
  crate(1.8, -11.6, 1.15, 0.62, 0x233c50)
  addCollider(1.8, -11.6, 0.64, 0.64, 1.25)

  // Torres de energia (obstáculos cilíndricos -> AABB)
  function pylonTower(x, z, color) {
    const g = new THREE.Group(); g.position.set(x, 0, z)
    const metal = new THREE.MeshStandardMaterial({ color: 0x21304a, metalness: 0.65, roughness: 0.4 })
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 0.55, 6), metal); base.position.y = 0.275; base.castShadow = true; g.add(base)
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.6, 2.8, 6), metal); core.position.y = 1.9; core.castShadow = true; g.add(core)
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), new THREE.MeshStandardMaterial({ color: 0x8fe9ff, emissive: color, emissiveIntensity: 1.8, roughness: 0.2, metalness: 0.3 })); crystal.position.y = 4.0; crystal.castShadow = true; g.add(crystal)
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.08, 5, 16), glowMat(color, 0.9)); ringA.rotation.x = Math.PI / 2; ringA.position.y = 2.7; g.add(ringA)
    const ringB = ringA.clone(); ringB.position.y = 1.25; ringB.scale.setScalar(1.16); g.add(ringB)
    const pl = new THREE.PointLight(color, 34, 14, 2); pl.position.y = 3.8; g.add(pl)
    world.add(g)
    addCollider(x, z, 0.82, 0.82, 3.0)
    return { group: g, crystal, ringA, ringB, color, phase: x * 0.7 + z }
  }
  const towers = [pylonTower(12.8, -1.4, C.violet), pylonTower(-3.0, 15.8, C.cyan), pylonTower(15.5, 12.8, C.amber)]
  // Colisores próximos aos alvos? alvos ficam em (-5,2.5),(5,2.5),(0,8) — seguro.

  // ---------- Iluminação ----------
  const hemi = new THREE.HemisphereLight(0x86a9ff, 0x1c1436, 1.15)
  scene.add(hemi)
  const key = new THREE.DirectionalLight(0xffd3b0, 2.5)
  key.position.set(7, 17, -9)
  key.target.position.set(0, 0, 3)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -20; key.shadow.camera.right = 20
  key.shadow.camera.top = 20; key.shadow.camera.bottom = -20
  key.shadow.camera.near = 1; key.shadow.camera.far = 55
  key.shadow.bias = -0.0008
  key.shadow.normalBias = 0.035
  scene.add(key, key.target)
  const fill = new THREE.DirectionalLight(0x5f9dff, 1.1)
  fill.position.set(-12, 9, 13)
  scene.add(fill)
  const portalLight = new THREE.PointLight(0x3fdcff, 95, 32, 2)
  portalLight.position.set(0, 5.2, 23.5)
  scene.add(portalLight)
  const centerWarm = new THREE.PointLight(0xff8c4a, 38, 22, 2)
  centerWarm.position.set(0, 7.5, 1.5)
  scene.add(centerWarm)

  // ---------- Vento (linhas) e poeira ----------
  const WIND_N = 96
  const windBase = new Float32Array(WIND_N * 3)
  const windData = []
  const windPos = new Float32Array(WIND_N * 6)
  for (let i = 0; i < WIND_N; i++) {
    const p = new THREE.Vector3((rng() - 0.5) * 58, 0.3 + rng() * 7.5, (rng() - 0.5) * 58)
    windBase.set([p.x, p.y, p.z], i * 3)
    windData.push({ speed: 6 + rng() * 9, len: 0.45 + rng() * 1.2, phase: rng() * 10 })
  }
  const windGeo = new THREE.BufferGeometry()
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3))
  const wind = new THREE.LineSegments(windGeo, new THREE.LineBasicMaterial({ color: 0x8fe4ff, transparent: true, opacity: 0.27, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
  wind.frustumCulled = false
  world.add(wind)

  const DUST_N = 150
  const dustPos = new Float32Array(DUST_N * 3)
  const dustSeed = []
  for (let i = 0; i < DUST_N; i++) {
    const p = [(rng() - 0.5) * 44, 0.4 + rng() * 6, (rng() - 0.5) * 44]
    dustPos.set(p, i * 3)
    dustSeed.push({ x: p[0], y: p[1], z: p[2], ph: rng() * 6.28, sp: 0.5 + rng() })
  }
  const dustGeo = new THREE.BufferGeometry()
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x9adfff, size: 0.09, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
  world.add(dust)

  // Faíscas elétricas ambientes nos pilares (atualizadas com o tempo do mundo)
  const arcAnchors = [[-16, 5.2, 18, C.cyan], [16, 5.2, 18, C.magenta], [0, 4.2, 25.8, C.cyan], [12.8, 4.0, -1.4, C.violet], [-3, 4.0, 15.8, C.cyan]]

  let arcMesh = null, arcLife = 0, arcTimer = 0
  function spawnAmbientArc() {
    if (arcMesh) { world.remove(arcMesh); arcMesh = null }
    const a = arcAnchors[Math.floor(rng() * arcAnchors.length)]
    const s = new THREE.Vector3(a[0], a[1], a[2])
    const e = s.clone().add(new THREE.Vector3((rng() - 0.5) * 4.5, (rng() - 0.5) * 2.2, (rng() - 0.5) * 2.0))
    e.y = Math.max(0.4, e.y)
    const camPos = new THREE.Vector3(0, 4, -12)
    arcMesh = makeArc(s, e, a[3], camPos)
    world.add(arcMesh)
    arcLife = 0.12 + rng() * 0.1
  }

  function makeArc(start, end, color, cam) {
    // Importação tardia evitada: construção local de fita simples.
    const pts = []
    const n = 7
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const p = new THREE.Vector3().lerpVectors(start, end, t)
      if (i > 0 && i < n) { p.x += (rng() - 0.5) * 0.55; p.y += (rng() - 0.5) * 0.55; p.z += (rng() - 0.5) * 0.55 }
      pts.push(p)
    }
    const verts = []
    const dir = new THREE.Vector3(), side = new THREE.Vector3(), view = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1]
      dir.subVectors(b, a).normalize(); view.subVectors(cam, a); side.crossVectors(dir, view).normalize().multiplyScalar(0.035)
      const A = [a.x + side.x, a.y + side.y, a.z + side.z], B = [a.x - side.x, a.y - side.y, a.z - side.z]
      const Cc = [b.x + side.x, b.y + side.y, b.z + side.z], D = [b.x - side.x, b.y - side.y, b.z - side.z]
      verts.push(...A, ...B, ...Cc, ...B, ...D, ...Cc)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
    m.frustumCulled = false
    return m
  }

  let time = 0
  function update(dt) {
    if (dt <= 0) return
    time += dt
    // Portal
    chronoRing.rotation.z += dt * 0.55
    torusInner.rotation.z -= dt * 0.8
    torus.rotation.x = Math.sin(time * 0.7) * 0.12
    gateMat.opacity = 0.14 + Math.sin(time * 2.4) * 0.05
    // Pilares
    for (const p of pylons) {
      const u = p.userData
      u.orb.position.y = u.baseY + Math.sin(time * 1.8 + u.phase) * 0.12
      u.cage.rotation.z += dt * 0.9
      u.cage.rotation.x = Math.PI / 2 + Math.sin(time * 0.6 + u.phase) * 0.4
      u.light.intensity = 24 + Math.sin(time * 4 + u.phase) * 6
    }
    for (const t of towers) {
      t.crystal.rotation.y += dt * 0.8
      t.crystal.position.y = 4.0 + Math.sin(time * 1.7 + t.phase) * 0.1
      t.ringA.rotation.z += dt * 0.6; t.ringB.rotation.z -= dt * 0.45
    }
    // Vento
    const wp = windGeo.attributes.position.array
    for (let i = 0; i < WIND_N; i++) {
      const d = windData[i]
      let x = windBase[i * 3] + ((time * d.speed + d.phase * 5) % 62) - 31
      // wrap: re-centra no volume
      if (x > 31) x -= 62
      const y = windBase[i * 3 + 1] + Math.sin(time * 1.3 + d.phase) * 0.3
      const z = windBase[i * 3 + 2] + Math.cos(time * 0.9 + d.phase) * 0.4
      wp[i * 6] = x; wp[i * 6 + 1] = y; wp[i * 6 + 2] = z
      wp[i * 6 + 3] = x - d.len; wp[i * 6 + 4] = y + Math.sin(time * 2 + d.phase) * 0.08; wp[i * 6 + 5] = z + d.len * 0.22
    }
    windGeo.attributes.position.needsUpdate = true
    // Poeira
    const dp = dustGeo.attributes.position.array
    for (let i = 0; i < DUST_N; i++) {
      const s = dustSeed[i]
      dp[i * 3] = s.x + Math.sin(time * 0.35 * s.sp + s.ph) * 1.4
      dp[i * 3 + 1] = s.y + Math.sin(time * 0.6 * s.sp + s.ph) * 0.5
      dp[i * 3 + 2] = s.z + Math.cos(time * 0.3 * s.sp + s.ph) * 1.2
    }
    dustGeo.attributes.position.needsUpdate = true
    // Arcos ambientes
    arcTimer -= dt
    if (arcTimer <= 0) { arcTimer = 0.4 + Math.random() * 1.1; spawnAmbientArc() }
    if (arcMesh) {
      arcLife -= dt
      arcMesh.material.opacity = Math.max(0, arcLife * 6) * 0.85
      if (arcLife <= 0) { world.remove(arcMesh); arcMesh.geometry.dispose(); arcMesh.material.dispose(); arcMesh = null }
    }
  }

  return {
    group: world,
    colliders,
    bounds: ARENA_BOUNDS,
    update,
    get time() { return time },
    portal: { chronoRing, torusInner, gateMat },
    sunMesh: sun,
    targetSpawns: [new THREE.Vector3(-4.9, 0, 2.6), new THREE.Vector3(5.1, 0, 2.8), new THREE.Vector3(0, 0, 8.4)],
    playerSpawn: new THREE.Vector3(0, 0, -6.8),
  }
}
