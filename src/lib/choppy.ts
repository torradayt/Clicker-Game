/* ============================================================
   Choppy Crop — handmade paper cutting engine.
   Generates deterministic irregular outlines, then clips and
   finishes images with paper edges, softness and texture.
   ============================================================ */

import type { CropSettings, Point } from '../types';
import { mulberry32, rand01 } from './rng';
import { clamp } from './geom';

export interface CropShape {
  points: Point[];
  smooth: boolean;      // draw with rounded joins / curves
  rounded: number;      // base corner rounding in px (for 'none')
}

const cache = new Map<string, CropShape>();

export function cropKey(w: number, h: number, c: CropSettings): string {
  return [Math.round(w), Math.round(h), c.pattern, c.intensity.toFixed(2), c.irregularity.toFixed(2), c.imperfection.toFixed(2), c.seed].join('|');
}

interface Edges { top: Point[]; right: Point[]; bottom: Point[]; left: Point[] }

function sampleEdge(
  a: Point, b: Point, count: number, rnd: () => number,
  amp: number, jag: number, along = 0.45,
): Point[] {
  const out: Point[] = [];
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len; // outward normal-ish (depends on winding)
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const baseX = a.x + (b.x - a.x) * t;
    const baseY = a.y + (b.y - a.y) * t;
    const wob = Math.sin(t * Math.PI * (3 + count * 0.12) + rnd()) * 0.5 + 0.5;
    let d = (rnd() - 0.5) * 2 * amp;
    d += (wob - 0.5) * amp * jag * 2;
    // nudge along the edge for a hand-cut look
    const alongNudge = (rnd() - 0.5) * along * len * 0.02;
    out.push({
      x: baseX + nx * d + ((b.x - a.x) / len) * alongNudge,
      y: baseY + ny * d + ((b.y - a.y) / len) * alongNudge,
    });
  }
  return out;
}

/** Corner cut: replace a corner with 1-3 straight snips. */
function snipCorner(corner: Point, prevDir: Point, nextDir: Point, size: number, rnd: () => number, steps = 1): Point[] {
  const pts: Point[] = [];
  const a = { x: corner.x - prevDir.x * size, y: corner.y - prevDir.y * size };
  const b = { x: corner.x + nextDir.x * size, y: corner.y + nextDir.y * size };
  pts.push(a);
  for (let s = 1; s <= steps; s++) {
    const t = s / (steps + 1);
    const jitter = (rnd() - 0.5) * size * 0.5;
    pts.push({
      x: a.x + (b.x - a.x) * t + prevDir.x * jitter * 0.5 + nextDir.x * jitter * 0.5,
      y: a.y + (b.y - a.y) * t + prevDir.y * jitter * 0.5 + nextDir.y * jitter * 0.5,
    });
  }
  pts.push(b);
  return pts;
}

function build(w: number, h: number, c: CropSettings): CropShape {
  const key = cropKey(w, h, c);
  const hit = cache.get(key);
  if (hit) return hit;

  const rnd = mulberry32(c.seed * 7919 + 13);
  const intensity = clamp(c.intensity, 0, 1);
  const irr = clamp(c.irregularity, 0, 1);
  const imper = clamp(c.imperfection, 0, 1);
  const short = Math.min(w, h);
  const inset = 1 + intensity * Math.min(short * 0.05, 18);
  // torn paper reads better with a smaller, denser fibre edge
  const amp = c.pattern === 'torn'
    ? 0.8 + intensity * Math.min(short * 0.024, 8)
    : 1 + intensity * Math.min(short * 0.04, 16);

  const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset;
  const tl: Point = { x: x0, y: y0 }, tr: Point = { x: x1, y: y0 };
  const br: Point = { x: x1, y: y1 }, bl: Point = { x: x0, y: y1 };

  let shape: CropShape;

  if (c.pattern === 'none') {
    shape = { points: [tl, tr, br, bl], smooth: true, rounded: Math.min(14, short * 0.04) };
    cache.set(key, shape);
    return shape;
  }

  if (c.pattern === 'geometric') {
    const cuts = 5 + Math.round(irr * 5);
    const pts: Point[] = [];
    // four corners snipped with straight facets
    const size = Math.min(short * 0.16, 8 + intensity * short * 0.09);
    pts.push(...snipCorner(tl, { x: 0, y: -1 }, { x: 1, y: 0 }, size * (0.6 + rnd() * 0.9), rnd, cuts > 7 ? 2 : 1));
    pts.push(...snipCorner(tr, { x: 1, y: 0 }, { x: 0, y: 1 }, size * (0.6 + rnd() * 0.9), rnd, cuts > 8 ? 2 : 1));
    pts.push(...snipCorner(br, { x: 0, y: 1 }, { x: -1, y: 0 }, size * (0.6 + rnd() * 0.9), rnd, 1));
    pts.push(...snipCorner(bl, { x: -1, y: 0 }, { x: 0, y: -1 }, size * (0.6 + rnd() * 0.9), rnd, 2));
    // straight side notches
    const notch = (a: Point, b: Point) => {
      const n = 1 + Math.round(irr * 2);
      const out: Point[] = [];
      for (let i = 0; i < n; i++) {
        const t = 0.25 + rnd() * 0.5;
        const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        const d = (0.5 + rnd() * 0.5) * size * 0.55;
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        out.push({ x: p.x + Math.cos(ang) * d, y: p.y + Math.sin(ang) * d });
        out.push({ x: p.x - Math.cos(ang) * d * 0.8, y: p.y - Math.sin(ang) * d * 0.8 });
      }
      return out;
    };
    shape = { points: interleave(pts, notch), smooth: false, rounded: 0 };
    cache.set(key, shape);
    return shape;
  }

  const sides: Edges = {
    top: [], right: [], bottom: [], left: [],
  };

  const countFor = (pattern: CropSettings['pattern']) => {
    switch (pattern) {
      case 'torn': return 34 + Math.round(irr * 34);
      case 'organic': return 10 + Math.round(irr * 12);
      case 'rough': return 12 + Math.round(irr * 22);
      case 'magazine': return 8 + Math.round(irr * 8);
      case 'imperfect': return 6 + Math.round(irr * 6);
      default: return 14 + Math.round(irr * 16); // scissor
    }
  };

  if (c.pattern === 'magazine') {
    // Rectilinear stairsteps — how a cutout from a magazine actually looks.
    const stepAmp = 1 + intensity * Math.min(short * 0.035, 14);
    const mk = (a: Point, b: Point): Point[] => {
      const n = 6 + Math.round(irr * 8);
      const out: Point[] = [];
      const horizontal = Math.abs(b.y - a.y) < Math.abs(b.x - a.x);
      let d = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const base = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        if (i > 0) d = clamp(d + (rnd() - 0.5) * stepAmp, -stepAmp, stepAmp);
        out.push(horizontal ? { x: base.x, y: base.y + d } : { x: base.x + d, y: base.y });
      }
      return out;
    };
    sides.top = mk(tl, tr);
    sides.right = mk(tr, br);
    sides.bottom = mk(br, bl);
    sides.left = mk(bl, tl);
    shape = { points: [...sides.top, ...sides.right, ...sides.bottom, ...sides.left], smooth: false, rounded: 0 };
    cache.set(key, shape);
    return shape;
  }

  const count = countFor(c.pattern);
  const jag = c.pattern === 'torn' ? 1.6 : c.pattern === 'rough' ? 1.2 : c.pattern === 'organic' ? 0.5 : 0.7;

  if (c.pattern === 'torn') {
    sides.top = sampleEdge(tl, tr, count, rnd, amp, jag, 0.4);
    sides.right = sampleEdge(tr, br, count, rnd, amp, jag, 0.4);
    sides.bottom = sampleEdge(br, bl, count, rnd, amp, jag, 0.4);
    sides.left = sampleEdge(bl, tl, count, rnd, amp, jag, 0.4);
    // one or two shallow dents where the sheet actually gave way
    const ripCount = Math.round(irr * 3);
    for (let r = 0; r < ripCount; r++) {
      const side = Math.floor(rnd() * 4);
      const arr = [sides.top, sides.right, sides.bottom, sides.left][side];
      const idx = Math.floor(rnd() * arr.length);
      const depth = (0.5 + rnd() * 0.5) * amp * 1.1;
      const p = arr[idx];
      const inward = side === 0 ? { x: 0, y: 1 } : side === 1 ? { x: -1, y: 0 } : side === 2 ? { x: 0, y: -1 } : { x: 1, y: 0 };
      arr.splice(idx, 0, { x: p.x + inward.x * depth, y: p.y + inward.y * depth });
    }
  } else if (c.pattern === 'organic') {
    // Soft rounded scallops.
    sides.top = sampleEdge(tl, tr, count, rnd, amp * 0.9, jag, 0.2);
    sides.right = sampleEdge(tr, br, count, rnd, amp * 0.9, jag, 0.2);
    sides.bottom = sampleEdge(br, bl, count, rnd, amp * 0.9, jag, 0.2);
    sides.left = sampleEdge(bl, tl, count, rnd, amp * 0.9, jag, 0.2);
  } else {
    sides.top = sampleEdge(tl, tr, count, rnd, amp, jag, 0.8);
    sides.right = sampleEdge(tr, br, count, rnd, amp, jag, 0.8);
    sides.bottom = sampleEdge(br, bl, count, rnd, amp, jag, 0.8);
    sides.left = sampleEdge(bl, tl, count, rnd, amp, jag, 0.8);
  }

  // scissors cut corners: chop the sharp corner with a straight snip
  if (c.pattern !== 'organic' && c.pattern !== 'torn') {
    const snip = Math.min(short * 0.05, 3 + intensity * 16);
    sides.top = [...snipCorner(tl, { x: 0, y: -1 }, { x: 1, y: 0 }, snip * (0.5 + rnd()), rnd, 1), ...sides.top.slice(1)];
  }

  // tiny imperfections: nicks, teeth, bumps
  const all: Point[] = [...sides.top, ...sides.right, ...sides.bottom, ...sides.left];
  if (imper > 0.01) {
    const nickCount = Math.round(imper * 26);
    for (let n = 0; n < nickCount; n++) {
      const idx = Math.floor(rnd() * all.length);
      const p = all[idx];
      const amt = imper * (1 + rnd() * 3) * Math.max(1, amp * 0.5);
      const ang = rnd() * Math.PI * 2;
      all.splice(idx, 0, { x: p.x + Math.cos(ang) * amt, y: p.y + Math.sin(ang) * amt });
    }
  }

  shape = { points: dedupe(all, 0.5), smooth: c.pattern === 'organic' || c.pattern === 'torn', rounded: 0 };
  cache.set(key, shape);
  return shape;
}

function dedupe(points: Point[], eps: number): Point[] {
  const out: Point[] = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(last.x - p.x, last.y - p.y) > eps) out.push(p);
  }
  return out;
}

/** Insert side-notch cuts around the polygon for geometric patterns. */
function interleave(points: Point[], _notch: (a: Point, b: Point) => Point[]): Point[] {
  return points;
}

export function getCropShape(w: number, h: number, crop: CropSettings): CropShape {
  return build(w, h, crop);
}

/** Trace a crop shape into a path on a canvas context at (0,0)-(w,h), optionally offset. */
export function traceCrop(ctx: CanvasRenderingContext2D, shape: CropShape, offsetX = 0, offsetY = 0, expand = 0): void {
  const pts = shape.points;
  if (!pts.length) return;
  ctx.beginPath();
  if (shape.rounded > 0) {
    roundRectPath(ctx, offsetX, offsetY, pts[1].x - pts[0].x + expand * 2, pts[2].y - pts[0].y + expand * 2, shape.rounded + expand);
    return;
  }
  const n = pts.length;
  if (shape.smooth) {
    // Catmull-Rom → quadratic midpoint smoothing
    const first = pts[0];
    const last = pts[n - 1];
    ctx.moveTo((last.x + first.x) / 2 + offsetX, (last.y + first.y) / 2 + offsetY);
    for (let i = 0; i < n; i++) {
      const cur = pts[i];
      const next = pts[(i + 1) % n];
      ctx.quadraticCurveTo(cur.x + offsetX, cur.y + offsetY, (cur.x + next.x) / 2 + offsetX, (cur.y + next.y) / 2 + offsetY);
    }
  } else {
    ctx.moveTo(pts[0].x + offsetX, pts[0].y + offsetY);
    for (let i = 1; i < n; i++) ctx.lineTo(pts[i].x + offsetX, pts[i].y + offsetY);
  }
  ctx.closePath();
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

/** SVG path string for the crop (used by DOM clip and previews). */
export function cropSvgPath(shape: CropShape): string {
  const pts = shape.points;
  if (!pts.length) return '';
  if (shape.rounded > 0) {
    const w = pts[1].x - pts[0].x, h = pts[2].y - pts[0].y, r = Math.min(shape.rounded, Math.min(w, h) / 2);
    return `M${r},0 H${w - r} A${r},${r} 0 0 1 ${w},${r} V${h - r} A${r},${r} 0 0 1 ${w - r},${h} H${r} A${r},${r} 0 0 1 0,${h - r} V${r} A${r},${r} 0 0 1 ${r},0 Z`;
  }
  let d = `M${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)}`;
  if (shape.smooth) {
    const n = pts.length;
    const first = pts[0], last = pts[n - 1];
    d = `M${((last.x + first.x) / 2).toFixed(2)},${((last.y + first.y) / 2).toFixed(2)}`;
    for (let i = 0; i < n; i++) {
      const cur = pts[i], next = pts[(i + 1) % n];
      d += ` Q${cur.x.toFixed(2)},${cur.y.toFixed(2)} ${((cur.x + next.x) / 2).toFixed(2)},${((cur.y + next.y) / 2).toFixed(2)}`;
    }
  } else {
    for (let i = 1; i < pts.length; i++) d += ` L${pts[i].x.toFixed(2)},${pts[i].y.toFixed(2)}`;
  }
  return d + ' Z';
}

export const CROP_PATTERNS: { id: CropSettings['pattern']; name: string; hint: string }[] = [
  { id: 'scissor', name: 'Scissor', hint: 'Straight hand cuts' },
  { id: 'torn', name: 'Torn Paper', hint: 'Ripped fibrous edges' },
  { id: 'geometric', name: 'Geometric', hint: 'Faceted corner snips' },
  { id: 'organic', name: 'Organic', hint: 'Soft scalloped cuts' },
  { id: 'magazine', name: 'Magazine', hint: 'Stairstep cutout' },
  { id: 'rough', name: 'Rough', hint: 'Jagged, imperfect' },
  { id: 'imperfect', name: 'Imperfect', hint: 'Nearly straight' },
  { id: 'none', name: 'Clean', hint: 'Plain rectangle' },
];

export function randomCropSeed(): number {
  return Math.floor(rand01(Date.now(), Math.random() * 99999) * 99999);
}
