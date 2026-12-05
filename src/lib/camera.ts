/* ============================================================
   Cinematic camera engine
   Builds a presentation sequence from connections, then
   interpolates framing + a very subtle handheld rig for any t.
   The same math drives Preview Mode and the MP4 renderer.
   ============================================================ */

import type {
  BoardElement, BoardProject, CameraState, Connection, HandheldSettings, Point,
  PreviewSettings, Rect,
} from '../types';
import { boundsOfElements, cameraFit, clamp, ease, elementCenter, lerp } from './geom';
import { fbm1D } from './rng';

export interface SequenceStep {
  elementId: string;
  start: number;   // seconds (transition begins)
  holdStart: number;
  holdEnd: number;
  end: number;
  index: number;
}

export interface CameraKey {
  cx: number; cy: number; zoom: number; rotation: number;
}

export interface CameraFrame {
  cx: number; cy: number; zoom: number; rotation: number;
  activeId: string | null;
  dimOther: number;
  highlight: number;
  stepIndex: number;
  phase: 'intro' | 'hold' | 'transition' | 'outro' | 'idle';
  t: number;
  duration: number;
}

export interface SequencePlan {
  steps: SequenceStep[];
  duration: number;
  frames: CameraKey[];       // ideal framing per step (normalized to viewport)
  viewport: { width: number; height: number };
  intro: { from: CameraKey; to: CameraKey; start: number; end: number } | null;
  outro: { from: CameraKey; to: CameraKey; start: number; end: number } | null;
}

/* ---------------- ordering ---------------- */

export function buildSequence(project: BoardProject): string[] {
  const { elements, connections, preview } = project;
  const byId = new Map(elements.map((e) => [e.id, e]));
  const valid = connections.filter((c) => byId.has(c.from.elementId) && byId.has(c.to.elementId));

  if (!elements.length) return [];
  if (preview.includeAll || !preview.startElementId) {
    // Fall back to a spatial reading order (rows), which is how people scan a board.
    const sorted = [...elements].filter((e) => !e.hidden).sort((a, b) => {
      const rowA = Math.round(a.y / 320), rowB = Math.round(b.y / 320);
      return rowA === rowB ? a.x - b.x : rowA - rowB;
    });
    return sorted.map((e) => e.id);
  }

  const start = preview.startElementId;
  const adjacency = new Map<string, { to: string; id: string }[]>();
  for (const c of valid) {
    if (!adjacency.has(c.from.elementId)) adjacency.set(c.from.elementId, []);
    adjacency.get(c.from.elementId)!.push({ to: c.to.elementId, id: c.id });
  }
  // Order outgoing connections by creation order (array order) — "respect the order of the connections".
  const ordered: string[] = [];
  const seen = new Set<string>();
  const queue: string[] = [start];
  seen.add(start);
  while (queue.length) {
    const cur = queue.shift()!;
    ordered.push(cur);
    const nexts = adjacency.get(cur) ?? [];
    for (const n of nexts) {
      if (!seen.has(n.to)) {
        seen.add(n.to);
        queue.push(n.to);
      }
    }
  }
  if (preview.includeAll || preview.order === 'connections') {
    // after the chain, sweep anything not connected (keeps a complete film)
    if (preview.order !== 'connections' || preview.includeAll) {
      const rest = elements.filter((e) => !seen.has(e.id) && !e.hidden).sort((a, b) => a.x - b.x);
      for (const e of rest) seen.add(e.id);
      return [...ordered, ...rest.map((e) => e.id)];
    }
  }
  if (preview.order === 'reverse') return ordered.reverse();
  if (preview.order === 'spatial') {
    const seq = new Set(ordered);
    const rest = elements.filter((e) => !seq.has(e.id) && !e.hidden).sort((a, b) => a.y - b.y || a.x - b.x);
    return [...ordered, ...rest.map((e) => e.id)];
  }
  return ordered.filter((id) => {
    const el = byId.get(id);
    return el && !el.hidden;
  });
}

/* ---------------- framing ---------------- */

export function framingRect(el: BoardElement, preview: PreviewSettings): Rect {
  const b = boundsOfElements([el])!;
  const c = elementCenter(el);
  const baseMul = preview.framing === 'close' ? 0.9 : preview.framing === 'wide' ? 1.55 : 1.2;
  const mul = baseMul / clamp(preview.zoom, 0.4, 2.2);
  // Never crop tighter than a comfortable stage around the piece: this keeps
  // neighbouring collage fragments in frame so shots feel composed, not scanned.
  const minW = 780, minH = 470;
  const w = Math.max(minW, b.width * mul);
  const h = Math.max(minH, b.height * mul);
  const aspect = 16 / 9;
  const fw = Math.max(w, h * aspect);
  const fh = fw / aspect;
  return { x: c.x - fw / 2, y: c.y - fh / 2, width: fw, height: fh };
}

/**
 * The film is 16:9 everywhere (every export resolution is), so on a portrait
 * phone the shot must be framed inside a centred 16:9 safe area. Fitting the
 * shot to the full portrait viewport would crop the composition sideways;
 * fitting it to the safe area keeps the shot identical to the exported frame
 * and simply shows extra scene above and below (bleed).
 */
function shotViewport(viewport: { width: number; height: number }): { width: number; height: number } {
  if (viewport.width >= viewport.height) return viewport;
  const w = Math.min(viewport.width, viewport.height * (16 / 9));
  return { width: w, height: w * (9 / 16) };
}

function keyFromRect(rect: Rect, viewport: { width: number; height: number }, rotation = 0): CameraKey {
  // cap at 1.35x so even tiny elements read as part of a composition
  const fit = cameraFit(rect, shotViewport(viewport), 0.08, 1.35);
  const cxWorld = rect.x + rect.width / 2;
  const cyWorld = rect.y + rect.height / 2;
  return { cx: cxWorld, cy: cyWorld, zoom: fit.zoom, rotation };
}

/* ---------------- plan ---------------- */

export function buildPlan(project: BoardProject, viewport: { width: number; height: number }): SequencePlan {
  const ids = buildSequence(project);
  const byId = new Map(project.elements.map((e) => [e.id, e]));
  const els = ids.map((id) => byId.get(id)!).filter(Boolean);
  const preview = project.preview;
  const hold = clamp(preview.hold, 0.4, 12);
  const trans = clamp(preview.transition, 0.2, 6);
  const steps: SequenceStep[] = [];
  let t = 0;
  const introDur = preview.intro && els.length > 1 ? Math.min(3.2, trans + 1.6) : 0;
  t += introDur;
  els.forEach((el, i) => {
    if (i === 0) {
      steps.push({ elementId: el.id, start: t, holdStart: t, holdEnd: t + hold, end: t + hold, index: i });
      t += hold;
    } else {
      steps.push({ elementId: el.id, start: t, holdStart: t + trans, holdEnd: t + trans + hold, end: t + trans + hold, index: i });
      t += trans + hold;
    }
  });
  const outroDur = preview.outro && els.length > 1 ? Math.min(3.6, trans + 1.8) : 0;
  const duration = Math.max(2, t + outroDur);

  const frames = els.map((el) => keyFromRect(framingRect(el, preview), viewport));
  const scene = boundsOfElements(els);
  const sceneKey = scene ? keyFromRect({ x: scene.x - 60, y: scene.y - 60, width: scene.width + 120, height: scene.height + 120 }, viewport) : { cx: 0, cy: 0, zoom: 0.8, rotation: 0 };

  const intro = introDur > 0 && frames.length
    ? { from: { ...sceneKey, zoom: sceneKey.zoom * 1.06 }, to: frames[0], start: 0, end: introDur }
    : null;
  const outro = outroDur > 0 && frames.length
    ? { from: frames[frames.length - 1], to: { ...sceneKey, zoom: sceneKey.zoom * 0.96 }, start: duration - outroDur, end: duration }
    : null;

  return { steps, duration, frames, viewport, intro, outro };
}

/* ---------------- handheld ---------------- */

export function handheldSample(h: HandheldSettings, t: number, seed = 1): { dx: number; dy: number; rot: number; zoom: number } {
  if (!h.enabled || h.intensity <= 0) return { dx: 0, dy: 0, rot: 0, zoom: 1 };
  const speed = clamp(h.speed, 0.05, 3);
  const S = h.intensity;
  const nx = fbm1D(t * speed * 0.55, seed * 13 + 1, 3);
  const ny = fbm1D(t * speed * 0.62, seed * 13 + 2, 3);
  const nr = fbm1D(t * speed * 0.42, seed * 13 + 3, 3);
  const breath = Math.sin(t * 1.05 + seed) * 0.35 + Math.sin(t * 0.47 + seed * 2) * 0.2;
  // Extremely restrained budgets: movement ≤ 0.9% of frame, rotation ≤ 0.22deg.
  const moveX = nx * 0.009 * clamp(h.movement, 0, 1) * S;
  const moveY = ny * 0.007 * clamp(h.movement, 0, 1) * S;
  const rot = (nr * 0.16 + breath * 0.05) * clamp(h.rotation, 0, 1) * S;
  const zoom = 1 + breath * 0.0016 * S;
  return { dx: moveX, dy: moveY, rot, zoom };
}

/* ---------------- sampling ---------------- */

function lerpKey(a: CameraKey, b: CameraKey, t: number, curve: string): CameraKey {
  const e = ease(curve, t);
  // zoom interpolates in log space so pushes feel even
  const za = Math.log(Math.max(0.02, a.zoom)), zb = Math.log(Math.max(0.02, b.zoom));
  return {
    cx: lerp(a.cx, b.cx, e),
    cy: lerp(a.cy, b.cy, e),
    zoom: Math.exp(lerp(za, zb, e)),
    rotation: lerp(a.rotation, b.rotation, e),
  };
}

function withDirection(a: CameraKey, b: CameraKey, t: number, dir: PreviewSettings['direction']): { key: CameraKey; e: number } {
  void dir;
  return { key: lerpKey(a, b, t, 'smooth'), e: t };
}

export function sampleFrame(plan: SequencePlan, project: BoardProject, time: number): CameraFrame {
  const preview = project.preview;
  const { steps, frames, viewport, duration } = plan;
  const t = clamp(time, 0, duration);
  let key: CameraKey = frames[0] ?? { cx: 0, cy: 0, zoom: 0.8, rotation: 0 };
  let activeId: string | null = steps[0]?.elementId ?? null;
  let phase: CameraFrame['phase'] = 'idle';
  let stepIndex = 0;
  let holdLocal = 0;

  if (plan.intro && t < plan.intro.end) {
    phase = 'intro';
    const k = (t - plan.intro.start) / (plan.intro.end - plan.intro.start);
    key = lerpKey(plan.intro.from, plan.intro.to, k, 'smooth');
    activeId = null;
  } else if (plan.outro && t >= plan.outro.start) {
    phase = 'outro';
    const k = (t - plan.outro.start) / (plan.outro.end - plan.outro.start);
    key = lerpKey(plan.outro.from, plan.outro.to, k, 'smooth');
    activeId = steps[steps.length - 1]?.elementId ?? null;
    stepIndex = steps.length - 1;
  } else if (steps.length) {
    // find the active step
    let i = steps.findIndex((s) => t >= s.start && t < s.end);
    if (i === -1) i = steps.length - 1;
    stepIndex = i;
    const step = steps[i];
    activeId = step.elementId;
    if (t < step.holdStart) {
      phase = 'transition';
      const prev = frames[i - 1] ?? frames[i];
      const k = (t - step.start) / Math.max(0.001, step.holdStart - step.start);
      const directed = applyDirection(prev, frames[i], k, preview.direction, t - step.start);
      key = directed.key;
    } else {
      phase = 'hold';
      key = frames[i];
      holdLocal = t - step.holdStart;
    }
  }

  // gentle drift inside a hold so the frame is never frozen
  if (phase === 'hold') {
    const drift = 0.012 * Math.min(1, holdLocal / 3);
    key = {
      ...key,
      cx: key.cx + Math.sin(holdLocal * 0.35 + stepIndex) * 6 * drift,
      cy: key.cy + Math.cos(holdLocal * 0.28 + stepIndex * 1.7) * 5 * drift,
      zoom: key.zoom * (1 + Math.sin(holdLocal * 0.22 + stepIndex) * 0.006 * Math.min(1, holdLocal / 2)),
    };
  }

  const hh = handheldSample(preview.handheld, t, 3);
  const frameWorldW = viewport.width / Math.max(0.02, key.zoom);
  const frameWorldH = viewport.height / Math.max(0.02, key.zoom);

  const dim = preview.dim * (phase === 'hold' ? 1 : phase === 'transition' ? 0.7 : 0.9);
  const highlight = phase === 'hold' ? 1 : phase === 'transition' ? 0.35 : 0;

  return {
    cx: key.cx + hh.dx * frameWorldW,
    cy: key.cy + hh.dy * frameWorldH,
    zoom: key.zoom * hh.zoom,
    rotation: key.rotation + hh.rot,
    activeId,
    dimOther: dim,
    highlight,
    stepIndex,
    phase,
    t,
    duration,
  };
}

function applyDirection(a: CameraKey, b: CameraKey, t: number, dir: PreviewSettings['direction'], localT: number): { key: CameraKey; e: number } {
  const base = lerpKey(a, b, t, 'smooth');
  const angle = Math.atan2(b.cy - a.cy, b.cx - a.cx);
  const dist = Math.hypot(b.cx - a.cx, b.cy - a.cy);
  const arcAmount = Math.min(dist * 0.35, 480);
  const bulge = Math.sin(Math.PI * clamp(t, 0, 1));
  let px = 0, py = 0;
  switch (dir) {
    case 'arcLeft': px = Math.cos(angle - Math.PI / 2) * arcAmount * bulge; py = Math.sin(angle - Math.PI / 2) * arcAmount * bulge; break;
    case 'arcRight': px = Math.cos(angle + Math.PI / 2) * arcAmount * bulge; py = Math.sin(angle + Math.PI / 2) * arcAmount * bulge; break;
    case 'dollyOut': {
      const dip = 0.86 + 0.2 * Math.sin(Math.PI * clamp(t, 0, 1));
      return { key: { cx: base.cx + px, cy: base.cy + py, zoom: base.zoom * dip, rotation: base.rotation }, e: t };
    }
    case 'linear':
    case 'auto':
    default:
      break;
  }
  void localT;
  return { key: { cx: base.cx + px, cy: base.cy + py, zoom: base.zoom, rotation: base.rotation }, e: t };
}

/** Camera transform for the board: world → screen. */
export function cameraMatrix(frame: CameraFrame, viewport: { width: number; height: number }) {
  const { cx, cy, zoom, rotation } = frame;
  return {
    a: zoom * Math.cos((rotation * Math.PI) / 180),
    b: zoom * Math.sin((rotation * Math.PI) / 180),
    c: -zoom * Math.sin((rotation * Math.PI) / 180),
    d: zoom * Math.cos((rotation * Math.PI) / 180),
    e: viewport.width / 2 - cx * zoom,
    f: viewport.height / 2 - cy * zoom,
  };
}

export function cameraFromProject(cam: CameraState): CameraState {
  return { ...cam };
}

export function sequenceLabel(project: BoardProject): Point[] {
  void project;
  return [];
}

export function connectionArrowPath(a: Point, b: Point) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const len = 10;
  return {
    x1: b.x - Math.cos(ang - 0.45) * len, y1: b.y - Math.sin(ang - 0.45) * len,
    x2: b.x - Math.cos(ang + 0.45) * len, y2: b.y - Math.sin(ang + 0.45) * len,
  };
}

export function connectionMidpoint(c: { from: BoardElement; to: BoardElement }): Point {
  const a = elementCenter(c.from), b = elementCenter(c.to);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export type { CameraState, Connection };
