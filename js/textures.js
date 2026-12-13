import * as THREE from 'three';

const textureCache = new Map();

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d'), size };
}

function finalizeTexture(canvas, { srgb = true, repeat = [1, 1], wrap = THREE.RepeatWrapping } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeGrassSet() {
  const rand = seededRandom(101);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#38a149');
  grad.addColorStop(0.5, '#48b853');
  grad.addColorStop(1, '#2f8f3f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Soft mossy patches
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 28;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(134, 239, 172, 0.16)' : 'rgba(20, 83, 45, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grass blades
  for (let i = 0; i < 1200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 9;
    const dx = (rand() - 0.5) * 4;
    const light = rand();
    ctx.strokeStyle =
      light > 0.65 ? 'rgba(163, 230, 53, 0.45)' : light > 0.3 ? 'rgba(34, 197, 94, 0.42)' : 'rgba(21, 128, 61, 0.45)';
    ctx.lineWidth = 1.1 + rand() * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y - len);
    ctx.stroke();

    const bv = Math.floor(110 + light * 120);
    bctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + dx, y - len);
    bctx.stroke();
  }

  // Subtle tiny wildflowers
  const flowerColors = ['#fef08a', '#ffffff', '#fbcfe8', '#bae6fd'];
  for (let i = 0; i < 18; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = flowerColors[Math.floor(rand() * flowerColors.length)];
    ctx.beginPath();
    ctx.arc(x, y, 1.8 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
  };
}

function makeStoneSet(seed = 202, baseHex = '#64748b', lightHex = '#94a3b8', darkHex = '#334155') {
  const rand = seededRandom(seed);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  // Soft mineral mottling
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 34;
    ctx.fillStyle = rand() > 0.5 ? lightHex : darkHex;
    ctx.globalAlpha = 0.14 + rand() * 0.14;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = rand() > 0.5 ? 165 : 85;
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.22)`;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sculpted stone facets / subtle cracks
  ctx.strokeStyle = darkHex;
  bctx.strokeStyle = '#202020';
  for (let i = 0; i < 28; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.2 + rand() * 1.4;
    bctx.lineWidth = 2;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(x, y);
    bctx.moveTo(x, y);
    const steps = 3 + Math.floor(rand() * 3);
    for (let s = 0; s < steps; s++) {
      x += (rand() - 0.5) * 44;
      y += (rand() - 0.5) * 44;
      ctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    ctx.stroke();
    bctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Fine grit speckles
  for (let i = 0; i < 500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
  };
}

function makeMarbleSet() {
  const rand = seededRandom(303);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);

  ctx.fillStyle = '#e8edf3';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, size, size);

  // Subtle tile checkerboard
  const tile = size / 2;
  ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
  ctx.fillRect(0, 0, tile, tile);
  ctx.fillRect(tile, tile, tile, tile);

  // Veins
  for (let i = 0; i < 14; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.strokeStyle = rand() > 0.3 ? 'rgba(100, 116, 139, 0.22)' : 'rgba(234, 179, 8, 0.16)';
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rand() - 0.5) * 55;
      y += (rand() - 0.5) * 55;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Tile grout lines
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#303030';
  bctx.lineWidth = 4;
  for (const pos of [0, tile, size]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(pos, 0);
    bctx.lineTo(pos, size);
    bctx.moveTo(0, pos);
    bctx.lineTo(size, pos);
    bctx.stroke();
  }

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
  };
}

function makeWoodSet() {
  const rand = seededRandom(404);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);

  ctx.fillStyle = '#b46a2c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#999999';
  bctx.fillRect(0, 0, size, size);

  const planks = 6;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const tone = (rand() - 0.5) * 26;
    const r = Math.min(255, Math.max(0, 184 + tone));
    const g = Math.min(255, Math.max(0, 114 + tone * 0.7));
    const bl = Math.min(255, Math.max(0, 56 + tone * 0.4));
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
    ctx.fillRect(0, y0, size, plankH - 2);

    // Grain streaks
    for (let i = 0; i < 22; i++) {
      const gy = y0 + rand() * (plankH - 3);
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(92, 45, 16, 0.28)' : 'rgba(253, 224, 155, 0.16)';
      ctx.lineWidth = 0.8 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(size * 0.3, gy + (rand() - 0.5) * 4, size * 0.7, gy + (rand() - 0.5) * 4, size, gy);
      ctx.stroke();

      bctx.strokeStyle = rand() > 0.5 ? '#7a7a7a' : '#b8b8b8';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(size, gy);
      bctx.stroke();
    }

    // Gap
    ctx.fillStyle = '#451a03';
    ctx.fillRect(0, y0 + plankH - 2.5, size, 2.5);
    bctx.fillStyle = '#181818';
    bctx.fillRect(0, y0 + plankH - 3, size, 3);
  }

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
  };
}

function makeVolcanicSet() {
  const rand = seededRandom(505);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);
  const { canvas: e, ctx: ectx } = makeCanvas(256);

  ctx.fillStyle = '#2c2725';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#757575';
  bctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  for (let i = 0; i < 80; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 28;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(87, 83, 78, 0.28)' : 'rgba(28, 25, 23, 0.45)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glowing magma veins
  for (let i = 0; i < 12; i++) {
    let x = rand() * size;
    let y = rand() * size;
    const pts = [[x, y]];
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 60;
      y += (rand() - 0.5) * 60;
      pts.push([x, y]);
    }
    const drawPath = (target) => {
      target.beginPath();
      target.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) target.lineTo(pts[k][0], pts[k][1]);
      target.stroke();
    };
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 4;
    drawPath(ctx);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    drawPath(ctx);

    ectx.strokeStyle = '#f97316';
    ectx.lineWidth = 5;
    drawPath(ectx);
    ectx.strokeStyle = '#fef08a';
    ectx.lineWidth = 2;
    drawPath(ectx);

    bctx.strokeStyle = '#101010';
    bctx.lineWidth = 5;
    drawPath(bctx);
  }

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
    emissiveMap: finalizeTexture(e, { srgb: true }),
  };
}

function makeLavaSet() {
  const rand = seededRandom(606);
  const { canvas: c, ctx, size } = makeCanvas(256);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.72);
  grad.addColorStop(0, '#f97316');
  grad.addColorStop(0.6, '#dc2626');
  grad.addColorStop(1, '#9a3412');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 32;
    const g2 = ctx.createRadialGradient(x, y, 1, x, y, r);
    if (rand() > 0.35) {
      g2.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      g2.addColorStop(0.45, 'rgba(249, 115, 22, 0.65)');
      g2.addColorStop(1, 'rgba(234, 88, 12, 0)');
    } else {
      g2.addColorStop(0, 'rgba(67, 20, 7, 0.78)');
      g2.addColorStop(0.6, 'rgba(124, 45, 18, 0.3)');
      g2.addColorStop(1, 'rgba(124, 45, 18, 0)');
    }
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(c, { srgb: true, repeat: [12, 12] }),
  };
}

function makePitchSet() {
  const rand = seededRandom(707);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);

  const stripes = 4;
  const stripeW = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#16a34a' : '#22c55e';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, size);
  }

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 4);
    bctx.fillStyle = rand() > 0.5 ? '#9c9c9c' : '#666666';
    bctx.fillRect(x, y, 2, 4);
  }

  // Crisp stadium perimeter chalk line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
  };
}

function makeCastleStoneSet() {
  const rand = seededRandom(808);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#252525';
  bctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const bh = size / rows;
  const bw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + offset;
      const y = r * bh;
      const shade = 72 + Math.floor(rand() * 34);
      const blue = shade + 18;
      ctx.fillStyle = `rgb(${shade},${shade + 8},${blue})`;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, bw - 6, bh - 6, 8);
      ctx.fill();

      // Top highlight
      ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
      ctx.fillRect(x + 6, y + 6, bw - 12, 6);

      bctx.fillStyle = `rgb(${160 + Math.floor(rand() * 50)},${160 + Math.floor(rand() * 50)},${160 + Math.floor(rand() * 50)})`;
      bctx.beginPath();
      bctx.roundRect(x + 4, y + 4, bw - 8, bh - 8, 8);
      bctx.fill();
    }
  }

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
  };
}

function makeGoldSet() {
  const rand = seededRandom(909);
  const { canvas: c, ctx, size } = makeCanvas(256);
  const { canvas: b, ctx: bctx } = makeCanvas(256);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.5, '#f59e0b');
  grad.addColorStop(1, '#fef08a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 200; i++) {
    const y = rand() * size;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(180,83,9,0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();

    bctx.strokeStyle = rand() > 0.5 ? '#9c9c9c' : '#686868';
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(size, y);
    bctx.stroke();
  }

  // Ornamental border
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.7)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  return {
    map: finalizeTexture(c, { srgb: true }),
    bumpMap: finalizeTexture(b, { srgb: false }),
  };
}

function makeColaCanTexture() {
  const { canvas: c, ctx, size } = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#b91c1c');
  grad.addColorStop(0.25, '#ef4444');
  grad.addColorStop(0.5, '#dc2626');
  grad.addColorStop(0.75, '#f87171');
  grad.addColorStop(1, '#b91c1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Silver top & bottom bands
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, size, 16);
  ctx.fillRect(0, size - 16, size, 16);

  // Dynamic white wave ribbon
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(-10, size * 0.62);
  ctx.bezierCurveTo(size * 0.3, size * 0.36, size * 0.7, size * 0.76, size + 10, size * 0.42);
  ctx.stroke();

  // Subtle condensation droplets
  const rand = seededRandom(1111);
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = 24 + rand() * (size - 48);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.RepeatWrapping });
}

function makePepsiCanTexture() {
  const { canvas: c, ctx, size } = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#1e3a8a');
  grad.addColorStop(0.35, '#2563eb');
  grad.addColorStop(0.7, '#1d4ed8');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, size, 16);
  ctx.fillRect(0, size - 16, size, 16);

  // Iconic red/white/blue wave
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, size * 0.45);
  ctx.bezierCurveTo(size * 0.35, size * 0.25, size * 0.65, size * 0.7, size, size * 0.45);
  ctx.lineTo(size, size * 0.62);
  ctx.bezierCurveTo(size * 0.65, size * 0.85, size * 0.35, size * 0.42, 0, size * 0.62);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.48, 36, Math.PI * 0.95, Math.PI * 1.98);
  ctx.fill();

  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.RepeatWrapping });
}

function makeMarlboroPackTexture() {
  const { canvas: c, ctx, size } = makeCanvas(256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);

  // Red chevron roof
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.lineTo(size, size * 0.44);
  ctx.lineTo(size * 0.5, size * 0.22);
  ctx.lineTo(0, size * 0.44);
  ctx.closePath();
  ctx.fill();

  // Gold crest
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.54, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MARLBORO', size * 0.5, size * 0.76);

  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping });
}

function makeFabricBump() {
  const { canvas: b, ctx, size } = makeCanvas(128);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#969696' : '#6c6c6c';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)';
    ctx.fillRect(x, 0, 2, size);
  }
  return finalizeTexture(b, { srgb: false, repeat: [3, 3] });
}

function makeSoftShadowTexture() {
  const { canvas: c, ctx, size } = makeCanvas(128);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.58)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.28)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping });
}

function makePortalSwirlTexture() {
  const { canvas: c, ctx, size } = makeCanvas(256);
  const cx = size / 2;
  const cy = size / 2;

  const base = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.5);
  base.addColorStop(0, '#ffffff');
  base.addColorStop(0.28, '#7dd3fc');
  base.addColorStop(0.62, '#0284c7');
  base.addColorStop(0.9, '#312e81');
  base.addColorStop(1, 'rgba(49, 46, 129, 0)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
  for (let arm = 0; arm < 5; arm++) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    const startAngle = (arm / 5) * Math.PI * 2;
    for (let t = 0; t < 36; t++) {
      const r = (t / 35) * (size * 0.45);
      const a = startAngle + t * 0.14;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping });
}

function makeStadiumPitchTexture() {
  const { canvas: c, ctx, size } = makeCanvas(512);
  const stripes = 10;
  const stripeH = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.fillRect(0, i * stripeH, size, stripeH + 1);
  }
  // White pitch markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, size - 40, size - 40);
  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(20, size / 2);
  ctx.lineTo(size - 20, size / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 56, 0, Math.PI * 2);
  ctx.stroke();
  // Penalty boxes
  ctx.strokeRect(size * 0.28, 20, size * 0.44, 72);
  ctx.strokeRect(size * 0.28, size - 92, size * 0.44, 72);
  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping });
}

function makeBoardGameTexture() {
  const { canvas: c, ctx, size } = makeCanvas(512);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, size, size);
  const tiles = 8;
  const tw = size / tiles;
  const palette = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4'];
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const isBorder = x === 0 || y === 0 || x === tiles - 1 || y === tiles - 1;
      ctx.fillStyle = isBorder
        ? palette[(x + y) % palette.length]
        : (x + y) % 2 === 0
          ? '#fde68a'
          : '#fed7aa';
      ctx.fillRect(x * tw + 2, y * tw + 2, tw - 4, tw - 4);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * tw + 2, y * tw + 2, tw - 4, tw - 4);
    }
  }
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, size - 10, size - 10);
  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping });
}

function makeSoccerBallTexture() {
  const { canvas: c, ctx, size } = makeCanvas(256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#0f172a';
  const rows = 4;
  const cols = 6;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if ((r + col) % 2 === 0) {
        const cx = ((col + 0.5) / cols) * size;
        const cy = ((r + 0.5) / rows) * size;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(a) * 16;
          const py = cy + Math.sin(a) * 16;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  return finalizeTexture(c, { srgb: true, repeat: [1, 1], wrap: THREE.RepeatWrapping });
}

function makeEstancoSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 192);
  grad.addColorStop(0, '#7f1d1d');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🚬 ESTANCO BORJA 🥤', 256, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('TABACOS · JUEGOS DE MESA · CONSOLAS', 256, 142);
  return finalizeTexture(canvas, { srgb: true, repeat: [1, 1], wrap: THREE.ClampToEdgeWrapping });
}

function makeStreetAsphaltTexture() {
  const rand = seededRandom(1414);
  const { canvas: c, ctx, size } = makeCanvas(512);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, size, size);

  // Subtle asphalt aggregate
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.18)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Sidewalk curbs top & bottom
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, size, 88);
  ctx.fillRect(0, size - 88, size, 88);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 84, size, 8);
  ctx.fillRect(0, size - 92, size, 8);

  // Dashed yellow center line
  ctx.fillStyle = '#facc15';
  for (let x = 16; x < size; x += 96) {
    ctx.fillRect(x, size / 2 - 7, 56, 14);
  }

  return finalizeTexture(c, { srgb: true, repeat: [10, 1], wrap: THREE.RepeatWrapping });
}

export function getTextureSet(name) {
  if (textureCache.has(name)) return textureCache.get(name);
  let set;
  switch (name) {
    case 'grass':
      set = makeGrassSet();
      break;
    case 'stone':
      set = makeStoneSet(202, '#64748b', '#94a3b8', '#334155');
      break;
    case 'rock':
      set = makeStoneSet(209, '#78716c', '#a8a29e', '#44403c');
      break;
    case 'marble':
      set = makeMarbleSet();
      break;
    case 'wood':
      set = makeWoodSet();
      break;
    case 'volcanic':
      set = makeVolcanicSet();
      break;
    case 'lava':
      set = makeLavaSet();
      break;
    case 'pitch':
      set = makePitchSet();
      break;
    case 'castleStone':
      set = makeCastleStoneSet();
      break;
    case 'gold':
      set = makeGoldSet();
      break;
    default:
      set = makeStoneSet();
  }
  textureCache.set(name, set);
  return set;
}

export function getTexture(name) {
  if (textureCache.has(`single:${name}`)) return textureCache.get(`single:${name}`);
  let tex;
  switch (name) {
    case 'colaCan':
      tex = makeColaCanTexture();
      break;
    case 'pepsiCan':
      tex = makePepsiCanTexture();
      break;
    case 'marlboroPack':
      tex = makeMarlboroPackTexture();
      break;
    case 'fabricBump':
      tex = makeFabricBump();
      break;
    case 'softShadow':
      tex = makeSoftShadowTexture();
      break;
    case 'portalSwirl':
      tex = makePortalSwirlTexture();
      break;
    case 'stadiumPitch':
      tex = makeStadiumPitchTexture();
      break;
    case 'boardGame':
      tex = makeBoardGameTexture();
      break;
    case 'soccerBall':
      tex = makeSoccerBallTexture();
      break;
    case 'estancoSign':
      tex = makeEstancoSignTexture();
      break;
    case 'streetAsphalt':
      tex = makeStreetAsphaltTexture();
      break;
    default:
      tex = getTextureSet('stone').map;
  }
  textureCache.set(`single:${name}`, tex);
  return tex;
}

export function createEnvironmentMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Gradient dome for natural sky/ground reflections
  const skyGeo = new THREE.SphereGeometry(20, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0x60a5fa) },
      horizonColor: { value: new THREE.Color(0xe0f2fe) },
      bottomColor: { value: new THREE.Color(0x334155) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(horizonColor, topColor, pow(h, 0.7))
          : mix(horizonColor, bottomColor, pow(-h, 0.6));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  // Soft studio highlight panels for crisp specular glints on gold and soda cans
  const panelGeo = new THREE.PlaneGeometry(8, 8);
  const sunPanel = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xfffbeb, side: THREE.DoubleSide }));
  sunPanel.position.set(10, 10, 8);
  sunPanel.lookAt(0, 0, 0);
  envScene.add(sunPanel);

  const coolPanel = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide }));
  coolPanel.position.set(-10, 6, -8);
  coolPanel.lookAt(0, 0, 0);
  envScene.add(coolPanel);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

export function createSkyDome(levelId, skyColor, fogColor) {
  const isNight = levelId === 1 || levelId === 5 || levelId === 6;
  const isSunset = levelId === 3;
  const isLava = levelId === 4;

  const topHex = isNight ? 0x0b1120 : isSunset ? 0xea580c : isLava ? 0x431407 : skyColor;
  const midHex = isNight ? skyColor : isSunset ? 0xfbbf24 : isLava ? 0x9a3412 : fogColor;
  const botHex = isNight ? fogColor : isSunset ? 0xfef3c7 : isLava ? 0xea580c : 0xe0f2fe;
  const sunColor = isNight ? 0xe0e7ff : isSunset ? 0xfff7ed : isLava ? 0xfdba74 : 0xfffbeb;
  const sunDir = isNight
    ? new THREE.Vector3(-0.35, 0.42, -0.84).normalize()
    : new THREE.Vector3(0.45, 0.36, -0.82).normalize();

  const geo = new THREE.SphereGeometry(190, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(topHex) },
      midColor: { value: new THREE.Color(midHex) },
      botColor: { value: new THREE.Color(botHex) },
      sunColor: { value: new THREE.Color(sunColor) },
      sunDir: { value: sunDir },
      nightFactor: { value: isNight ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 botColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      uniform float nightFactor;
      varying vec3 vDir;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        float h = clamp(vDir.y, -1.0, 1.0);
        vec3 col = h >= 0.0
          ? mix(midColor, topColor, pow(h, 0.62))
          : mix(midColor, botColor, pow(-h, 0.55));

        float sunAmt = max(dot(normalize(vDir), sunDir), 0.0);
        col += sunColor * pow(sunAmt, 14.0) * 0.32;
        col += sunColor * smoothstep(0.994, 0.9985, sunAmt) * (nightFactor > 0.5 ? 0.95 : 1.15);

        if (nightFactor > 0.5 && h > 0.05) {
          vec3 grid = vDir * 120.0;
          vec3 cell = floor(grid);
          vec3 local = fract(grid) - 0.5;
          float s = hash(cell);
          if (s > 0.992) {
            float d = length(local);
            float star = smoothstep(0.32, 0.04, d);
            col += vec3(0.95, 0.97, 1.0) * star * 1.1;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(geo, mat);
  dome.frustumCulled = false;
  return dome;
}

function makeFluffyCloud(tint = 0xffffff, scale = 1) {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.95,
    metalness: 0,
    emissive: tint,
    emissiveIntensity: 0.16,
  });
  const puffs = [
    [0, 0, 0, 2.2],
    [-2.0, -0.35, 0.3, 1.65],
    [2.1, -0.25, -0.2, 1.75],
    [-0.9, 0.85, -0.2, 1.5],
    [0.95, 0.65, 0.35, 1.4],
  ];
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x, y, z);
    m.scale.y = 0.72;
    cloud.add(m);
  }
  cloud.scale.setScalar(scale);
  return cloud;
}

export function createSkyDecor(levelId) {
  const group = new THREE.Group();
  const rand = seededRandom(levelId * 777 + 13);

  if (levelId === 2 || levelId === 3) {
    const cloudTint = levelId === 3 ? 0xffedd5 : 0xffffff;
    for (let i = 0; i < 14; i++) {
      const c = makeFluffyCloud(cloudTint, 1.1 + rand() * 1.4);
      const side = i % 2 === 0 ? -1 : 1;
      c.position.set(side * (16 + rand() * 38), 10 + rand() * 20, 10 - i * 8.5 + (rand() - 0.5) * 10);
      c.userData = { speed: 0.35 + rand() * 0.45, baseX: c.position.x };
      group.add(c);
    }

    // Distant fairytale peaks
    const peakMat = new THREE.MeshStandardMaterial({
      color: levelId === 3 ? 0xc2410c : 0x64748b,
      roughness: 0.95,
    });
    for (let i = 0; i < 6; i++) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(16 + rand() * 10, 38 + rand() * 26, 7), peakMat);
      peak.position.set(-65 + i * 26, -12, -108 - rand() * 20);
      group.add(peak);
    }
  } else if (levelId === 4 || levelId === 6) {
    const spireColor = levelId === 4 ? 0x292524 : 0x1e1b4b;
    const spireMat = new THREE.MeshStandardMaterial({ color: spireColor, roughness: 0.9 });
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const h = 28 + rand() * 34;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(7 + rand() * 6, h, 6), spireMat);
      spire.position.set(side * (24 + rand() * 30), h * 0.15 - 12, 5 - i * 10);
      group.add(spire);
    }
    if (levelId === 6) {
      // Soft glowing castle atmosphere clouds
      for (let i = 0; i < 8; i++) {
        const c = makeFluffyCloud(0x4338ca, 1.3 + rand() * 1.1);
        c.position.set((rand() - 0.5) * 90, 20 + rand() * 16, -20 - i * 14);
        c.userData = { speed: 0.28 + rand() * 0.35, baseX: c.position.x };
        group.add(c);
      }
    }
  } else {
    // Levels 1 & 5: sleek distant night cityscape/stadium atmosphere rings + soft clouds
    const cloudTint = levelId === 5 ? 0x3b82f6 : 0x64748b;
    for (let i = 0; i < 10; i++) {
      const c = makeFluffyCloud(cloudTint, 1.0 + rand() * 1.2);
      const side = i % 2 === 0 ? -1 : 1;
      c.position.set(side * (18 + rand() * 34), 14 + rand() * 18, 6 - i * 9);
      c.userData = { speed: 0.25 + rand() * 0.35, baseX: c.position.x };
      group.add(c);
    }
  }

  return group;
}
