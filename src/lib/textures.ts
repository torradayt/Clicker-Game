/* ============================================================
   Procedural texture engine
   Every paper, fabric, print and grain texture is generated
   from deterministic noise into an offscreen tile and cached.
   No network assets are required; imported textures still work.
   ============================================================ */

import { mulberry32, rand01 } from './rng';
import { TEXTURE_LIBRARY } from './defaults';
import { hexToRgb } from './color';
import type { TextureSettings } from '../types';

const TILE = 512;
type Ctx = CanvasRenderingContext2D;

/* ---------- tileable value-noise field ---------- */

function makeField(size: number, seed: number, freq: number, octaves: number, gain = 0.55): Float32Array {
  const out = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const g = Math.max(2, Math.round(freq * Math.pow(2, o)));
    const grid = new Float32Array(g * g);
    const rnd = mulberry32(seed + o * 7919);
    for (let i = 0; i < grid.length; i++) grid[i] = rnd();
    const step = size / g;
    for (let y = 0; y < size; y++) {
      const gy = y / step;
      const y0 = Math.floor(gy) % g, y1 = (y0 + 1) % g;
      const ty = gy - Math.floor(gy);
      const fy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < size; x++) {
        const gx = x / step;
        const x0 = Math.floor(gx) % g, x1 = (x0 + 1) % g;
        const tx = gx - Math.floor(gx);
        const fx = tx * tx * (3 - 2 * tx);
        const a = grid[y0 * g + x0], b = grid[y0 * g + x1];
        const c = grid[y1 * g + x0], d = grid[y1 * g + x1];
        const v = (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
        out[y * size + x] += v * amp;
      }
    }
    total += amp;
    amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

function mkCanvas(w = TILE, h = TILE): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function paintBase(ctx: Ctx, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, TILE, TILE);
}

/** Modulate an existing canvas with a noise field (0..1) mapped to alpha of black/white. */
function modulate(ctx: Ctx, field: Float32Array, amount: number, mode: 'multiply' | 'screen' | 'overlay' = 'multiply', dark = '#000000', light = '#ffffff') {
  const img = ctx.getImageData(0, 0, TILE, TILE);
  const d = hexToRgb(dark), l = hexToRgb(light);
  const data = img.data;
  for (let i = 0, p = 0; i < field.length; i++, p += 4) {
    const v = field[i]; // 0..1
    if (mode === 'multiply') {
      const f = 1 - amount * (1 - v);
      data[p] *= f; data[p + 1] *= f; data[p + 2] *= f;
    } else if (mode === 'screen') {
      const f = amount * v;
      data[p] += (l.r - data[p]) * f;
      data[p + 1] += (l.g - data[p + 1]) * f;
      data[p + 2] += (l.b - data[p + 2]) * f;
    } else {
      const sign = v - 0.5;
      if (sign >= 0) {
        const f = amount * sign * 2;
        data[p] += (l.r - data[p]) * f; data[p + 1] += (l.g - data[p + 1]) * f; data[p + 2] += (l.b - data[p + 2]) * f;
      } else {
        const f = amount * -sign * 2;
        data[p] += (d.r - data[p]) * f; data[p + 1] += (d.g - data[p + 1]) * f; data[p + 2] += (d.b - data[p + 2]) * f;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function speckle(ctx: Ctx, seed: number, count: number, sizeMin: number, sizeMax: number, colors: string[], alpha = 0.5) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.35 + rnd() * 0.65);
    ctx.fillStyle = colors[Math.floor(rnd() * colors.length)];
    const s = sizeMin + rnd() * (sizeMax - sizeMin);
    ctx.beginPath();
    ctx.ellipse(rnd() * TILE, rnd() * TILE, s * (0.5 + rnd()), s * (0.4 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function fibers(ctx: Ctx, seed: number, count: number, colors: string[], lenMax = 16, alpha = 0.3) {
  const rnd = mulberry32(seed);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    ctx.strokeStyle = colors[Math.floor(rnd() * colors.length)];
    ctx.globalAlpha = alpha * (0.3 + rnd() * 0.7);
    ctx.lineWidth = 0.5 + rnd() * 1.2;
    const x = rnd() * TILE, y = rnd() * TILE;
    const a = rnd() * Math.PI * 2, l = 3 + rnd() * lenMax;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.5) * l * 0.5, y + Math.sin(a + 0.5) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function halftone(ctx: Ctx, seed: number, cell: number, color: string, maxR: number, alpha = 0.5) {
  const field = makeField(TILE, seed, 6, 2, 0.6);
  ctx.fillStyle = color;
  let i = 0;
  for (let y = 0; y < TILE; y += cell) {
    for (let x = 0; x < TILE; x += cell) {
      i++;
      const v = field[(y * TILE + x) % field.length];
      const r = maxR * Math.max(0, Math.min(1, v * 1.5 - 0.1));
      if (r < 0.25) continue;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function ruledLines(ctx: Ctx, every: number, color: string, alpha: number, width = 1) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  for (let y = every; y < TILE; y += every) {
    ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(TILE, y + 0.5); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function weave(ctx: Ctx, seed: number, cell: number, light: string, dark: string, contrast: number) {
  const rnd = mulberry32(seed);
  for (let y = 0; y < TILE; y += cell) {
    for (let x = 0; x < TILE; x += cell) {
      const horiz = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0;
      const jitter = (rnd() - 0.5) * contrast * 30;
      ctx.fillStyle = horiz ? light : dark;
      ctx.globalAlpha = 0.35 + Math.abs(jitter) / 60;
      ctx.fillRect(x, y, cell, cell);
      // thread highlight
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#ffffff';
      if (horiz) ctx.fillRect(x, y, cell, Math.max(1, cell * 0.3));
      else ctx.fillRect(x, y, Math.max(1, cell * 0.3), cell);
    }
  }
  ctx.globalAlpha = 1;
}

/* ---------- board texture recipes ---------- */

function recipe(id: string): HTMLCanvasElement {
  const def = TEXTURE_LIBRARY.find((t) => t.id === id) ?? TEXTURE_LIBRARY[0];
  const c = mkCanvas();
  const ctx = c.getContext('2d')!;
  const { tone, ink } = def;
  switch (id) {
    case 'paper-smooth': {
      paintBase(ctx, tone);
      modulate(ctx, makeField(TILE, 11, 4, 3), 0.05, 'multiply');
      speckle(ctx, 12, 300, 0.3, 1.1, [ink, '#ffffff'], 0.18);
      break;
    }
    case 'paper-recycled': {
      paintBase(ctx, tone);
      modulate(ctx, makeField(TILE, 21, 5, 4), 0.16, 'overlay');
      speckle(ctx, 22, 1500, 0.4, 2.2, [ink, '#c8bfa9', '#7d7666', '#ffffff'], 0.35);
      fibers(ctx, 23, 700, [ink, '#ffffff', '#b3aa93'], 22, 0.22);
      break;
    }
    case 'paper-crumpled': {
      paintBase(ctx, tone);
      const f = makeField(TILE, 31, 5, 4, 0.6);
      const ridge = new Float32Array(f.length);
      for (let i = 0; i < f.length; i++) ridge[i] = 1 - Math.abs(f[i] * 2 - 1);
      modulate(ctx, ridge, 0.55, 'overlay');
      modulate(ctx, makeField(TILE, 33, 2, 2), 0.2, 'multiply');
      fibers(ctx, 34, 200, [ink, '#ffffff'], 30, 0.12);
      break;
    }
    case 'paper-newsprint': {
      paintBase(ctx, tone);
      modulate(ctx, makeField(TILE, 41, 4, 3), 0.12, 'multiply');
      // columns of type-like marks
      const rnd = mulberry32(42);
      ctx.fillStyle = ink;
      for (let col = 0; col < 5; col++) {
        const cx = 20 + col * 100;
        let y = 18;
        while (y < TILE - 10) {
          const lines = 3 + Math.floor(rnd() * 4);
          for (let l = 0; l < lines && y < TILE - 6; l++) {
            let x = cx;
            const width = 78;
            while (x < cx + width) {
              const w = 2 + rnd() * 9;
              const gap = 1.5 + rnd() * 2;
              if (x + w > cx + width) break;
              ctx.globalAlpha = 0.16 + rnd() * 0.16;
              ctx.fillRect(x, y, Math.min(w, cx + width - x), 1.6);
              x += w + gap;
            }
            y += 3.4;
          }
          y += 4;
        }
      }
      ctx.globalAlpha = 1;
      speckle(ctx, 43, 400, 0.4, 1.6, [ink], 0.12);
      break;
    }
    case 'paper-notebook': {
      paintBase(ctx, '#f8f4e8');
      modulate(ctx, makeField(TILE, 51, 5, 3), 0.05, 'multiply');
      ruledLines(ctx, 28, '#8ea3c4', 0.35, 1);
      // punched holes along left edge, tile as vertical band
      ctx.fillStyle = 'rgba(120,110,95,0.12)';
      for (let y = 24; y < TILE; y += 64) { ctx.beginPath(); ctx.arc(16, y, 7, 0, Math.PI * 2); ctx.fill(); }
      speckle(ctx, 52, 220, 0.3, 1, [ink], 0.14);
      break;
    }
    case 'paper-vintage': {
      paintBase(ctx, tone);
      const mottle = makeField(TILE, 61, 4, 4);
      modulate(ctx, mottle, 0.42, 'multiply', '#7a5a33', '#fff6e0');
      // stains
      const rnd = mulberry32(62);
      for (let i = 0; i < 16; i++) {
        const x = rnd() * TILE, y = rnd() * TILE, r = 12 + rnd() * 60;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(140,100,52,0.16)');
        g.addColorStop(0.7, 'rgba(140,100,52,0.07)');
        g.addColorStop(1, 'rgba(140,100,52,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      fibers(ctx, 63, 420, ['#9a7748', '#fff4dd'], 24, 0.16);
      break;
    }
    case 'paper-cardstock': {
      paintBase(ctx, tone);
      modulate(ctx, makeField(TILE, 71, 6, 4), 0.12, 'overlay');
      speckle(ctx, 72, 700, 0.4, 1.4, [ink, '#ffffff'], 0.16);
      fibers(ctx, 73, 260, [ink, '#ffffff'], 12, 0.1);
      break;
    }
    case 'fabric-linen': {
      paintBase(ctx, tone);
      weave(ctx, 81, 4, tone, '#c9bfa9', 0.5);
      modulate(ctx, makeField(TILE, 82, 3, 3), 0.15, 'multiply');
      fibers(ctx, 83, 260, [ink, '#ffffff'], 14, 0.12);
      break;
    }
    case 'fabric-canvas': {
      paintBase(ctx, tone);
      weave(ctx, 91, 6, '#e3d3b4', '#c4ae86', 0.7);
      modulate(ctx, makeField(TILE, 92, 4, 3), 0.22, 'multiply');
      fibers(ctx, 93, 420, ['#8a7351', '#f3e8d2'], 18, 0.2);
      break;
    }
    case 'fabric-knit': {
      paintBase(ctx, tone);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      const cell = 16;
      for (let row = 0; row < TILE / cell; row++) {
        for (let col = 0; col < TILE / cell; col++) {
          const x = col * cell + (row % 2 ? cell / 2 : 0);
          const y = row * cell;
          ctx.globalAlpha = 0.12;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + cell * 0.5, y + cell * 0.9, x + cell, y);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + cell * 0.25, y + 2);
          ctx.quadraticCurveTo(x + cell * 0.6, y + cell * 0.5, x + cell * 0.25, y + cell * 0.8);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      modulate(ctx, makeField(TILE, 101, 3, 3), 0.12, 'multiply');
      break;
    }
    case 'fabric-burlap': {
      paintBase(ctx, tone);
      const cell = 10;
      const rnd = mulberry32(111);
      for (let y = 0; y < TILE; y += cell) {
        for (let x = 0; x < TILE; x += cell) {
          ctx.globalAlpha = 0.2 + rnd() * 0.3;
          ctx.fillStyle = (x / cell + y / cell) % 2 === 0 ? '#c8b48e' : '#b19a70';
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
      ctx.globalAlpha = 1;
      modulate(ctx, makeField(TILE, 112, 5, 3), 0.25, 'overlay');
      fibers(ctx, 113, 300, ['#7a6647', '#f0e3c8'], 10, 0.18);
      break;
    }
    case 'grain-fine': {
      paintBase(ctx, '#efeeea');
      modulate(ctx, makeField(TILE, 121, 64, 2, 0.5), 0.5, 'overlay');
      break;
    }
    case 'grain-gritty': {
      paintBase(ctx, '#eae7df');
      const f = makeField(TILE, 131, 32, 3, 0.5);
      for (let i = 0; i < f.length; i++) f[i] = Math.pow(f[i], 1.8);
      modulate(ctx, f, 0.75, 'overlay');
      speckle(ctx, 132, 900, 0.4, 1.8, ['#5b5446', '#ffffff'], 0.25);
      break;
    }
    case 'grain-fiber': {
      paintBase(ctx, tone);
      // keep ALPHA for grain overlays: this tile is used with overlay blending
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.86)';
      ctx.fillRect(0, 0, TILE, TILE);
      ctx.globalCompositeOperation = 'source-over';
      fibers(ctx, 141, 1600, ['#948971', '#ffffff', '#b5aa91'], 14, 0.2);
      modulate(ctx, makeField(TILE, 142, 48, 2), 0.2, 'overlay');
      break;
    }
    case 'print-halftone': {
      paintBase(ctx, tone);
      halftone(ctx, 151, 6, '#b7563d', 2.6, 0.4);
      modulate(ctx, makeField(TILE, 152, 4, 3), 0.06, 'multiply');
      break;
    }
    case 'print-riso': {
      paintBase(ctx, tone);
      const f = makeField(TILE, 161, 5, 4);
      modulate(ctx, f, 0.5, 'multiply', '#1f5651', '#ffffff');
      speckle(ctx, 162, 1100, 0.4, 2.4, ['#2c7a74', '#d76a4c'], 0.16);
      halftone(ctx, 163, 7, '#2c7a74', 1.4, 0.16);
      break;
    }
    case 'print-xerox': {
      paintBase(ctx, tone);
      const f = makeField(TILE, 171, 24, 2, 0.6);
      for (let i = 0; i < f.length; i++) f[i] = f[i] > 0.62 ? 1 : 0;
      modulate(ctx, f, 0.22, 'multiply', '#2c2925', '#ffffff');
      speckle(ctx, 172, 2200, 0.3, 1.4, ['#4d4a42', '#ffffff'], 0.22);
      // streaks
      const rnd = mulberry32(173);
      for (let i = 0; i < 26; i++) {
        ctx.globalAlpha = 0.05 + rnd() * 0.06;
        ctx.fillStyle = '#3a3833';
        ctx.fillRect(0, rnd() * TILE, TILE, 0.6 + rnd());
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'print-letters': {
      paintBase(ctx, tone);
      const rnd = mulberry32(181);
      ctx.fillStyle = ink;
      for (let row = 0; row < TILE / 9; row++) {
        for (let col = 0; col < TILE / 7; col++) {
          if (rnd() < 0.28) continue;
          ctx.globalAlpha = 0.22 + rnd() * 0.3;
          const w = 2 + rnd() * 4, h = 1 + rnd() * 4;
          ctx.fillRect(col * 7 + rnd() * 2, row * 9 + rnd() * 3, w, h);
        }
      }
      ctx.globalAlpha = 1;
      modulate(ctx, makeField(TILE, 182, 6, 3), 0.12, 'multiply');
      break;
    }
    case 'stamp-ink': {
      paintBase(ctx, '#f1ead8');
      const rnd = mulberry32(191);
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = 0.06 + rnd() * 0.14;
        ctx.fillStyle = ink;
        const r = 6 + rnd() * 40;
        ctx.beginPath();
        ctx.ellipse(rnd() * TILE, rnd() * TILE, r, r * (0.4 + rnd() * 0.8), rnd() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const f = makeField(TILE, 192, 40, 2);
      for (let i = 0; i < f.length; i++) f[i] = f[i] > 0.52 ? 1 : 0;
      modulate(ctx, f, 0.5, 'overlay');
      break;
    }
    default: {
      paintBase(ctx, tone);
      modulate(ctx, makeField(TILE, 201, 8, 3), 0.1, 'overlay');
    }
  }
  // age the edges slightly for every paper-backed tile
  if (def.category === 'paper') {
    ctx.globalAlpha = 0.04;
    ctx.strokeStyle = '#000';
    ctx.strokeRect(0.5, 0.5, TILE - 1, TILE - 1);
    ctx.globalAlpha = 1;
  }
  return c;
}

/* ---------- image overlays (transparent) ---------- */

function imageOverlay(id: string): HTMLCanvasElement {
  const c = mkCanvas();
  const ctx = c.getContext('2d')!;
  switch (id) {
    case 'magazine': {
      halftone(ctx, 301, 5, '#1d1a15', 1.5, 0.33);
      halftone(ctx, 302, 7, '#1d1a15', 1.1, 0.16);
      break;
    }
    case 'newsprint': {
      const f = makeField(TILE, 311, 4, 3);
      modulate(ctx, f, 0.35, 'multiply', '#7a5a33', '#fff6e0');
      fibers(ctx, 312, 800, ['#6b5333', '#fff3d9'], 18, 0.22);
      halftone(ctx, 313, 6, '#3a342a', 1.1, 0.14);
      break;
    }
    case 'photo': {
      const g = ctx.createLinearGradient(0, 0, TILE, TILE);
      g.addColorStop(0, 'rgba(255,255,255,0.22)');
      g.addColorStop(0.35, 'rgba(255,255,255,0.03)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.12)');
      g.addColorStop(1, 'rgba(255,255,255,0.02)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, TILE, TILE);
      const f = makeField(TILE, 321, 20, 2);
      for (let i = 0; i < f.length; i++) f[i] = Math.abs(f[i] - 0.5) * 2;
      modulate(ctx, f, 0.08, 'overlay');
      break;
    }
    case 'recycled': {
      speckle(ctx, 331, 1800, 0.4, 2, ['#6b6557', '#fffdf6', '#a89a80'], 0.3);
      fibers(ctx, 332, 500, ['#6b6557', '#ffffff'], 16, 0.18);
      const f = makeField(TILE, 333, 5, 3);
      modulate(ctx, f, 0.18, 'overlay');
      break;
    }
    case 'xerox': {
      const f = makeField(TILE, 341, 24, 2, 0.6);
      for (let i = 0; i < f.length; i++) f[i] = f[i] > 0.66 ? 1 : 0;
      modulate(ctx, f, 0.5, 'multiply', '#1c1b19', '#ffffff');
      speckle(ctx, 342, 2600, 0.3, 1.3, ['#1c1b19', '#ffffff'], 0.24);
      const rnd = mulberry32(343);
      for (let i = 0; i < 20; i++) {
        ctx.globalAlpha = 0.06 + rnd() * 0.07;
        ctx.fillStyle = '#141312';
        ctx.fillRect(0, rnd() * TILE, TILE, 0.8 + rnd() * 1.6);
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'grain': {
      const f = makeField(TILE, 351, 64, 2, 0.5);
      for (let i = 0; i < f.length; i++) f[i] = Math.pow(f[i], 1.6);
      modulate(ctx, f, 0.6, 'overlay');
      break;
    }
    case 'crumpled': {
      const f = makeField(TILE, 361, 5, 4, 0.6);
      const ridge = new Float32Array(f.length);
      for (let i = 0; i < f.length; i++) ridge[i] = 1 - Math.abs(f[i] * 2 - 1);
      modulate(ctx, ridge, 0.55, 'overlay');
      break;
    }
    case 'halftone': {
      halftone(ctx, 371, 8, '#17140f', 3.2, 0.5);
      break;
    }
    case 'vhs': {
      const rnd = mulberry32(381);
      for (let y = 0; y < TILE; y += 3) {
        ctx.globalAlpha = 0.05 + rnd() * 0.12;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, y, TILE, 1);
      }
      ctx.globalAlpha = 1;
      const f = makeField(TILE, 382, 8, 2);
      modulate(ctx, f, 0.18, 'overlay');
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#ff3b30'; ctx.fillRect(2, 0, TILE, TILE);
      ctx.fillStyle = '#00b3ff'; ctx.fillRect(-2, 0, TILE, TILE);
      ctx.globalAlpha = 1;
      break;
    }
    default:
      break;
  }
  return c;
}

/* ---------- caches ---------- */

const boardCache = new Map<string, HTMLCanvasElement>();
const overlayCache = new Map<string, HTMLCanvasElement>();
const customCache = new Map<string, HTMLCanvasElement>();

export function getTextureTile(id: string): HTMLCanvasElement | null {
  if (!id || id === 'none') return null;
  if (customCache.has(id)) return customCache.get(id)!;
  let tile = boardCache.get(id);
  if (!tile) {
    tile = recipe(id);
    boardCache.set(id, tile);
  }
  return tile;
}

export function getImageOverlay(id: string): HTMLCanvasElement | null {
  if (!id || id === 'none') return null;
  let tile = overlayCache.get(id);
  if (!tile) {
    tile = imageOverlay(id);
    overlayCache.set(id, tile);
  }
  return tile;
}

export function registerCustomTexture(key: string, img: CanvasImageSource): void {
  const c = mkCanvas();
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, TILE, TILE);
  customCache.set(key, c);
}

/** Create a tiling pattern honoring rotation/scale/repeat. */
export function makePattern(
  ctx: CanvasRenderingContext2D,
  tile: HTMLCanvasElement,
  settings: Pick<TextureSettings, 'scale' | 'rotation' | 'repeat'>,
  originX = 0,
  originY = 0,
): CanvasPattern | null {
  const pattern = ctx.createPattern(tile, 'repeat');
  if (!pattern) return null;
  const s = Math.max(0.05, settings.scale * Math.max(1, settings.repeat));
  const rad = (settings.rotation * Math.PI) / 180;
  const m = new DOMMatrix();
  m.translateSelf(originX, originY);
  m.rotateSelf((rad * 180) / Math.PI);
  m.scaleSelf(s, s);
  m.translateSelf(-originX, -originY);
  pattern.setTransform(m);
  return pattern;
}

export function textureLabel(id: string | null): string {
  if (!id) return 'None';
  return TEXTURE_LIBRARY.find((t) => t.id === id)?.name ?? 'Custom';
}

export function textureCategory(id: string | null): TextureConfiguration['category'] {
  return TEXTURE_LIBRARY.find((t) => t.id === id)?.category ?? 'paper';
}

type TextureConfiguration = { category: 'paper' | 'fabric' | 'print' | 'grunge' };

/** Pre-warm the most common tiles without blocking first paint. */
export function warmTextureCache(ids: string[]) {
  if (typeof window === 'undefined') return;
  const run = () => ids.forEach((id) => { try { getTextureTile(id); } catch { /* noop */ } });
  if ('requestIdleCallback' in window) (window as any).requestIdleCallback(run, { timeout: 2500 });
  else setTimeout(run, 400);
}

export function toneColor(id: string | null): string {
  return TEXTURE_LIBRARY.find((t) => t.id === id)?.tone ?? '#ece4d4';
}

export function seedFromString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 100000;
}

export { rand01 };
