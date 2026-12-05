/** Deterministic pseudo-random helpers used by every generative system. */

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function hashInt(...nums: number[]): number {
  let h = 2166136261;
  for (const n of nums) {
    const v = Math.round(n * 1000);
    h ^= v;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
  }
  return h >>> 0;
}

/** 0..1 deterministic hash from integers. */
export function rand01(...nums: number[]): number {
  let x = hashInt(...nums);
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5; x >>>= 0;
  return x / 4294967296;
}

export function randRange(seed: number, min: number, max: number): number {
  return min + rand01(seed) * (max - min);
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 1D value noise with deterministic lattice. */
export function valueNoise1D(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = rand01(seed, i) * 2 - 1;
  const b = rand01(seed, i + 1) * 2 - 1;
  const t = f * f * (3 - 2 * f);
  return a + (b - a) * t;
}

/** Fractal 1D noise, output roughly -1..1. */
export function fbm1D(x: number, seed: number, octaves = 3, gain = 0.5): number {
  let amp = 1, freq = 1, sum = 0, norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += valueNoise1D(x * freq, seed + o * 977) * amp;
    norm += amp;
    amp *= gain;
    freq *= 2.07;
  }
  return sum / norm;
}

export function hashToUnitAxes(seed: number): [number, number] {
  return [rand01(seed, 17), rand01(seed, 41)];
}

export function uid(prefix = 'el'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}
