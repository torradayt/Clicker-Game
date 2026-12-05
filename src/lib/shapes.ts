/* ============================================================
   Shape path generator — shared by SVG board rendering and
   canvas export so what you design is what you render.
   ============================================================ */

import type { ShapeKind, ShapeSettings } from '../types';
import { mulberry32, rand01 } from './rng';

export interface ShapePath { d: string; fillRule?: CanvasFillRule; isLine?: boolean }

function wobblePts(points: [number, number][], w: number, h: number, wob: number, seed: number, closed: boolean, smooth: boolean): string {
  if (wob <= 0.001) {
    return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ') + (closed ? ' Z' : '');
  }
  const rnd = mulberry32(seed);
  const amt = wob * Math.min(w, h) * 0.035;
  const jittered = points.map(([x, y], i) => {
    const edge = i === 0 || i === points.length - 1;
    const k = edge && !closed ? 0 : 1;
    return [x + (rnd() - 0.5) * amt * 2 * k, y + (rnd() - 0.5) * amt * 2 * k] as [number, number];
  });
  if (!smooth) {
    return jittered.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ') + (closed ? ' Z' : '');
  }
  let d = '';
  const n = jittered.length;
  if (closed) {
    const first = jittered[0], last = jittered[n - 1];
    d = `M${((last[0] + first[0]) / 2).toFixed(2)},${((last[1] + first[1]) / 2).toFixed(2)}`;
    for (let i = 0; i < n; i++) {
      const cur = jittered[i], next = jittered[(i + 1) % n];
      d += ` Q${cur[0].toFixed(2)},${cur[1].toFixed(2)} ${((cur[0] + next[0]) / 2).toFixed(2)},${((cur[1] + next[1]) / 2).toFixed(2)}`;
    }
    return d + ' Z';
  }
  d = `M${jittered[0][0].toFixed(2)},${jittered[0][1].toFixed(2)}`;
  for (let i = 1; i < n; i++) d += ` L${jittered[i][0].toFixed(2)},${jittered[i][1].toFixed(2)}`;
  return d;
}

export function shapePath(kind: ShapeKind, w: number, h: number, s: Pick<ShapeSettings, 'wobble'>, seed = 7): ShapePath {
  const wob = s.wobble;
  const pad = Math.max(2, wob * Math.min(w, h) * 0.04);
  const X = pad, Y = pad, W = Math.max(1, w - pad * 2), H = Math.max(1, h - pad * 2);
  switch (kind) {
    case 'rect': {
      const x = X + (wob ? rand01(seed, 1) * wob * 6 : 0);
      return { d: `M${x},${Y} H${W + X} V${H + Y} H${X} Z` };
    }
    case 'round': {
      const r = Math.min(W, H) * 0.22;
      return { d: `M${X + r},${Y} H${W + X - r} Q${W + X},${Y} ${W + X},${Y + r} V${H + Y - r} Q${W + X},${H + Y} ${W + X - r},${H + Y} H${X + r} Q${X},${H + Y} ${X},${H + Y - r} V${Y + r} Q${X},${Y} ${X + r},${Y} Z` };
    }
    case 'ellipse': {
      const cx = w / 2, cy = h / 2, rx = W / 2, ry = H / 2;
      const pts: [number, number][] = [];
      const steps = 18;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
      }
      return { d: wobblePts(pts, w, h, wob, seed, true, true) };
    }
    case 'arch': {
      const r = W / 2;
      return { d: `M${X},${H + Y} V${Y + r} Q${X},${Y} ${X + r},${Y} Q${W + X},${Y} ${W + X},${Y + r} V${H + Y} Z` };
    }
    case 'triangle':
      return { d: wobblePts([[w / 2, Y], [W + X, H + Y], [X, H + Y]], w, h, wob, seed, true, false) };
    case 'hexagon': {
      const pts: [number, number][] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        pts.push([w / 2 + Math.cos(a) * (W / 2), h / 2 + Math.sin(a) * (H / 2)]);
      }
      return { d: wobblePts(pts, w, h, wob, seed, true, false) };
    }
    case 'star': {
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 === 0 ? 1 : 0.56;
        pts.push([w / 2 + Math.cos(a) * (W / 2) * rr, h / 2 + Math.sin(a) * (H / 2) * rr]);
      }
      return { d: wobblePts(pts, w, h, wob, seed, true, false) };
    }
    case 'blob': {
      const pts: [number, number][] = [];
      const rnd = mulberry32(seed);
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const rr = 0.78 + rnd() * 0.22 + wob * (rnd() - 0.5) * 0.3;
        pts.push([w / 2 + Math.cos(a) * (W / 2) * rr, h / 2 + Math.sin(a) * (H / 2) * rr]);
      }
      return { d: wobblePts(pts, w, h, 0, seed, true, true) };
    }
    case 'burst': {
      const pts: [number, number][] = [];
      const spikes = 16;
      const rnd = mulberry32(seed);
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const rr = i % 2 === 0 ? 1 : 0.74 + rnd() * 0.08;
        pts.push([w / 2 + Math.cos(a) * (W / 2) * rr, h / 2 + Math.sin(a) * (H / 2) * rr]);
      }
      return { d: wobblePts(pts, w, h, wob * 0.4, seed, true, false) };
    }
    case 'arrow': {
      const tail = H * 0.34;
      const cy = h / 2;
      const tip = W + X;
      const headStart = W * 0.62 + X;
      return {
        d: `M${X},${cy - tail / 2} H${headStart} V${Y} L${tip},${cy} L${headStart},${H + Y} V${cy + tail / 2} H${X} Z`,
      };
    }
    case 'line': {
      const y = h / 2;
      return { d: wobblePts([[X, y], [X + W / 3, y + (wob ? (rand01(seed, 2) - 0.5) * wob * 10 : 0)], [X + (W * 2) / 3, y + (wob ? (rand01(seed, 3) - 0.5) * wob * 10 : 0)], [X + W, y]], w, h, wob, seed, false, true), isLine: true };
    }
    case 'frame': {
      const t = Math.min(W, H) * 0.09;
      return {
        d: `M${X},${Y} H${W + X} V${H + Y} H${X} Z M${X + t},${Y + t} H${X + t} V${H + Y - t} H${W + X - t} V${Y + t} Z`,
        fillRule: 'evenodd',
      };
    }
    case 'underline': {
      const y = h * 0.55;
      return { d: `M${X},${y} Q${w / 2},${y - H * 0.55} ${X + W},${y - H * 0.1}`, isLine: true };
    }
    case 'heart': {
      const pts: [number, number][] = [];
      const steps = 28;
      for (let i = 0; i < steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        pts.push([w / 2 + (x / 17) * (W / 2), h / 2 - (y / 17) * (H / 2)]);
      }
      return { d: wobblePts(pts, w, h, 0, seed, true, true) };
    }
    default:
      return { d: `M${X},${Y} H${W + X} V${H + Y} H${X} Z` };
  }
}

export const SHAPE_LIBRARY: { kind: ShapeKind; name: string }[] = [
  { kind: 'round', name: 'Rounded' },
  { kind: 'rect', name: 'Rectangle' },
  { kind: 'ellipse', name: 'Ellipse' },
  { kind: 'arch', name: 'Arch' },
  { kind: 'blob', name: 'Blob' },
  { kind: 'triangle', name: 'Triangle' },
  { kind: 'hexagon', name: 'Hexagon' },
  { kind: 'star', name: 'Star' },
  { kind: 'burst', name: 'Burst' },
  { kind: 'heart', name: 'Heart' },
  { kind: 'arrow', name: 'Arrow' },
  { kind: 'line', name: 'Line' },
  { kind: 'underline', name: 'Swoosh' },
  { kind: 'frame', name: 'Frame' },
];
