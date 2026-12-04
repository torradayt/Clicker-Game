// pipeline.js — análise da imagem e desenho de todos os efeitos
import {
  makeCanvas, clamp, luma, rgbToHsl, hslToRgb, mulberry32, hexToRgb,
} from './util.js';
import { triangulate, lloydRelax, lowPolyPoints } from './delaunay.js';

export const ANALYSIS_MAX = 900; // resolução de análise (máscara / pontos / cores)

/* ------------------------------------------------------------------ */
/* análise da imagem: rgb + alpha (recorte) na resolução de trabalho   */
/* ------------------------------------------------------------------ */

const analysisCache = new Map();

function maskSignature(pz) {
  return [pz.mask, pz.chroma, pz.chromaTol, pz.lightT, pz.darkT, pz.clean, pz.erode, pz.invert].join('|');
}

export function getAnalysis(source, pz) {
  const scale = Math.min(1, ANALYSIS_MAX / source.w);
  const w = Math.max(4, Math.round(source.w * scale));
  const h = Math.max(4, Math.round(source.h * scale));
  const key = `${source.id}|${w}x${h}|${maskSignature(pz)}`;
  let hit = analysisCache.get(key);
  if (hit) {
    if (analysisCache.size > 24) analysisCache.delete(analysisCache.keys().next().value);
    return hit;
  }
  if (analysisCache.size > 24) analysisCache.delete(analysisCache.keys().next().value);

  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source.canvas, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;

  // alpha inicial
  const alpha = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < alpha.length; i++, p += 4) alpha[i] = data[p + 3];

  // máscara por modo
  const mode = pz.mask;
  if (mode !== 'alpha') {
    const chroma = hexToRgb(pz.chroma);
    const tol = pz.chromaTol;
    for (let i = 0, p = 0; i < alpha.length; i++, p += 4) {
      const r = data[p], g = data[p + 1], b = data[p + 2];
      let remove = false;
      if (mode === 'light') remove = luma(r, g, b) >= pz.lightT;
      else if (mode === 'dark') remove = luma(r, g, b) <= pz.darkT;
      else if (mode === 'chroma') {
        const d = Math.hypot(r - chroma[0], g - chroma[1], b - chroma[2]);
        remove = d <= tol;
      }
      if (remove) alpha[i] = 0;
    }
  }

  // limpeza de pontinhos (abertura morfológica) e margem (erosão/dilatação)
  if (pz.clean > 0) {
    morph(alpha, w, h, pz.clean, false); // erode
    morph(alpha, w, h, pz.clean, true);  // dilate
  }
  if (pz.erode > 0) morph(alpha, w, h, pz.erode, false);
  else if (pz.erode < 0) morph(alpha, w, h, -pz.erode, true);
  if (pz.invert) for (let i = 0; i < alpha.length; i++) alpha[i] = alpha[i] > 8 ? 0 : 255;

  // suaviza a borda: sem isso o recorte fica "em escada" quando ampliamos
  softenAlpha(alpha, w, h, 1);

  // cor das bordas: pixels semitransparentes (antialiasing / reamostragem) trazem
  // mistura com o fundo. Em vez de "desmultiplicar" (que satura cores), estendemos
  // a cor dos pixels sólidos vizinhos para a franja — sem escadinha nem mancha.
  const rgb = new Uint8ClampedArray(w * h * 3);
  for (let i = 0, p = 0; i < alpha.length; i++, p += 4) {
    rgb[i * 3] = data[p];
    rgb[i * 3 + 1] = data[p + 1];
    rgb[i * 3 + 2] = data[p + 2];
  }
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (alpha[i] >= 200 || alpha[i] === 0) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            const j = yy * w + xx;
            if (alpha[j] < 200) continue;
            r += rgb[j * 3]; g += rgb[j * 3 + 1]; b += rgb[j * 3 + 2]; n++;
          }
        }
        if (n) { rgb[i * 3] = r / n; rgb[i * 3 + 1] = g / n; rgb[i * 3 + 2] = b / n; }
      }
    }
  }

  const a = { w, h, rgb, alpha, aspect: w / h };
  analysisCache.set(key, a);
  return a;
}

function softenAlpha(alpha, w, h, radius) {
  const tmp = new Uint8Array(alpha.length);
  const r = radius;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0, n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = clamp(x + k, 0, w - 1);
        sum += alpha[y * w + xx]; n++;
      }
      tmp[y * w + x] = sum / n;
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let sum = 0, n = 0;
      for (let k = -r; k <= r; k++) {
        const yy = clamp(y + k, 0, h - 1);
        sum += tmp[yy * w + x]; n++;
      }
      alpha[y * w + x] = sum / n;
    }
  }
}

function morph(alpha, w, h, radius, dilate) {
  const tmp = new Uint8Array(alpha.length);
  const r = Math.min(12, Math.round(radius));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = dilate ? 0 : 255;
      for (let k = -r; k <= r; k++) {
        const xx = clamp(x + k, 0, w - 1);
        const s = alpha[y * w + xx];
        if (dilate) { if (s > v) v = s; } else if (s < v) v = s;
      }
      tmp[y * w + x] = v;
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let v = dilate ? 0 : 255;
      for (let k = -r; k <= r; k++) {
        const yy = clamp(y + k, 0, h - 1);
        const s = tmp[yy * w + x];
        if (dilate) { if (s > v) v = s; } else if (s < v) v = s;
      }
      alpha[y * w + x] = v;
    }
  }
}

export function averageColor(A) {
  let r = 0, g = 0, b = 0, n = 0;
  const step = Math.max(1, Math.floor(A.w * A.h / 12000));
  for (let i = 0; i < A.alpha.length; i += step) {
    if (A.alpha[i] < 40) continue;
    r += A.rgb[i * 3]; g += A.rgb[i * 3 + 1]; b += A.rgb[i * 3 + 2]; n++;
  }
  if (!n) return [230, 230, 230];
  return [r / n, g / n, b / n];
}

/* ------------------------------------------------------------------ */
/* posterizar                                                          */
/* ------------------------------------------------------------------ */

export function renderPosterFigure(A, pz, seed) {
  const { w, h, rgb, alpha } = A;
  const out = new ImageData(w, h);
  const od = out.data;

  const cf = (259 * (pz.contrast + 255)) / (255 * (259 - pz.contrast));
  const levels = Math.max(2, pz.levels);
  const step = 255 / (levels - 1);
  const q = (v) => Math.round(Math.round(v / step) * step);
  const palette = (pz.palette || ['#111111', '#ffffff']).map(hexToRgb);
  const duo1 = hexToRgb(pz.duo1);
  const duo2 = hexToRgb(pz.duo2);
  const mode = pz.mode;

  for (let i = 0, p = 0; i < alpha.length; i++, p += 4) {
    const a = alpha[i];
    od[p + 3] = a;
    if (!a) continue;
    let r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
    if (pz.contrast) {
      r = cf * (r - 128) + 128;
      g = cf * (g - 128) + 128;
      b = cf * (b - 128) + 128;
    }
    r = clamp(r, 0, 255); g = clamp(g, 0, 255); b = clamp(b, 0, 255);

    if (mode === 'palette') {
      let best = 0, bestD = Infinity;
      for (let k = 0; k < palette.length; k++) {
        const c = palette[k];
        const d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
        if (d < bestD) { bestD = d; best = k; }
      }
      const c = palette[best];
      od[p] = c[0]; od[p + 1] = c[1]; od[p + 2] = c[2];
    } else if (mode === 'duotone') {
      const t = q(luma(r, g, b)) / 255;
      od[p] = duo1[0] + (duo2[0] - duo1[0]) * t;
      od[p + 1] = duo1[1] + (duo2[1] - duo1[1]) * t;
      od[p + 2] = duo1[2] + (duo2[2] - duo1[2]) * t;
    } else {
      const L = luma(r, g, b);
      const delta = q(L) - L;
      od[p] = r + delta;
      od[p + 1] = g + delta;
      od[p + 2] = b + delta;
    }
  }

  // deslocamento de blocos (estética de impressão / VHS)
  if (pz.glitch > 0) {
    const rnd = mulberry32(seed ^ 0x9e3779b9);
    const rows = Math.max(6, Math.round(h / 9));
    const rowH = h / rows;
    const src = new Uint8ClampedArray(od);
    for (let r = 0; r < rows; r++) {
      if (rnd() > 0.55) continue;
      const off = Math.round((rnd() - 0.5) * pz.glitch * 2 * (w / 400));
      const y0 = Math.floor(r * rowH);
      const y1 = Math.min(h, Math.ceil((r + 1) * rowH));
      for (let y = y0; y < y1; y++) {
        for (let x = 0; x < w; x++) {
          const sx = clamp(x - off, 0, w - 1);
          const di = (y * w + x) * 4;
          const si = (y * w + sx) * 4;
          od[di] = src[si]; od[di + 1] = src[si + 1]; od[di + 2] = src[si + 2]; od[di + 3] = src[si + 3];
        }
      }
    }
  }

  // grão
  if (pz.grain > 0) {
    const rnd = mulberry32(seed ^ 0x5bf03635);
    const amt = pz.grain * 0.9;
    for (let i = 0, p = 0; i < alpha.length; i++, p += 4) {
      if (!od[p + 3]) continue;
      const nz = (rnd() - 0.5) * amt;
      od[p] += nz; od[p + 1] += nz; od[p + 2] += nz;
    }
  }

  // sobe para 2× com interpolação suave: bordas do pôster ficam com rampa de
  // alpha (sem escada de pixels) e sem franja clara
  const low = makeCanvas(w, h);
  low.getContext('2d').putImageData(out, 0, 0);
  const SS = 2;
  const canvas = makeCanvas(w * SS, h * SS);
  const cctx = canvas.getContext('2d');
  cctx.imageSmoothingEnabled = true;
  cctx.imageSmoothingQuality = 'high';
  cctx.drawImage(low, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Bordas (sobel) como linha escura com alpha — usada no "contorno". */
export function renderEdges(A, strength) {
  const { w, h, rgb, alpha } = A;
  const out = new ImageData(w, h);
  const od = out.data;
  const L = new Float32Array(w * h);
  for (let i = 0; i < alpha.length; i++) L[i] = luma(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]);
  const th = Math.max(6, 46 - strength * 3.6);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = -L[i - w - 1] - 2 * L[i - 1] - L[i + w - 1] + L[i - w + 1] + 2 * L[i + 1] + L[i + w + 1];
      const gy = -L[i - w - 1] - 2 * L[i - w] - L[i - w + 1] + L[i + w - 1] + 2 * L[i + w] + L[i + w + 1];
      const m = Math.hypot(gx, gy);
      if (m > th && alpha[i] > 8) {
        const p = i * 4;
        od[p] = 12; od[p + 1] = 12; od[p + 2] = 14;
        od[p + 3] = clamp((m - th) * 0.9, 0, 235);
      }
    }
  }
  const c = makeCanvas(w, h);
  c.getContext('2d').putImageData(out, 0, 0);
  return c;
}

/* ------------------------------------------------------------------ */
/* low poly                                                            */
/* ------------------------------------------------------------------ */

function faceColor(A, ax, ay, bx, by, cx, cy, mode, levels, hueShift, sat, rnd) {
  const { w, h, rgb, alpha } = A;
  const samples = mode === 'flat' ? 1 : 5;
  let r = 0, g = 0, b = 0, n = 0;
  const cxx = (ax + bx + cx) / 3, cyy = (ay + by + cy) / 3;
  const pts = samples === 1
    ? [[cxx, cyy]]
    : [[cxx, cyy], [ax * 0.6 + cxx * 0.4, ay * 0.6 + cyy * 0.4],
       [bx * 0.6 + cxx * 0.4, by * 0.6 + cyy * 0.4], [cx * 0.6 + cxx * 0.4, cy * 0.6 + cyy * 0.4],
       [(cxx + (ax + bx) / 2) / 2, (cyy + (ay + by) / 2) / 2]];
  for (const [px, py] of pts) {
    const x = clamp(Math.round(px), 0, w - 1);
    const y = clamp(Math.round(py), 0, h - 1);
    const i = y * w + x;
    if (alpha[i] < 30) continue;
    r += rgb[i * 3]; g += rgb[i * 3 + 1]; b += rgb[i * 3 + 2]; n++;
  }
  if (!n) return null;
  r /= n; g /= n; b /= n;

  let [hh, ss, ll] = rgbToHsl(r, g, b);
  if (hueShift) hh += (rnd() - 0.5) * hueShift;
  if (sat !== 100) ss = clamp(ss * (sat / 100), 0, 1);
  if (mode === 'poster') {
    const st = 100 / Math.max(2, levels - 1);
    ll = clamp(Math.round(ll * 100 / st) * st / 100, 0, 1);
    ss = clamp(Math.round(ss * 100 / st) * st / 100, 0, 1);
  }
  return hslToRgb(hh, ss, ll);
}

const meshCache = new Map();

export function buildMesh(A, lp, seed) {
  const key = `${A.w}x${A.h}|${lp.points}|${lp.jitter}|${lp.relax}|${lp.border}|${seed}`;
  let hit = meshCache.get(key);
  if (hit) return hit;
  if (meshCache.size > 12) meshCache.delete(meshCache.keys().next().value);

  const rnd = mulberry32(seed);
  const { xs, ys, n } = lowPolyPoints(A.w, A.h, lp.points, lp.jitter, rnd, lp.border);
  const px = Float64Array.from(xs), py = Float64Array.from(ys);
  if (lp.relax > 0) lloydRelax(px, py, n, A.w, A.h, lp.relax);
  const { tris } = triangulate(px, py, n);

  const mesh = { px, py, n, tris };
  meshCache.set(key, mesh);
  // pré-aquecimento: calcula as cores uma vez (o navegador otimiza os laços)
  if (!mesh.warmed) {
    const rnd = mulberry32(seed ^ 0x2545f491);
    for (let i = 0; i < tris.length; i += 3) {
      faceColor(A, px[tris[i]], py[tris[i]], px[tris[i + 1]], py[tris[i + 1]],
        px[tris[i + 2]], py[tris[i + 2]], 'average', 4, 0, 100, rnd);
    }
    mesh.warmed = true;
  }
  return mesh;
}

export function renderLowPolyFigure(A, lp, mesh, seed, posterFig = null) {
  const S = 2; // superamostragem interna: elimina frestas de antialiasing
  const canvas = makeCanvas(A.w * S, A.h * S);
  const ctx = canvas.getContext('2d');
  const { px, py, tris } = mesh;
  const rnd = mulberry32(seed ^ 0x2545f491);
  const P = (arr) => arr;

  const tex = Math.max(0, Math.min(100, lp.texture ?? 0)) / 100;

  // faces
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i + 1], c = tris[i + 2];
    const col = faceColor(A, px[a], py[a], px[b], py[b], px[c], py[c], lp.colorMode, lp.levels, lp.hue, lp.sat, rnd);
    if (!col) continue;
    ctx.beginPath();
    ctx.moveTo(px[a] * S, py[a] * S);
    ctx.lineTo(px[b] * S, py[b] * S);
    ctx.lineTo(px[c] * S, py[c] * S);
    ctx.closePath();
    ctx.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
    ctx.fill();
    if (tex > 0 && posterFig) {
      // revela a textura posterizada dentro do polígono
      ctx.save();
      ctx.clip();
      ctx.globalAlpha = tex;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(posterFig, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }

  // traço
  if (lp.line > 0 && lp.lineAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = lp.lineAlpha / 100;
    ctx.strokeStyle = lp.lineColor;
    ctx.lineWidth = (lp.line / 100) * Math.max(A.w, A.h) * 0.012 * S;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b = tris[i + 1], c = tris[i + 2];
      ctx.moveTo(px[a] * S, py[a] * S);
      ctx.lineTo(px[b] * S, py[b] * S);
      ctx.lineTo(px[c] * S, py[c] * S);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }
  void P;
  return canvas;
}

/* ------------------------------------------------------------------ */
/* retículas                                                           */
/* ------------------------------------------------------------------ */

export function renderGrid(A, grIn, W, H, seed) {
  const gr = {
    type: 'square', gap: 44, weight: 1.2, alpha: 65, margin: true, crop: false,
    color: 'fixed', fixed: '#111111', desat: 30, shade: -20,
    palette: ['#111111'], ...grIn,
  };
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const rnd = mulberry32(seed ^ 0x68e31da4);
  const s = W / A.w;
  const gap = Math.max(5, gr.gap * s);
  const lw = Math.max(0.4, gr.weight * s);
  const alpha = clamp(gr.alpha, 0, 100) / 100;

  const baseColor = (() => {
    if (gr.color === 'fixed') return gr.fixed;
    const avg = averageColor(A);
    let [hh, ss, ll] = rgbToHsl(avg[0], avg[1], avg[2]);
    ss = clamp(ss * (1 - gr.desat / 100), 0, 1);
    ll = clamp(ll + gr.shade / 100, 0.05, 0.95);
    const c = hslToRgb(hh, ss, ll).map((v) => Math.round(v));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  })();
  const palette = gr.palette && gr.palette.length ? gr.palette : [gr.fixed || '#111111'];
  const colorAt = () => (gr.color === 'multi' ? palette[Math.floor(rnd() * palette.length)] : baseColor);

  // amostra de cor/alpha da imagem na posição do canvas
  const sample = (x, y) => {
    const ax = clamp(Math.round((x / W) * A.w), 0, A.w - 1);
    const ay = clamp(Math.round((y / H) * A.h), 0, A.h - 1);
    const i = ay * A.w + ax;
    return { r: A.rgb[i * 3], g: A.rgb[i * 3 + 1], b: A.rgb[i * 3 + 2], a: A.alpha[i] };
  };

  ctx.lineCap = 'round';
  const inset = Math.min(W, H) * 0.045;

  if (gr.type === 'thirds') {
    const x0 = gr.margin ? inset : 0, y0 = gr.margin ? inset : 0;
    const ww = W - x0 * 2, hh = H - y0 * 2;
    ctx.strokeStyle = gr.color === 'fixed' ? gr.fixed : baseColor;
    ctx.lineWidth = Math.max(1, W * 0.0028);
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    for (let i = 1; i <= 2; i++) {
      ctx.moveTo(x0 + (ww * i) / 3, y0);
      ctx.lineTo(x0 + (ww * i) / 3, y0 + hh);
      ctx.moveTo(x0, y0 + (hh * i) / 3);
      ctx.lineTo(x0 + ww, y0 + (hh * i) / 3);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x0 + ww, y0 + hh);
    ctx.moveTo(x0 + ww, y0); ctx.lineTo(x0, y0 + hh);
    ctx.stroke();
    // cruz central
    const cx0 = x0 + ww / 2, cy0 = y0 + hh / 2, k = Math.min(W, H) * 0.016;
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.moveTo(cx0 - k, cy0); ctx.lineTo(cx0 + k, cy0);
    ctx.moveTo(cx0, cy0 - k); ctx.lineTo(cx0, cy0 + k);
    ctx.stroke();
  } else if (gr.type === 'square' || gr.type === 'iso') {
    ctx.lineWidth = lw;
    ctx.globalAlpha = alpha;
    if (gr.type === 'square') {
      for (let x = gap; x < W; x += gap) {
        ctx.strokeStyle = colorAt();
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = gap; y < H; y += gap) {
        ctx.strokeStyle = colorAt();
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    } else {
      const stepY = gap * 0.866;
      const skew = H * 0.577;
      for (let x = -W; x < W * 2; x += gap * 1.5) {
        ctx.strokeStyle = colorAt();
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x + skew, H); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x - skew, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += stepY) {
        ctx.strokeStyle = colorAt();
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
    }
  } else if (gr.type === 'dots') {
    ctx.globalAlpha = alpha;
    const r = Math.max(0.5, gr.weight * s * 0.75);
    for (let y = gap / 2; y < H; y += gap) {
      for (let x = gap / 2; x < W; x += gap) {
        ctx.fillStyle = colorAt();
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (gr.type === 'halftone') {
    // retícula de meio-tom: ponto cresce onde a imagem é escura
    const maxR = gap * 0.78 * clamp(gr.weight / 4, 0.05, 1.6);
    const colorMode = gr.color === 'sample' ? 'sample' : gr.color === 'multi' ? 'multi' : 'fixed';
    for (let y = gap / 2; y < H; y += gap) {
      for (let x = gap / 2; x < W; x += gap) {
        const p = sample(x, y);
        if (p.a < 24) continue;
        const L = luma(p.r, p.g, p.b) / 255;
        const r = maxR * (1 - L);
        if (r < 0.35) continue;
        if (colorMode === 'sample') {
          ctx.fillStyle = `rgb(${Math.round(p.r * 0.62)},${Math.round(p.g * 0.62)},${Math.round(p.b * 0.62)})`;
        } else if (colorMode === 'multi') {
          ctx.fillStyle = colorAt();
        } else {
          ctx.fillStyle = gr.fixed;
        }
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // margem do pôster
  if (gr.margin && gr.type !== 'thirds' && gr.type !== 'halftone') {
    ctx.globalAlpha = Math.min(1, alpha + 0.2);
    ctx.strokeStyle = gr.color === 'multi' ? palette[0] : baseColor;
    ctx.lineWidth = Math.max(1, Math.min(W, H) * 0.0035);
    ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
    ctx.globalAlpha = 1;
  }

  // cortar as linhas com a figura
  if (gr.crop) {
    const mask = makeCanvas(W, H);
    const mctx = mask.getContext('2d');
    mctx.imageSmoothingQuality = 'high';
    mctx.drawImage(alphaCanvasForA(A), 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  return canvas;
}

function alphaCanvasForA(A) {
  const mc = makeCanvas(A.w, A.h);
  const m = mc.getContext('2d');
  const img = m.createImageData(A.w, A.h);
  const d = img.data;
  for (let i = 0; i < A.alpha.length; i++) {
    d[i * 4] = 255; d[i * 4 + 1] = 255; d[i * 4 + 2] = 255; d[i * 4 + 3] = A.alpha[i];
  }
  m.putImageData(img, 0, 0);
  return mc;
}

/* ------------------------------------------------------------------ */
/* ruído para grão                                                     */
/* ------------------------------------------------------------------ */

let noiseTile = null;
export function getNoiseTile() {
  if (noiseTile) return noiseTile;
  const size = 192;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const rnd = mulberry32(0xc0ffee);
  for (let i = 0; i < size * size; i++) {
    const v = rnd() * 255;
    img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  noiseTile = c;
  return c;
}

export { makeCanvas };
