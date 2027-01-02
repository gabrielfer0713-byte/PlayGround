import * as THREE from 'three';

/**
 * worldTextures.js — Procedural canvas textures for the city map:
 * ground masterplan (park, ring road, city grid, crosswalks), detailed
 * building facades in 3 heights x 4 colours, house siding, brick, wood
 * decking and distant skyline silhouettes.
 */

export const BUILDING_PALETTES = {
  gray: {
    base: '#8c93a0', dark: '#5b6370', trim: '#d3d8e1', glass: '#9ed5f4', lit: '#ffe7ad',
    roof: '#59616e', door: '#353b46', awning: '#c96d51', step: '#b9bcc2',
  },
  red: {
    base: '#ab4c3f', dark: '#7b3229', trim: '#f2cdb0', glass: '#ffd6ad', lit: '#fff1bf',
    roof: '#6c2a24', door: '#48201c', awning: '#f0c99e', step: '#b9aba0',
  },
  blue: {
    base: '#4176b1', dark: '#2b507f', trim: '#d6e7f8', glass: '#c8f1ff', lit: '#fff5c8',
    roof: '#2c4569', door: '#192c4b', awning: '#f4d06f', step: '#aeb6c2',
  },
  yellow: {
    base: '#d3a53c', dark: '#a07924', trim: '#fff1c1', glass: '#d6f3ff', lit: '#fffad4',
    roof: '#8a6a21', door: '#684b15', awning: '#d75d46', step: '#c2b8a2',
  },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function toTexture(canvas, renderer) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
  return tex;
}

export function makeWorldGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.32, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ------------------------------------------------------------------ ground
export function makeGroundTexture(renderer) {
  const SIZE = 2048;
  const MAP = 160; // world units covered (-80..80)
  const S = SIZE / MAP;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const rand = mulberry32(2027);
  const px = (x) => (x + MAP / 2) * S;
  const pz = (z) => (z + MAP / 2) * S;
  const U = (u) => u * S;

  // --- asphalt base -------------------------------------------------------
  g.fillStyle = '#3e434d';
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 24000; i++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.05)';
    g.fillRect(x, y, 1 + rand() * 2.5, 1 + rand() * 2.5);
  }
  // fine asphalt cracks
  g.strokeStyle = 'rgba(20,22,28,0.25)';
  g.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    let x = rand() * SIZE;
    let y = rand() * SIZE;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (rand() - 0.5) * 90;
      y += (rand() - 0.5) * 90;
      g.lineTo(x, y);
    }
    g.stroke();
  }

  // --- city grid of streets & blocks --------------------------------------
  const streetLines = [-25.5, -12.5, 0, 12.5, 25.5];
  const blockCenters = [-32, -19, -6, 6, 19, 32];
  const HOUSE_CELLS = new Set(['-19:32', '-6:32', '6:32', '19:32']);

  // daub road lanes on the grid
  g.strokeStyle = 'rgba(240,214,140,0.55)';
  g.lineWidth = U(0.14);
  g.setLineDash([U(1.4), U(1.2)]);
  for (const s of streetLines) {
    if (s === 0) continue; // central axis is covered by the park ring
    // vertical streets north / south of park
    for (const [z0, z1] of [[-80, -27.5], [27.5, 80]]) {
      g.beginPath();
      g.moveTo(px(s), pz(z0));
      g.lineTo(px(s), pz(z1));
      g.stroke();
    }
    // horizontal streets west / east of park
    for (const [x0, x1] of [[-80, -27.5], [27.5, 80]]) {
      g.beginPath();
      g.moveTo(px(x0), pz(s));
      g.lineTo(px(x1), pz(s));
      g.stroke();
    }
  }
  g.setLineDash([]);

  // sidewalks / city blocks
  for (const cx of blockCenters) {
    for (const cz of blockCenters) {
      const nearX = Math.max(0, Math.abs(cx) - 5);
      const nearZ = Math.max(0, Math.abs(cz) - 5);
      if (Math.hypot(nearX, nearZ) < 26.9) continue; // keep park + ring road clear
      const isHouse = HOUSE_CELLS.has(`${cx}:${cz}`);
      const x0 = px(cx - 5);
      const z0 = pz(cz - 5);
      const w = U(10);
      const h = U(10);
      // curb
      g.fillStyle = '#c9ccd2';
      g.fillRect(x0, z0, w, h);
      g.fillStyle = '#8c9099';
      g.fillRect(x0 + U(0.22), z0 + U(0.22), w - U(0.44), h - U(0.44));
      // pavement slab joints
      g.strokeStyle = 'rgba(40,44,52,0.16)';
      g.lineWidth = 2;
      for (let k = 1; k < 5; k++) {
        g.beginPath();
        g.moveTo(x0 + U(0.4 + k * 1.9), z0 + U(0.25));
        g.lineTo(x0 + U(0.4 + k * 1.9), z0 + h - U(0.25));
        g.moveTo(x0 + U(0.25), z0 + U(0.4 + k * 1.9));
        g.lineTo(x0 + w - U(0.25), z0 + U(0.4 + k * 1.9));
        g.stroke();
      }
      if (isHouse) {
        // residential front lawn facing the park (north half of the cell)
        g.fillStyle = '#5e9c4f';
        g.fillRect(x0 + U(0.35), z0 + U(0.35), w - U(0.7), U(4.3));
        g.fillStyle = 'rgba(255,255,255,0.045)';
        for (let k = 0; k < 90; k++) {
          const gx = x0 + U(0.5) + rand() * (w - U(1));
          const gz = z0 + U(0.5) + rand() * U(4);
          g.fillRect(gx, gz, 2, 3);
        }
        // front walk from sidewalk to house
        g.fillStyle = '#d9ceb6';
        g.fillRect(px(cx) - U(0.75), z0 + U(0.1), U(1.5), U(4.6));
        g.strokeStyle = 'rgba(120,105,80,0.45)';
        g.lineWidth = 2;
        g.strokeRect(px(cx) - U(0.75), z0 + U(0.1), U(1.5), U(4.6));
      }
    }
  }

  // --- crosswalks around the park ring ------------------------------------
  const crosswalk = (cx, cz, alongX) => {
    g.save();
    g.translate(px(cx), pz(cz));
    if (!alongX) g.rotate(Math.PI / 2);
    g.fillStyle = 'rgba(245,246,248,0.82)';
    for (let i = -2.5; i <= 2.5; i++) {
      const y = U(i * 0.62) - U(0.16);
      g.fillRect(-U(2.4), y, U(4.8), U(0.32));
    }
    g.restore();
  };
  crosswalk(0, -24.2, true);
  crosswalk(0, 24.2, true);
  crosswalk(-24.2, 0, false);
  crosswalk(24.2, 0, false);

  // --- park ring: outer walk, ring road, inner walk -----------------------
  const circle = (r, fill) => {
    g.beginPath();
    g.arc(px(0), pz(0), U(r), 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
  };
  const ringStroke = (r, width, style) => {
    g.beginPath();
    g.arc(px(0), pz(0), U(r), 0, TAU);
    g.strokeStyle = style;
    g.lineWidth = U(width);
    g.stroke();
  };
  circle(27.4, '#989ca5');       // outer sidewalk
  circle(26.5, '#c7cad0');
  circle(25.99, '#343943');      // ring road asphalt
  ringStroke(24.25, 0.16, 'rgba(245,215,120,0.72)');
  g.setLineDash([U(1.5), U(1.1)]);
  ringStroke(24.25, 0.2, 'rgba(255,232,150,0.85)');
  g.setLineDash([]);
  circle(22.55, '#c7cad0');
  circle(22.2, '#9ea2aa');       // park edge sidewalk
  circle(20.55, '#c9c2ae');      // park curb ring
  circle(20.2, '#5b9949');       // park lawn

  // Lawn texture + tonal patches
  for (let i = 0; i < 520; i++) {
    const a = rand() * TAU;
    const r = Math.sqrt(rand()) * 20.0;
    const x = px(Math.cos(a) * r);
    const y = pz(Math.sin(a) * r);
    g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(18,52,18,0.07)';
    g.beginPath();
    g.ellipse(x, y, U(0.25 + rand() * 0.9), U(0.18 + rand() * 0.7), rand() * Math.PI, 0, TAU);
    g.fill();
  }
  // mowing arcs
  g.save();
  g.beginPath();
  g.arc(px(0), pz(0), U(20.0), 0, TAU);
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,0.045)';
  g.lineWidth = U(0.8);
  for (let r = 4; r < 20.5; r += 2.1) {
    g.beginPath();
    g.arc(px(0), pz(0), U(r), 0, TAU);
    g.stroke();
  }
  g.restore();

  // --- park paths ---------------------------------------------------------
  const pathStroke = (draw, width) => {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    draw();
    g.strokeStyle = '#b8a27c';
    g.lineWidth = U(width + 0.34);
    g.stroke();
    g.strokeStyle = '#dcc9a2';
    g.lineWidth = U(width);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.14)';
    g.lineWidth = U(width * 0.34);
    g.stroke();
    g.strokeStyle = 'rgba(100,85,60,0.12)';
    g.lineWidth = U(0.07);
    g.stroke();
  };
  // loop path around the park
  pathStroke(() => g.arc(px(0), pz(0), U(17.5), 0, TAU), 2.2);
  // main path north gate -> house steps
  pathStroke(() => { g.moveTo(px(0), pz(-20.4)); g.lineTo(px(0), pz(7.3)); }, 3.1);
  // east-west path
  pathStroke(() => { g.moveTo(px(-20.4), pz(0)); g.lineTo(px(20.4), pz(0)); }, 2.7);
  // fountain plaza + connector path
  g.beginPath();
  g.arc(px(FOUNTAIN_X), pz(FOUNTAIN_Z), U(5.15), 0, TAU);
  g.fillStyle = '#c4ad86';
  g.fill();
  g.beginPath();
  g.arc(px(FOUNTAIN_X), pz(FOUNTAIN_Z), U(4.9), 0, TAU);
  g.fillStyle = '#dfcda7';
  g.fill();
  const plazaRing = (r, width, style) => {
    g.beginPath();
    g.arc(px(FOUNTAIN_X), pz(FOUNTAIN_Z), U(r), 0, TAU);
    g.strokeStyle = style;
    g.lineWidth = U(width);
    g.stroke();
  };
  plazaRing(2.95, 0.28, 'rgba(120,102,76,0.4)');
  plazaRing(4.35, 0.18, 'rgba(120,102,76,0.32)');
  g.strokeStyle = 'rgba(90,76,56,0.18)';
  g.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    g.beginPath();
    g.moveTo(px(FOUNTAIN_X + Math.cos(a) * 3.0), pz(FOUNTAIN_Z + Math.sin(a) * 3.0));
    g.lineTo(px(FOUNTAIN_X + Math.cos(a) * 4.3), pz(FOUNTAIN_Z + Math.sin(a) * 4.3));
    g.stroke();
  }
  pathStroke(() => { g.moveTo(px(-1.2), pz(2.4)); g.lineTo(px(FOUNTAIN_X + 3.2), pz(FOUNTAIN_Z - 2.0)); }, 2.0);

  // stone path edging dots
  for (let i = 0; i < 420; i++) {
    const onLoop = rand() > 0.45;
    let x, z;
    if (onLoop) {
      const a = rand() * TAU;
      const r = 17.5 + (rand() - 0.5) * 2.2;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    } else {
      x = (rand() - 0.5) * 2.8;
      z = -20 + rand() * 27;
    }
    g.fillStyle = `rgba(${rand() > 0.5 ? '255,250,235' : '95,80,58'},0.22)`;
    g.fillRect(px(x), pz(z), U(0.08), U(0.08));
  }

  // flower beds painted under the 3D flowers
  const bed = (x, z, rx, rz, rot) => {
    g.save();
    g.translate(px(x), pz(z));
    g.rotate(rot);
    g.fillStyle = '#6f5a45';
    g.beginPath();
    g.ellipse(0, 0, U(rx), U(rz), 0, 0, TAU);
    g.fill();
    g.fillStyle = '#4f7f3d';
    g.beginPath();
    g.ellipse(0, 0, U(rx * 0.86), U(rz * 0.8), 0, 0, TAU);
    g.fill();
    g.restore();
  };
  bed(-3.4, 9.2, 1.0, 2.0, 0.1);
  bed(3.4, 9.2, 1.0, 2.0, -0.1);
  bed(-11.6, 3.0, 2.4, 1.1, -0.45);
  bed(4.6, -3.5, 1.15, 2.2, 0.05);
  bed(-4.5, -4.0, 1.15, 2.0, -0.05);
  bed(12.5, 3.0, 1.9, 1.0, 0.5);
  bed(-12.8, 13.8, 1.8, 0.95, 0.35);

  // --- border of map: outer apron ----------------------------------------
  ringStroke(27.4, 0.25, 'rgba(0,0,0,0.18)');

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
  return tex;
}

const FOUNTAIN_X = -7.5;
const FOUNTAIN_Z = 6.5;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- facades
function drawFacade(colorKey, variant, isFront) {
  const p = BUILDING_PALETTES[colorKey];
  const W = 256, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  const rand = mulberry32((variant.length * 97 + colorKey.length * 31 + (isFront ? 7 : 3)) * 131);

  // base wall
  g.fillStyle = p.base;
  g.fillRect(0, 0, W, H);
  // subtle plaster variation
  for (let i = 0; i < 180; i++) {
    g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    g.fillRect(rand() * W, rand() * H, 6 + rand() * 26, 2 + rand() * 5);
  }
  // side pilasters / corner piers
  g.fillStyle = p.dark;
  g.globalAlpha = 0.55;
  g.fillRect(0, 0, 10, H);
  g.fillRect(W - 10, 0, 10, H);
  g.globalAlpha = 1;

  const rows = variant === 'tall' ? 8 : variant === 'medium' ? 4 : 2;
  const cols = variant === 'tall' ? 4 : variant === 'medium' ? 3 : 2;
  const groundH = variant === 'small' ? 158 : variant === 'medium' ? 112 : 82;
  const topPad = 22;
  const usable = H - groundH - topPad;
  const rowH = usable / rows;
  const colW = (W - 28) / cols;

  // floor bands / belt lines
  for (let r = 0; r <= rows; r++) {
    const y = topPad + r * rowH;
    g.fillStyle = p.dark;
    g.globalAlpha = 0.38;
    g.fillRect(8, y - 2, W - 16, 3);
    g.globalAlpha = 1;
    g.fillStyle = p.trim;
    g.globalAlpha = 0.32;
    g.fillRect(0, y + 1, W, 1.5);
    g.globalAlpha = 1;
  }
  // vertical piers between window columns
  for (let ci = 0; ci <= cols; ci++) {
    const x = 14 + ci * colW;
    g.fillStyle = p.trim;
    g.globalAlpha = 0.2;
    g.fillRect(x - 2, topPad, 4, usable);
    g.globalAlpha = 1;
  }

  // windows
  for (let r = 0; r < rows; r++) {
    for (let ci = 0; ci < cols; ci++) {
      const ww = colW * 0.56;
      const wh = rowH * 0.58;
      const wx = 14 + ci * colW + (colW - ww) / 2;
      const wy = topPad + r * rowH + (rowH - wh) / 2;
      // frame
      g.fillStyle = p.dark;
      g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      g.fillStyle = p.trim;
      g.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      // glass
      const grad = g.createLinearGradient(wx, wy, wx + ww, wy + wh);
      const lit = rand() < 0.28;
      if (lit) {
        grad.addColorStop(0, p.lit);
        grad.addColorStop(1, '#f0b766');
      } else {
        grad.addColorStop(0, p.glass);
        grad.addColorStop(0.55, '#5c88a8');
        grad.addColorStop(1, '#33536f');
      }
      g.fillStyle = grad;
      g.fillRect(wx, wy, ww, wh);
      // mullions
      g.fillStyle = p.trim;
      g.globalAlpha = 0.75;
      g.fillRect(wx + ww / 2 - 1.2, wy, 2.4, wh);
      g.fillRect(wx, wy + wh * 0.48, ww, 2.2);
      g.globalAlpha = 1;
      // sill
      g.fillStyle = p.trim;
      g.fillRect(wx - 5, wy + wh + 3, ww + 10, 4);
      g.fillStyle = 'rgba(0,0,0,0.24)';
      g.fillRect(wx - 5, wy + wh + 7, ww + 10, 2.5);
      // occasional awning / AC box for detail
      if (r > 0 && rand() < 0.18) {
        g.fillStyle = '#b9c2cc';
        g.fillRect(wx + ww * 0.18, wy + wh + 9, ww * 0.64, 12);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        for (let k = 0; k < 4; k++) g.fillRect(wx + ww * 0.22, wy + wh + 11 + k * 2.6, ww * 0.56, 1);
      }
    }
  }

  // heavy cornice at the roof line
  g.fillStyle = p.dark;
  g.fillRect(0, 0, W, 14);
  g.fillStyle = p.trim;
  g.fillRect(0, 12, W, 5);
  g.fillRect(0, 20, W, 2);
  // shadow under cornice
  const topSh = g.createLinearGradient(0, 22, 0, 52);
  topSh.addColorStop(0, 'rgba(0,0,0,0.22)');
  topSh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = topSh;
  g.fillRect(0, 22, W, 30);

  // ground band
  const gy = H - groundH;
  g.fillStyle = p.dark;
  g.fillRect(0, gy, W, groundH);
  g.fillStyle = p.base;
  g.fillRect(0, gy + 8, W, groundH - 8);
  // base plinth
  g.fillStyle = p.dark;
  g.fillRect(0, H - 18, W, 18);
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.fillRect(0, gy + 6, W, 3);

  if (isFront) {
    if (variant === 'small') {
      // shopfront: big display window + door + sign band
      g.fillStyle = p.dark;
      g.fillRect(18, gy + 26, 122, 92);
      g.fillStyle = p.trim;
      g.fillRect(22, gy + 30, 114, 84);
      const sg = g.createLinearGradient(22, gy + 30, 136, gy + 114);
      sg.addColorStop(0, p.glass);
      sg.addColorStop(0.55, '#547f9f');
      sg.addColorStop(1, '#2f4e68');
      g.fillStyle = sg;
      g.fillRect(27, gy + 35, 104, 74);
      g.fillStyle = p.trim;
      g.fillRect(27 + 50, gy + 35, 2.5, 74);
      // door
      g.fillStyle = p.dark;
      g.fillRect(164, gy + 22, 62, 112);
      g.fillStyle = p.door;
      g.fillRect(170, gy + 28, 50, 106);
      g.fillStyle = p.glass;
      g.fillRect(178, gy + 38, 34, 36);
      g.fillStyle = p.trim;
      g.fillRect(194, gy + 38, 2, 36);
      g.fillRect(178, gy + 55, 34, 2);
      g.fillStyle = '#f5d67b';
      g.beginPath();
      g.arc(213, gy + 96, 3.5, 0, TAU);
      g.fill();
      // sign board
      g.fillStyle = p.trim;
      g.fillRect(18, gy + 8, 208, 14);
      g.fillStyle = p.dark;
      g.fillRect(22, gy + 11, 200, 8);
    } else {
      // doorway centered with large glass doors + side columns
      const dw = 68, dx = (W - dw) / 2, dy = gy + 20;
      g.fillStyle = p.dark;
      g.fillRect(dx - 8, dy - 20, dw + 16, groundH - 16);
      g.fillStyle = p.trim;
      g.fillRect(dx - 4, dy - 16, dw + 8, groundH - 22);
      g.fillStyle = p.door;
      g.fillRect(dx + 2, dy - 4, dw - 4, groundH - 34);
      g.fillStyle = p.glass;
      g.fillRect(dx + 8, dy + 4, dw - 16, groundH * 0.42);
      g.fillStyle = p.trim;
      g.fillRect(W / 2 - 1.2, dy + 4, 2.4, groundH * 0.42);
      g.fillRect(dx + 8, dy + 4 + groundH * 0.21 - 1, dw - 16, 2);
      g.fillStyle = '#f5d67b';
      g.beginPath();
      g.arc(W / 2 - 12, dy + groundH * 0.56, 3, 0, TAU);
      g.arc(W / 2 + 12, dy + groundH * 0.56, 3, 0, TAU);
      g.fill();
      // flanking ground-floor windows
      for (const side of [-1, 1]) {
        const wx = side < 0 ? 24 : W - 24 - 48;
        g.fillStyle = p.dark;
        g.fillRect(wx - 3, dy + 16, 54, 58);
        g.fillStyle = p.trim;
        g.fillRect(wx, dy + 19, 48, 52);
        g.fillStyle = p.glass;
        g.fillRect(wx + 4, dy + 23, 40, 44);
        g.fillStyle = p.trim;
        g.fillRect(wx + 23, dy + 23, 2, 44);
      }
      // small naming plaque above door
      g.fillStyle = p.trim;
      g.fillRect(W / 2 - 34, gy + 6, 68, 12);
      g.fillStyle = p.dark;
      g.fillRect(W / 2 - 30, gy + 9, 60, 6);
    }
    // painted striped awning in the texture for extra charm
    if (variant === 'small') {
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i % 2 === 0 ? p.awning : '#f6ecd8';
        g.fillRect(14 + i * 19, gy + 20, 19, 10);
      }
    }
  } else {
    // side ground floor: smaller windows + service doorway
    for (let ci = 0; ci < 2; ci++) {
      const wx = 32 + ci * 108;
      g.fillStyle = p.dark;
      g.fillRect(wx - 4, gy + 28, 52, 62);
      g.fillStyle = p.trim;
      g.fillRect(wx - 1, gy + 31, 46, 56);
      g.fillStyle = p.glass;
      g.fillRect(wx + 4, gy + 36, 36, 46);
      g.fillStyle = p.trim;
      g.fillRect(wx + 21, gy + 36, 2, 46);
      g.fillRect(wx + 4, gy + 58, 36, 2);
    }
    // vent grille + pipes
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(W / 2 - 14, gy + 98, 28, 22);
    g.fillStyle = p.trim;
    for (let k = 0; k < 4; k++) g.fillRect(W / 2 - 12, gy + 101 + k * 5, 24, 2);
  }

  return c;
}

export function makeFacadeTexture(colorKey, variant, isFront, renderer) {
  return toTexture(drawFacade(colorKey, variant, isFront), renderer);
}

// --------------------------------------------------------------- house bits
export function makeSidingTexture(base, line, highlight, renderer) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const rand = mulberry32(base.length * 53 + line.length * 17);
  for (let y = 0; y < 256; y += 16) {
    g.fillStyle = line;
    g.fillRect(0, y, 256, 2.5);
    g.fillStyle = highlight;
    g.fillRect(0, y + 2.5, 256, 1.5);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.03)';
      g.fillRect(rand() * 256, y + 4 + rand() * 10, 20 + rand() * 30, 2 + rand() * 3);
    }
  }
  return toTexture(c, renderer);
}

export function makeBrickTexture(brick, mortar, renderer) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = mortar;
  g.fillRect(0, 0, 256, 256);
  const rand = mulberry32(8842);
  const bh = 20, bw = 46;
  for (let row = 0; row < 14; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let col = -1; col < 7; col++) {
      const x = col * bw + off + 2;
      const y = row * bh + 2;
      const shade = 0.86 + rand() * 0.26;
      g.fillStyle = brick;
      g.globalAlpha = shade;
      g.fillRect(x, y, bw - 4, bh - 4);
      g.globalAlpha = 1;
    }
  }
  return toTexture(c, renderer);
}

export function makeWoodTexture(base, line, renderer) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const rand = mulberry32(5151);
  for (let y = 0; y < 256; y += 24) {
    g.fillStyle = line;
    g.fillRect(0, y, 256, 2);
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = 'rgba(70,40,16,0.14)';
      g.lineWidth = 1;
      const yy = y + 6 + rand() * 14;
      g.beginPath();
      g.moveTo(rand() * 60, yy);
      g.lineTo(150 + rand() * 100, yy + (rand() - 0.5) * 3);
      g.stroke();
    }
  }
  return toTexture(c, renderer);
}

export function makeSkylineTexture(renderer) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dfe3ea';
  g.fillRect(0, 0, 128, 256);
  const rand = mulberry32(4107);
  for (let y = 12; y < 244; y += 22) {
    for (let x = 10; x < 118; x += 20) {
      g.fillStyle = rand() < 0.3 ? '#ffe8b2' : '#6e7c8f';
      g.fillRect(x, y, 11, 12);
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.fillRect(x, y, 11, 2);
    }
  }
  g.fillStyle = 'rgba(40,46,58,0.25)';
  for (let y = 0; y < 256; y += 48) g.fillRect(0, y, 128, 3);
  return toTexture(c, renderer);
}
