import { useEffect, useState } from 'react';

/* ============================================================
   Responsive breakpoints.

   The editor is a dense desktop tool, so mobile is not a shrunk
   desktop layout: below the breakpoints we swap to a touch-first
   shell (bottom tool dock, sheet inspector, collapsed top bar).
   ============================================================ */

export interface Viewport {
  /** coarse pointer = finger, not mouse */
  touch: boolean;
  /** phone / small tablet portrait */
  compact: boolean;
  /** narrow enough to drop the labels from the top bar */
  narrow: boolean;
  width: number;
  height: number;
}

function read(): Viewport {
  const width = typeof window === 'undefined' ? 1440 : window.innerWidth;
  const height = typeof window === 'undefined' ? 900 : window.innerHeight;
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  // Phones held sideways must get the compact shell too — width alone
  // misses 844×390 landscape, so short coarse-pointer viewports qualify.
  const shortLandscape = touch && height <= 520;
  return {
    touch,
    width,
    height,
    compact: width <= 820 || shortLandscape,
    narrow: width <= 1180,
  };
}

export function useViewport(): Viewport {
  const [vp, setVp] = useState<Viewport>(read);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setVp(read()));
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mq = window.matchMedia('(pointer: coarse)');
    mq.addEventListener?.('change', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mq.removeEventListener?.('change', update);
    };
  }, []);

  return vp;
}

/** Two-finger pinch + one-finger pan gestures for the canvas stage. */
export interface GestureHandlers {
  onPan: (dx: number, dy: number) => void;
  onPinch: (scale: number, centerX: number, centerY: number) => void;
  onTap?: () => void;
}

export function isTouchLike(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
}
