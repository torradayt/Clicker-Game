import type { PreviewSettings } from '../types';

export const previewPresets: { id: string; name: string; hint: string; swatch: string; patch: Partial<PreviewSettings> }[] = [
  {
    id: 'editorial', name: 'Editorial', hint: 'Slow, steady and considered',
    swatch: 'linear-gradient(135deg,#f4e9d2,#d9c3a1 55%,#b08d62)',
    patch: { hold: 3.2, transition: 2, zoom: 1, framing: 'fit', curve: 'easeInOut', dim: 0.2, grain: 0.14, vignette: 0.28, handheld: { enabled: true, intensity: 0.22, speed: 0.4, rotation: 0.25, movement: 0.22 } },
  },
  {
    id: 'handheld', name: 'Super 8', hint: 'Warmer, looser, a touch of grain',
    swatch: 'linear-gradient(135deg,#e8b06a,#c8622f 60%,#5c2a1e)',
    patch: { hold: 2.2, transition: 1.4, zoom: 1.12, framing: 'close', curve: 'gentle', dim: 0.3, grain: 0.42, vignette: 0.42, handheld: { enabled: true, intensity: 0.55, speed: 0.75, rotation: 0.5, movement: 0.45 } },
  },
  {
    id: 'gallery', name: 'Gallery', hint: 'Minimal drift, wide framing',
    swatch: 'linear-gradient(135deg,#f7f4ec,#e1ddd2 60%,#b9b3a4)',
    patch: { hold: 3.6, transition: 2.6, zoom: 0.92, framing: 'wide', curve: 'smooth', dim: 0.1, grain: 0.06, vignette: 0.18, handheld: { enabled: true, intensity: 0.14, speed: 0.3, rotation: 0.15, movement: 0.14 } },
  },
  {
    id: 'punchy', name: 'Kinetic', hint: 'Quick cuts, tight framing',
    swatch: 'linear-gradient(135deg,#ffd166,#e2552c 55%,#3a2a5e)',
    patch: { hold: 1.5, transition: 0.9, zoom: 1.25, framing: 'close', curve: 'easeOut', dim: 0.28, grain: 0.22, vignette: 0.3, direction: 'arcRight', handheld: { enabled: true, intensity: 0.4, speed: 0.9, rotation: 0.4, movement: 0.35 } },
  },
];
