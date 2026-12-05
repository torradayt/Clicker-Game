/* ============================================================
   Touch gestures for the board stage.

   Two fingers pinch to zoom and pan at the same time. One-finger
   panning is handled by the regular pointer pipeline (so the active
   tool can opt in or out); this module only takes over at 2 fingers
   and cancels whatever the first finger had started.
   ============================================================ */

export interface TouchGestureOptions {
  stage: HTMLElement;
  /** pan by a screen-space delta (px) */
  onPan: (dx: number, dy: number) => void;
  /** multiply zoom by `scale` around a screen point relative to the stage */
  onPinch?: (scale: number, centerX: number, centerY: number) => void;
  /**
   * Single callback form: apply zoom and translate in ONE state write,
   * otherwise the anchor point drifts and the board slides away.
   */
  onPinchPan?: (scale: number, dx: number, dy: number, centerX: number, centerY: number) => void;
  /** called once a gesture begins, so UI (inspector sheet) can get out of the way */
  onGestureStart?: () => void;
  /** elements opt out of canvas panning so element drags stay native */
  ignoreSelector?: string;
}

interface Pt { x: number; y: number }

export function attachTouchGestures(opts: TouchGestureOptions): () => void {
  const { stage, onPan, onPinch, onPinchPan, onGestureStart, ignoreSelector = '.el, .port, .sel-handle, .conn-hit' } = opts;
  const active = new Map<number, Pt>();
  let startDist = 0;
  let lastCenter: Pt | null = null;
  let mode: 'none' | 'pinch' = 'none';

  const local = (clientX: number, clientY: number): Pt => {
    const r = stage.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };

  const centerOf = (): Pt | null => {
    if (active.size === 0) return null;
    let x = 0, y = 0;
    for (const p of active.values()) { x += p.x; y += p.y; }
    return { x: x / active.size, y: y / active.size };
  };

  const distOf = (): number => {
    const pts = [...active.values()];
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  };

  const onStart = (e: TouchEvent) => {
    if (e.touches.length === 0) return;
    const target = e.target as HTMLElement | null;
    // a finger that starts on an element keeps its element interaction
    if (target?.closest(ignoreSelector)) return;
    for (const t of Array.from(e.touches)) active.set(t.identifier, local(t.clientX, t.clientY));
    if (active.size >= 2 && mode !== 'pinch') {
      mode = 'pinch';
      startDist = distOf();
      lastCenter = centerOf();
      // the first finger may have begun an element drag or marquee: drop it
      onGestureStart?.();
    }
  };

  const onMove = (e: TouchEvent) => {
    if (mode === 'none') return;
    // keep tracked points fresh
    for (const t of Array.from(e.touches)) {
      if (active.has(t.identifier)) active.set(t.identifier, local(t.clientX, t.clientY));
    }
    if (mode === 'pinch' && active.size >= 2) {
      e.preventDefault();
      const d = distOf();
      const c = centerOf();
      if (d > 4 && startDist > 4 && c) {
        const scale = d / startDist;
        const dx = lastCenter ? c.x - lastCenter.x : 0;
        const dy = lastCenter ? c.y - lastCenter.y : 0;
        if (onPinchPan) onPinchPan(scale, dx, dy, c.x, c.y);
        else if (onPinch) {
          onPinch(scale, c.x, c.y);
          if (dx || dy) onPan(dx, dy);
        }
        startDist = d;
        lastCenter = c;
      }
    }
  };

  const finish = () => {
    active.clear();
    mode = 'none';
    startDist = 0;
    lastCenter = null;
  };

  stage.addEventListener('touchstart', onStart, { passive: true });
  stage.addEventListener('touchmove', onMove, { passive: false });
  stage.addEventListener('touchend', finish, { passive: true });
  stage.addEventListener('touchcancel', finish, { passive: true });

  return () => {
    stage.removeEventListener('touchstart', onStart);
    stage.removeEventListener('touchmove', onMove);
    stage.removeEventListener('touchend', finish);
    stage.removeEventListener('touchcancel', finish);
  };
}
