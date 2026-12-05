/* ============================================================
   The starter board — a complete, connected, animated story.
   Built from generated art so it loads instantly offline.
   ============================================================ */

import type { BoardElement, BoardProject, Connection } from '../types';
import {
  createDefaultProject, createElement, createShapeElement, createStickerElement,
  createTextElement, defaultConnection, defaultImageSettings, defaultStopMotion,
  STOP_MOTION_PRESETS,
} from '../lib/defaults';
import { artBotanical, artCity, artCoast, artDrape, artTicket, artVinyl } from './art';
import { elementCenter } from '../lib/geom';

let cache: { coast: string; city: string; botanical: string; drape: string; vinyl: string; ticket: string } | null = null;

function assets() {
  if (!cache) {
    cache = {
      coast: artCoast(),
      city: artCity(),
      botanical: artBotanical(),
      drape: artDrape(),
      vinyl: artVinyl(),
      ticket: artTicket(),
    };
  }
  return cache;
}

export function buildDemoBoard(): BoardProject {
  const a = assets();
  const p = createDefaultProject();
  p.name = 'The Slow Coast';
  p.subtitle = 'A motion collage in four frames';

  const els: BoardElement[] = [];

  // --- hero collage ---
  const hero = createElement('image', {
    name: 'Coastline',
    x: -460, y: -330, width: 560, height: 700, rotation: -2.4,
    image: { ...defaultImageSettings(a.coast, 900, 1120), crop: { pattern: 'scissor', intensity: 0.34, irregularity: 0.5, imperfection: 0.4, softness: 0.3, thickness: 0.6, seed: 4821 } },
  });
  els.push(hero);

  const title = createTextElement(
    { content: 'The Slow\nCoast', fontSize: 118, fontFamily: 'Instrument Serif', lineHeight: 0.92, color: '#f6efe1' },
    { x: -540, y: -380, width: 480, height: 230, rotation: -1 },
  );
  title.name = 'Title';
  els.push(title);

  const kicker = createTextElement(
    { content: 'ISSUE 04 — SUMMER NOTES ON PAPER', fontSize: 15, fontFamily: 'Space Mono', color: '#f0d9b4', letterSpacing: 2.2, uppercase: true },
    { x: -536, y: -410, width: 420, height: 30, rotation: -1 },
  );
  kicker.name = 'Kicker';
  els.push(kicker);

  // --- city photo ---
  const city = createElement('image', {
    name: 'Dusk Skyline',
    x: 260, y: -300, width: 420, height: 520, rotation: 3.2,
    image: {
      ...defaultImageSettings(a.city, 820, 1040),
      crop: { pattern: 'scissor', intensity: 0.35, irregularity: 0.5, imperfection: 0.35, softness: 0.3, thickness: 0.6, seed: 9134 },
      frame: { kind: 'polaroid', color: '#fbf5e6' },
      texture: { ...defaultImageSettings(a.city, 1, 1).texture, id: 'newsprint', intensity: 0.22 },
    },
  });
  els.push(city);

  const cityCaption = createTextElement(
    { content: 'the city hums in halftone', fontSize: 26, fontFamily: 'Caveat', color: '#f6efe1', align: 'center' },
    { x: 300, y: 236, width: 360, height: 44, rotation: 2 },
  );
  cityCaption.name = 'Hand note';
  els.push(cityCaption);

  // --- botanical plate ---
  const botanical = createElement('image', {
    name: 'Botanical Plate',
    x: -140, y: 340, width: 340, height: 440, rotation: -4.5,
    image: {
      ...defaultImageSettings(a.botanical, 760, 980),
      crop: { pattern: 'torn', intensity: 0.45, irregularity: 0.5, imperfection: 0.25, softness: 0.4, thickness: 0.5, seed: 2277 },
      frame: { kind: 'paper', color: '#f7f1df' },
    },
  });
  els.push(botanical);

  const tape = createStickerElement('tape', { x: -210, y: 306, width: 150, height: 46, rotation: -12, name: 'Tape' });
  tape.sticker!.color = '#e7d3a8';
  tape.sticker!.strokeWidth = 0;
  els.push(tape);

  // --- vinyl disc ---
  const vinyl = createElement('image', {
    name: 'Sleeve',
    x: 470, y: 300, width: 330, height: 330, rotation: 6,
    image: { ...defaultImageSettings(a.vinyl, 720, 720), crop: { ...defaultImageSettings(a.vinyl, 1, 1).crop, pattern: 'none' } },
  });
  vinyl.stopMotion = { ...defaultStopMotion(), ...STOP_MOTION_PRESETS.handmade, enabled: true, preset: 'handmade', seed: 777 } as BoardElement['stopMotion'];
  els.push(vinyl);

  const vinylLabel = createTextElement(
    { content: 'SIDE A · 33⅓', fontSize: 17, fontFamily: 'Space Mono', color: '#f6efe1', align: 'center', letterSpacing: 1.4 },
    { x: 520, y: 646, width: 240, height: 28, rotation: 5 },
  );
  vinylLabel.name = 'Side A';
  els.push(vinylLabel);

  // --- drape / mood piece ---
  const drape = createElement('image', {
    name: 'Drape',
    x: 860, y: -240, width: 300, height: 390, rotation: -2,
    image: {
      ...defaultImageSettings(a.drape, 780, 1000),
      crop: { pattern: 'torn', intensity: 0.7, irregularity: 0.7, imperfection: 0.4, softness: 0.35, thickness: 0.55, seed: 6612 },
      texture: { ...defaultImageSettings(a.drape, 1, 1).texture, id: 'crumpled', intensity: 0.4 },
    },
  });
  els.push(drape);

  // --- ticket ---
  const ticket = createElement('image', {
    name: 'Ticket stub',
    x: 300, y: 500, width: 360, height: 184, rotation: -8,
    image: {
      ...defaultImageSettings(a.ticket, 860, 440),
      crop: { ...defaultImageSettings(a.ticket, 1, 1).crop, pattern: 'geometric', intensity: 0.5, irregularity: 0.4, imperfection: 0.3, softness: 0.25, thickness: 0.45, seed: 551 },
    },
  });
  els.push(ticket);

  // --- quote block ---
  const quote = createTextElement(
    { content: '“Everything worth keeping was cut out and glued back in.”', fontSize: 44, fontFamily: 'Instrument Serif', lineHeight: 1.06, color: '#f6efe1', align: 'left' },
    { x: -560, y: 800, width: 520, height: 168, rotation: 1.2 },
  );
  quote.name = 'Quote';
  els.push(quote);

  const byline = createTextElement(
    { content: '— MIRA O. · studio notes', fontSize: 16, fontFamily: 'Space Mono', color: '#e9c188', uppercase: true, letterSpacing: 1.2 },
    { x: -556, y: 990, width: 360, height: 26, rotation: 1.2 },
  );
  byline.name = 'Byline';
  els.push(byline);

  // --- shapes + stickers ---
  const burst = createShapeElement('burst', { x: 120, y: 60, width: 150, height: 150, rotation: -8, name: 'Burst' });
  burst.shape = { ...burst.shape!, fill: '#e2a72e', wobble: 0.6, strokeWidth: 0 };
  els.push(burst);
  const burstText = createTextElement(
    { content: 'SLOW\nLOOK', fontSize: 26, fontFamily: 'Space Mono', color: '#201d18', align: 'center', lineHeight: 1.1, fontWeight: 700 },
    { x: 143, y: 92, width: 104, height: 84, rotation: -8 },
  );
  burstText.name = 'Burst label';
  els.push(burstText);

  const star = createStickerElement('star', { x: 760, y: 120, width: 96, height: 96, rotation: 12, name: 'Star' });
  star.sticker = { asset: 'star', color: '#e2552c', stroke: '#fbf6ea', strokeWidth: 5 };
  els.push(star);

  const sparkle = createStickerElement('sparkle', { x: -230, y: 220, width: 72, height: 72, rotation: -6, name: 'Sparkle' });
  sparkle.sticker = { asset: 'sparkle', color: '#f2d16b', stroke: '#231f19', strokeWidth: 3 };
  els.push(sparkle);

  const arrowDoodle = createStickerElement('arrow-curve', { x: 190, y: 300, width: 160, height: 130, rotation: 20, name: 'Arrow' });
  arrowDoodle.sticker = { asset: 'arrow-curve', color: '#f6efe1', stroke: '#f6efe1', strokeWidth: 0 };
  els.push(arrowDoodle);

  const underline = createShapeElement('underline', { x: -548, y: -118, width: 420, height: 40, rotation: -1, name: 'Underline' });
  underline.shape = { ...underline.shape!, stroke: '#e2552c', strokeWidth: 10, wobble: 0.7 };
  els.push(underline);

  const footer = createTextElement(
    { content: 'CREATE IT · CONNECT IT · ANIMATE IT', fontSize: 13, fontFamily: 'Space Mono', color: '#cbb994', letterSpacing: 3 },
    { x: 300, y: 800, width: 420, height: 24, rotation: 0 },
  );
  footer.name = 'Footer';
  els.push(footer);

  p.elements = els;

  // --- connections tell the story order ---
  const byName = (n: string) => els.find((e) => e.name === n)!;
  const chain: [string, string, string?][] = [
    ['Title', 'Coastline', 'the opening'],
    ['Coastline', 'Dusk Skyline'],
    ['Dusk Skyline', 'Botanical Plate'],
    ['Botanical Plate', 'Sleeve'],
    ['Sleeve', 'Drape'],
    ['Drape', 'Ticket stub'],
    ['Ticket stub', 'Quote'],
  ];
  const conns: Connection[] = [];
  chain.forEach(([from, to, label], i) => {
    const a = byName(from), b = byName(to);
    const ca = elementCenter(a), cb = elementCenter(b);
    const portFor = (dx: number, dy: number): Connection['from']['port'] =>
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'bottom' : 'top');
    const conn = defaultConnection(
      { elementId: a.id, port: portFor(cb.x - ca.x, cb.y - ca.y) },
      { elementId: b.id, port: portFor(ca.x - cb.x, ca.y - cb.y) },
    );
    conn.color = i % 2 === 0 ? '#e2552c' : '#f6efe1';
    conn.width = 3.4;
    conn.opacity = 0.9;
    conn.line = 'curve';
    conn.dash = i % 3 === 2 ? 'dashed' : 'solid';
    conn.anim = i % 2 === 0 ? 'flow' : 'none';
    conn.arrowEnd = 'arrow';
    conn.label = label ?? '';
    conns.push(conn);
  });
  // decorative extra link
  const extra = defaultConnection(
    { elementId: byName('Dusk Skyline').id, port: 'right' },
    { elementId: byName('Drape').id, port: 'top' },
  );
  extra.color = '#f2d16b';
  extra.dash = 'dotted';
  extra.width = 2.5;
  extra.line = 'loop';
  extra.opacity = 0.5;
  extra.z = 'back';
  conns.push(extra);
  p.connections = conns;

  p.background = {
    ...p.background,
    mode: 'gradient',
    gradient: { from: '#31414b', to: '#151b1f', angle: 155, style: 'linear' },
    texture: { ...p.background.texture, id: 'paper-crumpled', intensity: 0.42, opacity: 0.85, blend: 'overlay', scale: 1.5 },
    vignette: 0.34,
  };

  p.preview = {
    ...p.preview,
    startElementId: byName('Title').id,
    hold: 2.4,
    transition: 1.6,
    zoom: 1,
    framing: 'fit',
    curve: 'easeInOut',
    order: 'connections',
    direction: 'arcLeft',
    intro: true,
    outro: true,
    dim: 0.34,
    highlight: 'glow',
    grain: 0.2,
    vignette: 0.36,
    handheld: { enabled: true, intensity: 0.34, speed: 0.5, rotation: 0.3, movement: 0.28 },
  };

  // place the initial viewport around the composition
  p.camera = { x: 0, y: 0, zoom: 0.6, rotation: 0 };
  return p;
}

export function scrimFor(project: BoardProject) {
  return project.elements.map((e) => e.name);
}
