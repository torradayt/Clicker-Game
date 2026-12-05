import type { BoardElement, Point, PortId, Rect } from '../types';

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const deg = (d: number) => (d * Math.PI) / 180;

export function rotatePoint(p: Point, cx: number, cy: number, angleDeg: number): Point {
  const a = deg(angleDeg);
  const cos = Math.cos(a), sin = Math.sin(a);
  const dx = p.x - cx, dy = p.y - cy;
  return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
}

export function elementCenter(el: BoardElement): Point {
  return { x: el.x + el.width / 2, y: el.y + el.height / 2 };
}

export function elementCorners(el: BoardElement): Point[] {
  const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
  const pts = [
    { x: el.x, y: el.y },
    { x: el.x + el.width, y: el.y },
    { x: el.x + el.width, y: el.y + el.height },
    { x: el.x, y: el.y + el.height },
  ];
  return pts.map((p) => rotatePoint(p, cx, cy, el.rotation));
}

export function boundsOfElements(els: BoardElement[]): Rect | null {
  if (!els.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const el of els) {
    for (const c of elementCorners(el)) {
      minX = Math.min(minX, c.x); minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x); maxY = Math.max(maxY, c.y);
    }
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** Port position in world space for a port id. */
export function portPoint(el: BoardElement, port: PortId): Point {
  const cx = el.x + el.width / 2, cy = el.y + el.height / 2;
  let p: Point;
  switch (port) {
    case 'top': p = { x: cx, y: el.y }; break;
    case 'bottom': p = { x: cx, y: el.y + el.height }; break;
    case 'left': p = { x: el.x, y: cy }; break;
    default: p = { x: el.x + el.width, y: cy }; break;
  }
  return rotatePoint(p, cx, cy, el.rotation);
}

export function portsOf(el: BoardElement): Record<PortId, Point> {
  return {
    top: portPoint(el, 'top'), right: portPoint(el, 'right'),
    bottom: portPoint(el, 'bottom'), left: portPoint(el, 'left'),
  };
}

export function nearestPort(el: BoardElement, world: Point): PortId {
  const ports = portsOf(el);
  let best: PortId = 'top', bestDist = Infinity;
  (Object.keys(ports) as PortId[]).forEach((k) => {
    const d = (ports[k].x - world.x) ** 2 + (ports[k].y - world.y) ** 2;
    if (d < bestDist) { bestDist = d; best = k; }
  });
  return best;
}

export function autoPorts(a: BoardElement, b: BoardElement): [PortId, PortId] {
  const ca = elementCenter(a), cb = elementCenter(b);
  const dx = cb.x - ca.x, dy = cb.y - ca.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? ['right', 'left'] : ['left', 'right'];
  }
  return dy > 0 ? ['bottom', 'top'] : ['top', 'bottom'];
}

/** Cubic bezier control points for a connection, in world space. */
export function connectionCurve(
  p1: Point, port1: PortId, p2: Point, port2: PortId,
  line: 'straight' | 'curve' | 'elbow' | 'loop', bow = 0,
): { c1: Point; c2: Point } {
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const strength = clamp(dist * 0.4, 30, 260) * (1 + bow);
  const dir = (p: PortId): Point => p === 'left' ? { x: -1, y: 0 } : p === 'right' ? { x: 1, y: 0 } : p === 'top' ? { x: 0, y: -1 } : { x: 0, y: 1 };
  const d1 = dir(port1), d2 = dir(port2);
  if (line === 'straight') {
    return { c1: { x: p1.x + (p2.x - p1.x) / 3, y: p1.y + (p2.y - p1.y) / 3 }, c2: { x: p1.x + ((p2.x - p1.x) * 2) / 3, y: p1.y + ((p2.y - p1.y) * 2) / 3 } };
  }
  if (line === 'elbow') {
    const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    return { c1: { x: mid.x, y: p1.y + d1.y * dist * 0.15 }, c2: { x: mid.x, y: p2.y + d2.y * dist * 0.15 } };
  }
  if (line === 'loop') {
    const k = clamp(dist * 0.55, 80, 320);
    return {
      c1: { x: p1.x + d1.x * k + (p2.x - p1.x) * 0.05, y: p1.y + d1.y * k - k * 0.4 },
      c2: { x: p2.x + d2.x * k - k * 0.4, y: p2.y + d2.y * k },
    };
  }
  return { c1: { x: p1.x + d1.x * strength, y: p1.y + d1.y * strength }, c2: { x: p2.x + d2.x * strength, y: p2.y + d2.y * strength } };
}

export function bezierPoint(t: number, p0: Point, p1: Point, p2: Point, p3: Point): Point {
  const mt = 1 - t;
  const a = mt * mt * mt, b = 3 * mt * mt * t, c = 3 * mt * t * t, d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

export function bezierTangent(t: number, p0: Point, p1: Point, p2: Point, p3: Point): Point {
  const mt = 1 - t;
  const x = 3 * mt * mt * (p1.x - p0.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const y = 3 * mt * mt * (p1.y - p0.y) + 6 * mt * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

/** Fit a world rect into a viewport with padding; returns camera {x,y,zoom} where x,y is the screen point of world origin. */
export function cameraFit(rect: Rect, viewport: { width: number; height: number }, pad = 0.14, maxZoom = 3.2) {
  const padPx = Math.min(viewport.width, viewport.height) * pad;
  const availW = Math.max(80, viewport.width - padPx * 2);
  const availH = Math.max(80, viewport.height - padPx * 2);
  const zoom = Math.min(availW / Math.max(rect.width, 1), availH / Math.max(rect.height, 1), maxZoom);
  const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
  return { x: viewport.width / 2 - cx * zoom, y: viewport.height / 2 - cy * zoom, zoom };
}

export function screenToWorld(p: Point, view: { x: number; y: number; zoom: number; rotation?: number }): Point {
  const rot = deg(-(view.rotation ?? 0));
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const dx = p.x - view.x, dy = p.y - view.y;
  const rx = dx * cos - dy * sin, ry = dx * sin + dy * cos;
  return { x: rx / view.zoom, y: ry / view.zoom };
}

export function worldToScreen(p: Point, view: { x: number; y: number; zoom: number; rotation?: number }): Point {
  const rot = deg(view.rotation ?? 0);
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const sx = p.x * view.zoom, sy = p.y * view.zoom;
  return { x: sx * cos - sy * sin + view.x, y: sx * sin + sy * cos + view.y };
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function pointInElement(el: BoardElement, p: Point): boolean {
  const c = elementCenter(el);
  const local = rotatePoint(p, c.x, c.y, -el.rotation);
  return local.x >= el.x && local.x <= el.x + el.width && local.y >= el.y && local.y <= el.y + el.height;
}

/* ---------- easings ---------- */

export function ease(name: string, t: number): number {
  const x = clamp(t, 0, 1);
  switch (name) {
    case 'linear': return x;
    case 'easeIn': return x * x * x;
    case 'easeOut': return 1 - Math.pow(1 - x, 3);
    case 'smooth': return x * x * x * (x * (x * 6 - 15) + 10);
    case 'gentle': return x * x * (3 - 2 * x);
    case 'easeInOut':
    default: return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
}

export function formatNumber(n: number): string {
  if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(Math.round(n));
}
