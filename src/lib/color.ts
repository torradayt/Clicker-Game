export interface RGB { r: number; g: number; b: number }

export function hexToRgb(hex: string): RGB {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) return { r: 0, g: 0, b: 0 };
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha))})`;
}

export function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${c(A.r, B.r)}${c(A.g, B.g)}${c(A.b, B.b)}`;
}

export function shade(hex: string, amount: number): string {
  return amount >= 0 ? mixHex(hex, '#ffffff', amount) : mixHex(hex, '#000000', -amount);
}

export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function readableInk(bg: string): string {
  return luminance(bg) > 0.55 ? '#201d18' : '#f7f2e7';
}

/** WCAG-ish contrast ratio between two colours (1..21). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const { r, g, b: bl } = hexToRgb(hex);
    const ch = (v: number) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(bl);
  };
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/**
 * Representative surface colour of the board behind an element, so text can
 * stay legible when the user swaps the canvas to a light paper or a dark ink.
 */
export function surfaceColor(bg: {
  mode: 'solid' | 'gradient' | 'texture';
  color: string;
  gradient: { from: string; to: string };
}): string {
  if (bg.mode === 'solid') return bg.color;
  if (bg.mode === 'gradient') return mixHex(bg.gradient.from, bg.gradient.to, 0.5);
  // textured surfaces are all light paper stocks in this library
  return '#ece4d4';
}

export const PALETTE = {
  paper: '#f4efe4',
  paper2: '#ece4d4',
  paper3: '#e2d7c2',
  ink: '#201d18',
  inkSoft: '#4a463d',
  muted: '#7c7668',
  line: '#d6cbb6',
  coral: '#e2552c',
  rust: '#b8451f',
  teal: '#2c7a74',
  deepTeal: '#1f5651',
  mustard: '#e2a72e',
  blush: '#e9b7b0',
  sky: '#8fb4c4',
  lilac: '#9c8fb5',
  olive: '#7d8a51',
  cream: '#fbf6ea',
  black: '#17150f',
};

export const SWATCHES = [
  PALETTE.cream, '#ffffff', PALETTE.paper, PALETTE.paper2, PALETTE.line,
  PALETTE.muted, PALETTE.inkSoft, PALETTE.ink, PALETTE.coral, PALETTE.rust,
  PALETTE.mustard, PALETTE.olive, PALETTE.teal, PALETTE.deepTeal, PALETTE.sky,
  PALETTE.lilac, PALETTE.blush, '#d9822b', '#5b3a29', '#b23a48',
];

export const BACKGROUND_PRESETS: { name: string; mode: 'solid' | 'gradient'; a: string; b: string; angle: number }[] = [
  { name: 'Cream', mode: 'solid', a: '#f4efe4', b: '#f4efe4', angle: 0 },
  { name: 'Cork', mode: 'solid', a: '#d9c3a1', b: '#d9c3a1', angle: 0 },
  { name: 'Ink', mode: 'solid', a: '#1c1a15', b: '#1c1a15', angle: 0 },
  { name: 'Olive', mode: 'solid', a: '#cbd2b5', b: '#cbd2b5', angle: 0 },
  { name: 'Dusk', mode: 'gradient', a: '#f3c9a8', b: '#c98e9f', angle: 135 },
  { name: 'Sea', mode: 'gradient', a: '#a9c8c4', b: '#e9e2cc', angle: 120 },
  { name: 'Ember', mode: 'gradient', a: '#e06a3f', b: '#7e2f33', angle: 160 },
  { name: 'Paper', mode: 'gradient', a: '#f8f2e6', b: '#e4d7bf', angle: 115 },
];
