import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Seeded noise for crisp, deterministic PBR surface detail
function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createGrassTextures(baseColor = '#4f7a44', repeat = 24): PbrTextureSet {
  const [c, ctx] = makeCanvas(256);
  const [b, bctx] = makeCanvas(256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3600; i++) {
    const x = hash(i, 1) * 256;
    const y = hash(i, 2) * 256;
    const shade = hash(i, 3);
    const len = 3 + shade * 6;
    ctx.strokeStyle = shade > 0.6 ? 'rgba(220,245,175,0.28)' : shade > 0.3 ? 'rgba(30,60,25,0.24)' : 'rgba(95,130,65,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (shade - 0.5) * 4, y - len);
    ctx.stroke();

    const bv = Math.floor(90 + shade * 110);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 3);
  }
  return {
    map: configureTex(c, repeat, repeat, true),
    bumpMap: configureTex(b, repeat, repeat, false),
  };
}

export function createAsphaltTextures(repeatX = 10, repeatY = 2): PbrTextureSet {
  const [c, ctx] = makeCanvas(256);
  const [b, bctx] = makeCanvas(256);
  ctx.fillStyle = '#262d36';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const n = hash(x * 0.7, y * 0.7);
      const v = Math.floor(28 + n * 28);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      ctx.fillRect(x, y, 2, 2);
      const bv = Math.floor(80 + n * 100);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }
  }
  // Subtle wear tracks
  ctx.fillStyle = 'rgba(15,18,22,0.22)';
  ctx.fillRect(0, 56, 256, 28);
  ctx.fillRect(0, 172, 256, 28);
  return {
    map: configureTex(c, repeatX, repeatY, true),
    bumpMap: configureTex(b, repeatX, repeatY, false),
  };
}

export function createConcreteTextures(repeatX = 16, repeatY = 1): PbrTextureSet {
  const [c, ctx] = makeCanvas(256);
  const [b, bctx] = makeCanvas(256);
  ctx.fillStyle = '#9ea6b2';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2200; i++) {
    const x = hash(i, 4) * 256;
    const y = hash(i, 5) * 256;
    const n = hash(i, 6);
    const tone = Math.floor(135 + n * 48);
    ctx.fillStyle = `rgba(${tone},${tone + 2},${tone + 5},0.35)`;
    ctx.fillRect(x, y, 3, 3);
    const bv = Math.floor(100 + n * 70);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 3, 3);
  }
  // Expansion joint lines
  ctx.strokeStyle = 'rgba(60,68,78,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 128, 256);
  ctx.strokeRect(128, 0, 128, 256);
  bctx.strokeStyle = '#303030';
  bctx.lineWidth = 4;
  bctx.strokeRect(0, 0, 128, 256);
  bctx.strokeRect(128, 0, 128, 256);

  return {
    map: configureTex(c, repeatX, repeatY, true),
    bumpMap: configureTex(b, repeatX, repeatY, false),
  };
}

export function createWoodPlankTextures(repeatX = 3, repeatY = 3): PbrTextureSet {
  const [c, ctx] = makeCanvas(256);
  const [b, bctx] = makeCanvas(256);
  ctx.fillStyle = '#8b6543';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 256, 256);

  const plankH = 32;
  for (let row = 0; row < 8; row++) {
    const y0 = row * plankH;
    const tint = (hash(row, 11) - 0.5) * 26;
    ctx.fillStyle = `rgb(${139 + tint},${101 + tint * 0.8},${67 + tint * 0.6})`;
    ctx.fillRect(0, y0, 256, plankH);

    // Fine wood grain streaks
    for (let g = 0; g < 18; g++) {
      const gy = y0 + hash(row * 30 + g, 12) * plankH;
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(60,35,16,0.22)' : 'rgba(220,185,140,0.12)';
      ctx.lineWidth = 1 + hash(g, row) * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + (hash(g, 2) - 0.5) * 5, 170, gy + (hash(g, 3) - 0.5) * 5, 256, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.strokeStyle = 'rgba(42,26,12,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.lineTo(256, y0);
    ctx.stroke();

    bctx.strokeStyle = '#252525';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(0, y0);
    bctx.lineTo(256, y0);
    bctx.stroke();
  }

  return {
    map: configureTex(c, repeatX, repeatY, true),
    bumpMap: configureTex(b, repeatX, repeatY, false),
  };
}

export function createStuccoWallTextures(baseHex = '#ede4d5', repeatX = 3, repeatY = 2): PbrTextureSet {
  const [c, ctx] = makeCanvas(256);
  const [b, bctx] = makeCanvas(256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 3200; i++) {
    const x = hash(i, 21) * 256;
    const y = hash(i, 22) * 256;
    const n = hash(i, 23);
    ctx.fillStyle = n > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,35,30,0.07)';
    ctx.fillRect(x, y, 4, 4);
    const bv = Math.floor(110 + n * 48);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 3, 3);
  }
  return {
    map: configureTex(c, repeatX, repeatY, true),
    bumpMap: configureTex(b, repeatX, repeatY, false),
  };
}

export function createBrickTextures(baseHex = '#9a3412', repeatX = 4, repeatY = 2): PbrTextureSet {
  const [c, ctx] = makeCanvas(256);
  const [b, bctx] = makeCanvas(256);
  ctx.fillStyle = '#cbd5e1'; // mortar
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 256, 256);

  const brickH = 24;
  const brickW = 60;
  for (let row = 0; row < 11; row++) {
    const offset = row % 2 === 0 ? 0 : 30;
    for (let col = -1; col < 5; col++) {
      const bx = col * (brickW + 4) + offset;
      const by = row * (brickH + 4);
      const shade = 0.86 + hash(row, col + 10) * 0.28;
      const colObj = new THREE.Color(baseHex).multiplyScalar(shade);
      ctx.fillStyle = `#${colObj.getHexString()}`;
      ctx.fillRect(bx, by, brickW, brickH);
      bctx.fillStyle = '#bcbcbc';
      bctx.fillRect(bx, by, brickW, brickH);
    }
  }
  return {
    map: configureTex(c, repeatX, repeatY, true),
    bumpMap: configureTex(b, repeatX, repeatY, false),
  };
}

export function createTurfTextures(repeatX = 6, repeatY = 4): PbrTextureSet {
  const [c, ctx] = makeCanvas(256);
  const [b, bctx] = makeCanvas(256);
  // Subtle mowed pitch stripes
  for (let s = 0; s < 4; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#15803d' : '#1b8f46';
    ctx.fillRect(s * 64, 0, 64, 256);
  }
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = hash(i, 31) * 256;
    const y = hash(i, 32) * 256;
    const n = hash(i, 33);
    ctx.fillStyle = n > 0.5 ? 'rgba(200,255,200,0.12)' : 'rgba(10,45,20,0.12)';
    ctx.fillRect(x, y, 2, 3);
    const bv = Math.floor(100 + n * 70);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 2, 2);
  }
  return {
    map: configureTex(c, repeatX, repeatY, true),
    bumpMap: configureTex(b, repeatX, repeatY, false),
  };
}
