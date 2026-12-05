/* ============================================================
   Stop-motion engine
   Frames are quantized ("stepped") so motion reads as physical
   perturbation of a paper cutout rather than smooth tweening.
   Shared by live playback and the video renderer.
   ============================================================ */

import type { StopMotionSettings } from '../types';
import { rand01, valueNoise1D } from './rng';

export interface StopMotionTransform {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  visible: boolean;
}

export const IDENTITY: StopMotionTransform = { x: 0, y: 0, rotation: 0, scale: 1, visible: true };

/** Frame index shown at a given time, honoring FPS and an optional global offset. */
export function stopFrame(sm: StopMotionSettings, timeSec: number, offsetSec = 0): number {
  return Math.floor((timeSec + offsetSec) * Math.max(1, sm.fps));
}

/** Occasional skipped frames give the hand-placed jitter of real stop motion. */
function gate(sm: StopMotionSettings, frame: number, channel: number): boolean {
  if (sm.irregularity <= 0.01) return true;
  const r = rand01(sm.seed, frame, channel);
  return r > sm.irregularity * 0.12;
}

export function stopMotionTransform(
  sm: StopMotionSettings,
  timeSec: number,
  worldSize = 400,
  offsetSec = 0,
): StopMotionTransform {
  if (!sm.enabled) return IDENTITY;
  const fps = Math.max(1, sm.fps);
  const frame = stopFrame(sm, timeSec, offsetSec);
  const I = sm.intensity;
  const sp = Math.max(0.25, sm.irregularity * 2.4 + 0.35);

  const nx = valueNoise1D(frame * 0.11 * sp, sm.seed + 1);
  const ny = valueNoise1D(frame * 0.093 * sp, sm.seed + 2);
  const nr = valueNoise1D(frame * 0.07 * sp, sm.seed + 3);
  const ns = valueNoise1D(frame * 0.055 * sp, sm.seed + 4);

  // Rare "big" frame — a misplaced cutout.
  const jerk = (f: number, ch: number) =>
    rand01(sm.seed, frame, ch) < sm.irregularity * 0.09 ? (rand01(sm.seed, frame, ch + 50) * 2 - 1) * 2.2 : 0;

  const posScale = I * sm.positionAmount * (worldSize / 400) * (sm.position ? 1 : 0);
  const rotScale = I * sm.rotationAmount * (sm.rotation ? 1 : 0);
  const sclScale = I * sm.scaleAmount * (sm.scale ? 1 : 0);

  return {
    x: (nx * posScale + jerk(1, 1) * posScale * 0.9) * (gate(sm, frame, 1) ? 1 : 0),
    y: (ny * posScale + jerk(1, 2) * posScale * 0.9) * (gate(sm, frame, 2) ? 1 : 0),
    rotation: (nr * rotScale + jerk(1, 3) * rotScale * 0.8) * (gate(sm, frame, 3) ? 1 : 0),
    scale: 1 + sclScale * (ns * 1.2 + jerk(1, 4)) * (gate(sm, frame, 4) ? 1 : 0),
    visible: true,
  };
}

/** Deterministic per-element time offset so elements don't jitter in lockstep. */
export function stopOffset(el: { id: string; image?: { crop?: { seed: number } } }): number {
  let h = 0;
  for (let i = 0; i < el.id.length; i++) h = (Math.imul(h, 31) + el.id.charCodeAt(i)) | 0;
  return ((h >>> 0) % 1000) / 97;
}
