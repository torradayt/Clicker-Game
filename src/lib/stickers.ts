/* ============================================================
   Sticker library — hand-built SVG shapes and illustrations.
   Each sticker renders as an SVG fragment using currentColor
   for ink so users can recolor it.
   ============================================================ */

export interface StickerDef {
  id: string;
  name: string;
  group: 'symbols' | 'doodles' | 'nature' | 'objects' | 'type';
}

export const STICKER_LIBRARY: StickerDef[] = [
  { id: 'star', name: 'Star', group: 'symbols' },
  { id: 'sparkle', name: 'Sparkle', group: 'symbols' },
  { id: 'heart', name: 'Heart', group: 'symbols' },
  { id: 'arrow-curve', name: 'Curved Arrow', group: 'symbols' },
  { id: 'arrow-loop', name: 'Loop Arrow', group: 'symbols' },
  { id: 'arrow-bold', name: 'Bold Arrow', group: 'symbols' },
  { id: 'sun', name: 'Sun', group: 'nature' },
  { id: 'moon', name: 'Crescent', group: 'nature' },
  { id: 'flower', name: 'Flower', group: 'nature' },
  { id: 'leaf', name: 'Leaf', group: 'nature' },
  { id: 'cloud', name: 'Cloud', group: 'nature' },
  { id: 'waves', name: 'Waves', group: 'nature' },
  { id: 'eye', name: 'Eye', group: 'doodles' },
  { id: 'smile', name: 'Smiley', group: 'doodles' },
  { id: 'scribble', name: 'Scribble', group: 'doodles' },
  { id: 'underline', name: 'Marker Line', group: 'doodles' },
  { id: 'stamp-circle', name: 'Circle Stamp', group: 'doodles' },
  { id: 'tape', name: 'Tape Strip', group: 'objects' },
  { id: 'clip', name: 'Paper Clip', group: 'objects' },
  { id: 'pin', name: 'Push Pin', group: 'objects' },
  { id: 'camera', name: 'Camera', group: 'objects' },
  { id: 'coffee', name: 'Coffee Cup', group: 'objects' },
  { id: 'cassette', name: 'Cassette', group: 'objects' },
  { id: 'scissors', name: 'Scissors', group: 'objects' },
  { id: 'frame', name: 'Photo Frame', group: 'objects' },
  { id: 'tag', name: 'Label Tag', group: 'type' },
  { id: 'banner', name: 'Banner', group: 'type' },
  { id: 'speech', name: 'Speech Bubble', group: 'type' },
  { id: 'starburst', name: 'Starburst', group: 'type' },
  { id: 'checkers', name: 'Checker Flag', group: 'type' },
];

type Body = string;

const S = (body: Body) => body;

export const STICKER_PATHS: Record<string, { viewBox: string; body: Body; fillStyle?: 'fill' | 'stroke' | 'both' }> = {
  star: { viewBox: '0 0 100 100', body: S('<path d="M50 6 61.8 36.6 94.5 38.3 69 59.4 77.2 91 50 73.5 22.8 91 31 59.4 5.5 38.3 38.2 36.6Z"/>') },
  sparkle: { viewBox: '0 0 100 100', body: S('<path d="M50 4c3 24 9 33 30 36-21 3-27 12-30 36-3-24-9-33-30-36 21-3 27-12 30-36Z"/><path d="M82 62c1.4 10 4 14 13 15-9 1.4-11.6 5-13 15-1.4-10-4-13.6-13-15 9-1 11.6-5 13-15Z"/>') },
  heart: { viewBox: '0 0 100 100', body: S('<path d="M50 88S9 62 9 35c0-13 10-22 22-22 9 0 16 5 19 12 3-7 10-12 19-12 12 0 22 9 22 22 0 27-41 53-41 53Z"/>') },
  'arrow-curve': { viewBox: '0 0 120 100', body: S('<path d="M14 82C22 40 50 22 92 30" fill="none" stroke-width="7" stroke-linecap="round"/><path d="M74 14 96 30 78 46" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>') },
  'arrow-loop': { viewBox: '0 0 120 100', body: S('<path d="M98 18c-30-8-78 0-78 30 0 26 44 30 58 10" fill="none" stroke-width="6" stroke-linecap="round"/><path d="M62 58 78 58 76 74" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>') },
  'arrow-bold': { viewBox: '0 0 120 100', body: S('<path d="M10 50h74l-18-26 40 26-40 26 18-26Z"/>') },
  sun: { viewBox: '0 0 100 100', body: S('<circle cx="50" cy="50" r="20"/><g stroke-width="5" stroke-linecap="round"><path d="M50 8v12M50 80v12M8 50h12M80 50h12M20 20l9 9M71 71l9 9M80 20l-9 9M29 71l-9 9"/></g>') },
  moon: { viewBox: '0 0 100 100', body: S('<path d="M68 8A44 44 0 1 0 68 92 36 36 0 1 1 68 8Z"/>') },
  flower: { viewBox: '0 0 100 100', body: S('<g><ellipse cx="50" cy="22" rx="13" ry="18"/><ellipse cx="50" cy="78" rx="13" ry="18"/><ellipse cx="22" cy="50" rx="18" ry="13"/><ellipse cx="78" cy="50" rx="18" ry="13"/><ellipse cx="30" cy="30" rx="13" ry="18" transform="rotate(-45 30 30)"/><ellipse cx="70" cy="70" rx="13" ry="18" transform="rotate(-45 70 70)"/><ellipse cx="70" cy="30" rx="13" ry="18" transform="rotate(45 70 30)"/><ellipse cx="30" cy="70" rx="13" ry="18" transform="rotate(45 30 70)"/><circle cx="50" cy="50" r="10" fill="#fff"/></g>') },
  leaf: { viewBox: '0 0 100 100', body: S('<path d="M22 80C10 46 34 14 86 12 88 62 60 88 22 80Z"/><path d="M22 80C38 62 56 44 80 22" fill="none" stroke-width="4"/>') },
  cloud: { viewBox: '0 0 120 80', body: S('<path d="M30 64c-12 0-20-8-20-18s8-18 20-18c2-12 12-20 25-20 14 0 24 10 26 22 10 1 18 8 18 17s-8 17-19 17H30Z"/>') },
  waves: { viewBox: '0 0 120 80', body: S('<g fill="none" stroke-width="5" stroke-linecap="round"><path d="M8 26c8-10 16-10 24 0s16 10 24 0 16-10 24 0 16 10 24 0"/><path d="M8 48c8-10 16-10 24 0s16 10 24 0 16-10 24 0 16 10 24 0"/><path d="M8 70c8-10 16-10 24 0s16 10 24 0 16-10 24 0 16 10 24 0"/></g>') },
  eye: { viewBox: '0 0 120 80', body: S('<path d="M8 40C28 12 92 12 112 40 92 68 28 68 8 40Z" fill="none" stroke-width="5"/><circle cx="60" cy="40" r="16"/><circle cx="60" cy="40" r="6" fill="#fff"/>') },
  smile: { viewBox: '0 0 100 100', body: S('<circle cx="50" cy="50" r="40" fill="none" stroke-width="6"/><circle cx="36" cy="42" r="5"/><circle cx="64" cy="42" r="5"/><path d="M30 60c6 10 34 10 40 0" fill="none" stroke-width="6" stroke-linecap="round"/>') },
  scribble: { viewBox: '0 0 120 100', body: S('<path d="M12 62c10-40 16 22 26-8s10 26 20-4 12 20 22-6 10 22 22-2" fill="none" stroke-width="5" stroke-linecap="round"/>') },
  underline: { viewBox: '0 0 160 60', body: S('<path d="M10 34c40-14 90-12 140-6" fill="none" stroke-width="12" stroke-linecap="round"/><path d="M20 46c40-10 80-8 120-4" fill="none" stroke-width="5" stroke-linecap="round" opacity=".6"/>') },
  'stamp-circle': { viewBox: '0 0 120 120', body: S('<circle cx="60" cy="60" r="48" fill="none" stroke-width="4"/><circle cx="60" cy="60" r="40" fill="none" stroke-width="2" stroke-dasharray="3 5"/>') },
  tape: { viewBox: '0 0 160 60', body: S('<path d="M6 12c22 6 118 4 148-2l-4 40c-28 6-120 8-142 2Z" opacity=".85"/><path d="M6 12c8 3 10 8 4 14M154 6c-8 4-9 9-3 14" fill="none" stroke-width="2" opacity=".4"/>') },
  clip: { viewBox: '0 0 80 120', body: S('<path d="M24 34v52a16 16 0 0 0 32 0V22a10 10 0 0 0-20 0v62" fill="none" stroke-width="5" stroke-linecap="round"/>') },
  pin: { viewBox: '0 0 100 100', body: S('<path d="M50 78 42 40a14 14 0 1 1 16 0Z"/><ellipse cx="50" cy="74" rx="9" ry="4"/>') },
  camera: { viewBox: '0 0 120 90', body: S('<rect x="10" y="26" width="100" height="56" rx="8"/><rect x="40" y="12" width="34" height="18" rx="4"/><circle cx="60" cy="54" r="18" fill="#fff"/><circle cx="60" cy="54" r="10"/><circle cx="24" cy="38" r="3" fill="#fff"/>') },
  coffee: { viewBox: '0 0 100 110', body: S('<path d="M18 40h52v34a18 18 0 0 1-18 18H36a18 18 0 0 1-18-18Z"/><path d="M70 48h8a12 12 0 0 1 0 24h-8" fill="none" stroke-width="5"/><path d="M30 30c0-6 6-6 6-12M44 30c0-6 6-6 6-12M58 30c0-6 6-6 6-12" fill="none" stroke-width="4" stroke-linecap="round"/>') },
  cassette: { viewBox: '0 0 140 90', body: S('<rect x="6" y="12" width="128" height="66" rx="8"/><circle cx="44" cy="44" r="13" fill="#fff"/><circle cx="96" cy="44" r="13" fill="#fff"/><circle cx="44" cy="44" r="5"/><circle cx="96" cy="44" r="5"/><path d="M28 62h84l-8 10H36Z" fill="#fff"/>') },
  scissors: { viewBox: '0 0 110 110', body: S('<g fill="none" stroke-width="6" stroke-linecap="round"><path d="M30 78 84 18M80 78 26 18"/><circle cx="22" cy="84" r="10"/><circle cx="88" cy="84" r="10"/></g>') },
  frame: { viewBox: '0 0 120 120', body: S('<rect x="8" y="8" width="104" height="104" rx="4" fill="none" stroke-width="8"/><path d="M8 88 40 56l22 22 18-18 32 32" fill="none" stroke-width="5"/><circle cx="82" cy="38" r="8"/>') },
  tag: { viewBox: '0 0 140 80', body: S('<path d="M14 10h74l42 30-42 30H14Z"/><circle cx="30" cy="40" r="6" fill="#fff"/>') },
  banner: { viewBox: '0 0 160 80', body: S('<path d="M6 20h148v34l-16 16H22L6 54Z"/><path d="M6 20 0 40l6 14M154 20l6 20-6 14" fill="none" stroke-width="4"/>') },
  speech: { viewBox: '0 0 140 110', body: S('<path d="M10 18h120v58H70L44 98V76H10Z"/>') },
  starburst: { viewBox: '0 0 120 120', body: S('<path d="M60 4l9 26 22-15 1 27 27-2-16 22 24 13-25 10 14 23-27-1 1 27-21-17-13 24-11-25-23 15 9-26-26-8 20-18L2 51l26-7L12 20l28 2-2-27 23 15Z"/>') },
  checkers: { viewBox: '0 0 120 80', body: S('<rect x="4" y="8" width="112" height="64" rx="4" fill="none" stroke-width="3"/><g><rect x="8" y="12" width="16" height="16"/><rect x="40" y="12" width="16" height="16"/><rect x="72" y="12" width="16" height="16"/><rect x="104" y="12" width="8" height="16"/><rect x="24" y="28" width="16" height="16"/><rect x="56" y="28" width="16" height="16"/><rect x="88" y="28" width="16" height="16"/><rect x="8" y="44" width="16" height="16"/><rect x="40" y="44" width="16" height="16"/><rect x="72" y="44" width="16" height="16"/><rect x="104" y="44" width="8" height="16"/><rect x="24" y="60" width="16" height="8"/><rect x="56" y="60" width="16" height="8"/><rect x="88" y="60" width="16" height="8"/></g>') },
};

export function stickerSvgBody(id: string): string {
  return STICKER_PATHS[id]?.body ?? STICKER_PATHS.star.body;
}

export function stickerViewBox(id: string): string {
  return STICKER_PATHS[id]?.viewBox ?? '0 0 100 100';
}
