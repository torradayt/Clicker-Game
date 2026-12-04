// compose.js — composição final (usada pela prévia, export e testes)
import { makeCanvas, mulberry32 } from './util.js';
import {
  getAnalysis, renderPosterFigure, renderEdges, buildMesh, renderLowPolyFigure,
  renderGrid, getNoiseTile,
} from './pipeline.js';

/* cache da figura posterizada (usada em várias views e como base do low poly) */
const figCache = new Map();
export function posterFigure(A, pz, seed) {
  const key = `${A.w}x${A.h}|${seed}|${JSON.stringify(pz)}`;
  let hit = figCache.get(key);
  if (hit) return hit;
  if (figCache.size > 6) figCache.delete(figCache.keys().next().value);
  const fig = renderPosterFigure(A, pz, seed);
  figCache.set(key, fig);
  return fig;
}

export function clearCaches() {
  figCache.clear();
}

function drawBg(ctx, target, mode, color) {
  if (mode === 'transparent') return;
  ctx.fillStyle = mode === 'white' ? '#ffffff' : color;
  ctx.fillRect(0, 0, target.width, target.height);
}

export function alphaCanvas(A, W, H) {
  const mc = makeCanvas(A.w, A.h);
  const m = mc.getContext('2d');
  const img = m.createImageData(A.w, A.h);
  for (let i = 0; i < A.alpha.length; i++) {
    img.data[i * 4] = 255;
    img.data[i * 4 + 1] = 255;
    img.data[i * 4 + 2] = 255;
    img.data[i * 4 + 3] = A.alpha[i];
  }
  m.putImageData(img, 0, 0);
  const out = makeCanvas(W, H);
  const o = out.getContext('2d');
  o.imageSmoothingQuality = 'high';
  o.drawImage(mc, 0, 0, W, H);
  return out;
}

/**
 * Desenha a cena completa no canvas alvo.
 * @param {HTMLCanvasElement} target
 * @param {object} state estado do app (ver app.js)
 * @param {{frame?:number|null}} opts
 */
export function compose(target, state, opts = {}) {
  const ctx = target.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = 'none';

  if (!state.source) return;
  const A = getAnalysis(state.source, state.pz);
  const view = state.view;
  const pz = state.pz;

  if (view === 'lowpoly') {
    const lp = state.lp;
    const mesh = buildMesh(A, lp, state.seed);
    const fig = renderLowPolyFigure(A, lp, mesh, state.seed, posterFigure(A, pz, state.seed));
    drawBg(ctx, target, lp.bg, lp.bgColor);

    const paint = (c) => {
      ctx.imageSmoothingQuality = 'high';
      // base: figura posterizada (preenche frestas entre os polígonos)
      ctx.drawImage(posterFigure(A, pz, state.seed), 0, 0, c.width, c.height);
      ctx.drawImage(fig, 0, 0, c.width, c.height);
    };

    if (lp.cutout) {
      const tmp = makeCanvas(target.width, target.height);
      paint(tmp);
      const t2 = tmp.getContext('2d');
      t2.globalCompositeOperation = 'destination-in';
      t2.drawImage(alphaCanvas(A, target.width, target.height), 0, 0);
      ctx.drawImage(tmp, 0, 0);
    } else {
      paint(target);
    }
    return;
  }

  // vista "base": posterize (e stop motion / retículas usam a mesma base)
  const back = pz.bg === 'transparent' ? 'transparent' : pz.bg === 'color' ? 'color' : 'white';
  drawBg(ctx, target, back, pz.bgColor);
  const fig = posterFigure(A, pz, state.seed);

  if (view === 'stopmotion') {
    drawStopFrame(ctx, target, fig, frameSafe(opts.frame), state);
    return;
  }

  ctx.drawImage(fig, 0, 0, target.width, target.height);
  if (pz.edge > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pz.edge / 8);
    ctx.drawImage(renderEdges(A, pz.edge), 0, 0, target.width, target.height);
    ctx.restore();
  }

  const wantsGrid = view === 'grid' || (view === 'posterize' && state.gr.showOnPoster);
  if (wantsGrid) {
    const grid = renderGrid(A, state.gr, target.width, target.height, state.seed);
    ctx.drawImage(grid, 0, 0);
  }
}

function frameSafe(f) {
  return f === null || f === undefined ? 0 : f;
}

/* ------------------------------------------------------------------ */
/* stop motion                                                         */
/* ------------------------------------------------------------------ */
export function drawStopFrame(ctx, target, fig, f, state) {
  const sm = state.sm;
  const n = Math.max(2, sm.frames);
  const t = (f % n) / n;
  const W = target.width, H = target.height;
  const rnd = mulberry32((state.seed * 7919 + f * 104729) >>> 0);

  // rastro: frames anteriores, translúcidos e dessaturados
  if (sm.trail > 0) {
    const ghosts = 3;
    for (let g = ghosts; g >= 1; g--) {
      const gf = (f - g + n * 2) % n;
      const gr = mulberry32((state.seed * 7919 + gf * 104729) >>> 0);
      ctx.save();
      ctx.globalAlpha = (sm.trail / 100) * (0.3 * (ghosts - g + 1)) / ghosts;
      drawTransformed(ctx, fig, W, H, sm, gr(gf, n), gr, true);
      ctx.restore();
    }
  }

  drawTransformed(ctx, fig, W, H, sm, t, rnd, false);

  // flicker: variação de exposição do "quadro" (afeta a cena toda, como filme)
  const flick = sm.flicker / 100;
  if (flick > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = rnd() > 0.5
      ? `rgba(255,255,255,${(flick * 0.22).toFixed(3)})`
      : `rgba(0,0,0,${(flick * 0.26).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  // grão animado
  if (sm.grain > 0) {
    const tile = getNoiseTile();
    ctx.save();
    ctx.globalAlpha = (sm.grain / 100) * 0.32;
    ctx.globalCompositeOperation = 'overlay';
    ctx.translate(-Math.floor(rnd() * 192), -Math.floor(rnd() * 192));
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, W + 192, H + 192);
    ctx.restore();
  }
}

const gr = (f, n) => f / n;

function drawTransformed(ctx, fig, W, H, sm, t, rnd, ghost) {
  const jump = (sm.jump / 100) * 0.022;
  const jx = (rnd() - 0.5) * jump * W;
  const jy = (rnd() - 0.5) * jump * H;
  const dx = ((sm.dx * t) / 100) * W;
  const dy = ((sm.dy * t) / 100) * H;
  const rot = (sm.rot * t * Math.PI) / 180;
  const sc = 1 + (sm.scale * t) / 100;
  ctx.save();
  ctx.translate(W / 2 + dx + jx, H / 2 + dy + jy);
  ctx.rotate(rot);
  ctx.scale(sc, sc);
  if (ghost) ctx.filter = 'saturate(0.35)';
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fig, -W / 2, -H / 2, W, H);
  ctx.restore();
}
