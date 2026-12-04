// app.js — estado, UI e exportação
import {
  makeCanvas, debounce, downloadBlob, canvasToBlob, zipStore, toast, mulberry32,
} from './util.js';
import { getAnalysis } from './pipeline.js';
import { compose, clearCaches, drawStopFrame, posterFigure } from './compose.js';
import { GifEncoder } from './gif.js';
import { recordWebM } from './video.js';

/* ------------------------------------------------------------------ */
/* paletas                                                             */
/* ------------------------------------------------------------------ */
const PALETTES = [
  { name: 'Bauhaus', colors: ['#e63946', '#f1c40f', '#1d3557', '#f5f0e6', '#121212'] },
  { name: 'Ácido', colors: ['#d6ff3f', '#141414', '#f2f2f2', '#6b7a1f'] },
  { name: 'Sunset', colors: ['#ff5d5d', '#ffb703', '#fb8500', '#023047', '#f5e6d3'] },
  { name: 'Pastel', colors: ['#f7d6e0', '#b8e0d2', '#d6c8ee', '#fbe7c6', '#3a3a4a'] },
  { name: 'Riso', colors: ['#0043ff', '#ff4b3e', '#f7f3e8', '#111111'] },
  { name: 'Papel', colors: ['#f4efe3', '#cdc3ac', '#7d7259', '#2b2b2b'] },
];

/* ------------------------------------------------------------------ */
/* estado                                                              */
/* ------------------------------------------------------------------ */
// cópia profunda sem structuredClone (Safari < 15.4 não tem)
const clone = (v) => JSON.parse(JSON.stringify(v));
const DEFAULTS = {
  pz: {
    mode: 'auto', levels: 4, bg: 'white', bgColor: '#ffffff',
    mask: 'alpha', chroma: '#ffffff', chromaTol: 32, lightT: 228, darkT: 18,
    clean: 1, erode: 0, invert: false,
    contrast: 12, palette: PALETTES[0].colors, duo1: '#1b1b1b', duo2: '#f2e6c9',
    glitch: 0, grain: 0, edge: 0,
  },
  lp: {
    points: 420, jitter: 62, relax: 1, border: true,
    colorMode: 'average', levels: 4, hue: 8, sat: 112,
    line: 22, lineAlpha: 55, lineColor: '#141414',
    bg: 'white', bgColor: '#ffffff', cutout: false, texture: 25,
  },
  sm: {
    frames: 12, fps: 10, dx: 8, dy: -10, rot: 2, scale: 4, hold: 2,
    flicker: 18, grain: 22, trail: 0, jump: 8, bg: 'white',
  },
  gr: {
    type: 'thirds', gap: 44, weight: 1.2, alpha: 65, margin: true, crop: false,
    color: 'fixed', fixed: '#111111', desat: 30, shade: -20, palette: PALETTES[0].colors,
    showOnPoster: false,
  },
};

const state = {
  view: 'posterize',
  seed: 1337,
  pz: clone(DEFAULTS.pz),
  lp: clone(DEFAULTS.lp),
  sm: clone(DEFAULTS.sm),
  gr: clone(DEFAULTS.gr),
  source: null,
  exportScale: 2,
  animating: false,
};

/* ------------------------------------------------------------------ */
/* DOM                                                                 */
/* ------------------------------------------------------------------ */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const canvas = $('#preview');
const dropHint = $('#dropHint');
const fileInput = $('#fileInput');

/* ------------------------------------------------------------------ */
/* bindings estado <-> UI                                              */
/* ------------------------------------------------------------------ */
const getPath = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
function setPath(obj, path, val) {
  const ks = path.split('.');
  const last = ks.pop();
  let o = obj;
  for (const k of ks) o = o[k];
  o[last] = val;
}

const fmt = (el, v) => (el.type === 'range' ? Number(v).toFixed(el.step?.includes('.') ? 1 : 0) : v);

function syncInputs() {
  $$('[data-bind]').forEach((el) => {
    const v = getPath(state, el.dataset.bind);
    if (el.type === 'checkbox') el.checked = !!v;
    else el.value = v;
    const out = el.parentElement.querySelector('output');
    if (out) out.textContent = fmt(el, v);
  });
  $$('[data-seg]').forEach((seg) => {
    const v = getPath(state, seg.dataset.target);
    Array.from(seg.children).forEach((b) => b.classList.toggle('active', b.dataset.val === v));
  });
  updateVisibility();
}

function updateVisibility() {
  $$('[data-when]').forEach((el) => {
    const expr = el.dataset.when;
    const neg = expr.startsWith('!');
    const [segName, val] = (neg ? expr.slice(1) : expr).split('=');
    const seg = $(`[data-seg="${segName}"]`);
    if (!seg) { el.hidden = false; return; }
    const match = getPath(state, seg.dataset.target) === val;
    el.hidden = neg ? match : !match;
  });
}

function bindControls() {
  $$('[data-bind]').forEach((el) => {
    const handler = () => {
      let v;
      if (el.type === 'checkbox') v = el.checked;
      else if (el.type === 'range' || el.dataset.num !== undefined) v = Number(el.value);
      else v = el.value;
      setPath(state, el.dataset.bind, v);
      const out = el.parentElement.querySelector('output');
      if (out) out.textContent = fmt(el, v);
      if (state.view === 'stopmotion' && state.animating) stopAnimation();
      scheduleRender();
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  });

  $$('[data-seg]').forEach((seg) => {
    seg.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      setPath(state, seg.dataset.target, btn.dataset.val);
      Array.from(seg.children).forEach((b) => b.classList.toggle('active', b === btn));
      updateVisibility();
      stopAnimation();
      clearCaches();
      scheduleRender();
    });
  });

  buildPalettes('#pzPalettes', (colors) => { state.pz.palette = colors; scheduleRender(); }, () => state.pz.palette);
  buildPalettes('#grPalettes', (colors) => { state.gr.palette = colors; scheduleRender(); }, () => state.gr.palette);

  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (b) setView(b.dataset.view);
  });

  $$('[data-dice]').forEach((b) => b.addEventListener('click', () => randomize(b.dataset.dice)));

  ['#btnImport', '#btnPick', '#btnReplace'].forEach((sel) =>
    $(sel)?.addEventListener('click', () => fileInput.click())
  );
  $('#btnPaste').addEventListener('click', pasteFromClipboard);
  $('#btnSample').addEventListener('click', useSample);
  fileInput.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) loadFile(f);
    fileInput.value = '';
  });

  $('#exportScale').addEventListener('change', (e) => {
    state.exportScale = Number(e.target.value);
    updateMeta();
  });
  $('#btnExport').addEventListener('click', exportPNG);
  $('#btnGif').addEventListener('click', exportGIF);
  $('#btnWebm').addEventListener('click', exportWebM);
  $('#btnFrames').addEventListener('click', exportFrames);
  $('#btnFit').addEventListener('click', fitCanvas);

  const stage = $('#stage');
  ['dragenter', 'dragover'].forEach((ev) =>
    stage.addEventListener(ev, (e) => { e.preventDefault(); dropHint.classList.add('over'); })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    stage.addEventListener(ev, (e) => { e.preventDefault(); dropHint.classList.remove('over'); })
  );
  stage.addEventListener('drop', (e) => {
    const f = e.dataTransfer?.files?.[0];
    if (f && f.type.startsWith('image/')) loadFile(f);
  });

  window.addEventListener('paste', (e) => {
    for (const it of e.clipboardData?.items || []) {
      if (it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) { loadFile(f); e.preventDefault(); return; }
      }
    }
  });

  window.addEventListener('keydown', (e) => {
    const tag = e.target.tagName;
    if ((tag === 'INPUT' && e.target.type !== 'checkbox') || tag === 'TEXTAREA') return;
    if (e.code === 'KeyR') { randomize(state.view); e.preventDefault(); }
    if (e.code === 'Space') {
      if (state.view === 'stopmotion') { toggleAnimation(); e.preventDefault(); }
    }
  });
}

function buildPalettes(sel, onPick, getCurrent) {
  const wrap = $(sel);
  if (!wrap) return;
  wrap.innerHTML = '';
  PALETTES.forEach((p) => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.type = 'button';
    b.title = p.name;
    b.innerHTML = p.colors.map((c) => `<span style="background:${c}"></span>`).join('');
    b.addEventListener('click', () => {
      wrap.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active'));
      b.classList.add('active');
      onPick(p.colors.slice());
      if (state.view === 'grid') scheduleRender();
    });
    wrap.appendChild(b);
  });
  wrap.firstChild?.classList.add('active');
  void getCurrent;
}

function setView(view) {
  state.view = view;
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === view));
  $$('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === view));
  stopAnimation();
  fitCanvas();
  scheduleRender();
}

/* ------------------------------------------------------------------ */
/* imagem                                                             */
/* ------------------------------------------------------------------ */
let idCounter = 1;

const loadImage = (src) =>
  new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.crossOrigin = 'anonymous';
    im.src = src;
  });

async function loadFile(file) {
  try {
    if (!file.type.startsWith('image/')) throw new Error('não é imagem');
    const url = URL.createObjectURL(file);
    const img = await loadImage(url);
    URL.revokeObjectURL(url);
    setSourceImage(img);
  } catch (err) {
    console.error(err);
    toast('Não consegui abrir essa imagem', true);
  }
}

function setSourceImage(img) {
  const MAX = 2400;
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  const k = Math.min(1, MAX / Math.max(w, h));
  w = Math.max(2, Math.round(w * k));
  h = Math.max(2, Math.round(h * k));
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h);

  // detecta transparência real
  const pw = Math.min(240, w), ph = Math.min(240, h);
  const probe = makeCanvas(pw, ph);
  const pctx = probe.getContext('2d');
  pctx.drawImage(c, 0, 0, pw, ph);
  const d = pctx.getImageData(0, 0, pw, ph).data;
  let transparent = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 240) transparent++;
  const hasAlpha = transparent > (d.length / 4) * 0.01;

  state.source = { canvas: c, w, h, id: idCounter++, hasAlpha };
  clearCaches();
  if (!hasAlpha && state.pz.mask === 'alpha') {
    state.pz.mask = 'light';
    syncInputs();
    toast('Imagem sem transparência — recorte por fundo claro ativado');
  } else if (!hasAlpha && state.pz.mask === 'light') {
    toast('Imagem sem transparência — ajuste o limiar do recorte');
  }
  dropHint.classList.add('hide');
  fitCanvas();
  scheduleRender();
}

function fitCanvas() {
  const stage = $('.stage-inner');
  if (!stage) return;
  const aw = Math.max(80, stage.clientWidth - 8);
  const ah = Math.max(80, stage.clientHeight - 8);
  if (!state.source) {
    canvas.style.width = '0px';
    canvas.style.height = '0px';
    return;
  }
  const ar = canvas.width / canvas.height || 1;
  let cw = aw, ch = aw / ar;
  if (ch > ah) { ch = ah; cw = ah * ar; }
  canvas.style.width = Math.floor(cw) + 'px';
  canvas.style.height = Math.floor(ch) + 'px';
}

async function useSample() {
  const c = makeCanvas(720, 900);
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 720, 900);
  grd.addColorStop(0, '#ff7a59');
  grd.addColorStop(0.5, '#ffd166');
  grd.addColorStop(1, '#6d597a');
  g.fillStyle = grd;
  g.beginPath(); g.ellipse(360, 400, 205, 245, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2b2d42';
  g.beginPath(); g.ellipse(360, 330, 94, 116, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8ecae6';
  g.beginPath();
  g.arc(325, 322, 15, 0, Math.PI * 2);
  g.arc(395, 322, 15, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2b2d42';
  g.beginPath();
  g.moveTo(360, 470);
  g.quadraticCurveTo(250, 700, 205, 900);
  g.lineTo(515, 900);
  g.quadraticCurveTo(470, 700, 360, 470);
  g.fill();
  const img = await loadImage(c.toDataURL());
  setSourceImage(img);
  toast('Exemplo carregado');
}

async function pasteFromClipboard() {
  try {
    if (!navigator.clipboard?.read) throw new Error('sem permissão');
    const items = await navigator.clipboard.read();
    for (const it of items) {
      const type = it.types.find((t) => t.startsWith('image/'));
      if (!type) continue;
      const blob = await it.getType(type);
      return loadFile(new File([blob], 'colado.png', { type }));
    }
    toast('Nenhuma imagem no clipboard', true);
  } catch {
    toast('Permissão negada — use Ctrl+V para colar', true);
  }
}

/* ------------------------------------------------------------------ */
/* render                                                             */
/* ------------------------------------------------------------------ */
function baseSize() {
  const maxDim = 1400;
  const ar = state.source.w / state.source.h;
  let w = Math.min(maxDim, state.source.w);
  let h = Math.round(w / ar);
  if (h > maxDim) { h = maxDim; w = Math.round(h * ar); }
  return { w: Math.round(w / 2) * 2, h: Math.round(h / 2) * 2 };
}

let renderQueued = false;
function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    renderOnce();
  });
}

function renderOnce() {
  if (!state.source) return;
  const { w, h } = baseSize();
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    fitCanvas();
  }
  if (state.animating) return;
  compose(canvas, state);
  updateMeta();
}

function updateMeta() {
  if (!state.source) { $('#metaInfo').textContent = 'nenhuma imagem'; return; }
  const A = getAnalysis(state.source, state.pz);
  const out = baseSize();
  const info = state.view === 'lowpoly'
    ? `${state.lp.points} nós`
    : state.view === 'grid'
      ? `retícula ${state.gr.type}`
      : state.view === 'stopmotion'
        ? `${state.sm.frames} frames · ${state.sm.fps} fps`
        : `${state.pz.levels} níveis`;
  $('#metaInfo').textContent =
    `${state.source.w}×${state.source.h} · análise ${A.w}×${A.h} · ${info} · saída ${out.w * state.exportScale}×${out.h * state.exportScale}`;
}

function setStatus(text, busy = false) {
  $('#statusText').textContent = text;
  $('.dot').classList.toggle('busy', busy);
}

/* ------------------------------------------------------------------ */
/* stop motion playback                                                */
/* ------------------------------------------------------------------ */
let animTimer = 0;
let animFrame = 0;

function toggleAnimation() {
  if (state.animating) stopAnimation();
  else startAnimation();
}

function startAnimation() {
  if (!state.source) return;
  state.animating = true;
  canvas.classList.add('animating');
  animFrame = 0;
  const n = Math.max(2, state.sm.frames);
  const step = () => {
    if (!state.animating) return;
    compose(canvas, state, { frame: animFrame });
    animFrame = (animFrame + 1) % n;
    animTimer = setTimeout(step, 1000 / Math.max(1, state.sm.fps));
  };
  step();
  setStatus(`Reproduzindo · ${state.sm.fps} fps`, true);
}

function stopAnimation() {
  if (!state.animating) return;
  state.animating = false;
  clearTimeout(animTimer);
  canvas.classList.remove('animating');
  setStatus('Pronto');
  scheduleRender();
}

/* ------------------------------------------------------------------ */
/* export                                                              */
/* ------------------------------------------------------------------ */
async function renderExportCanvas() {
  const { w, h } = baseSize();
  const s = state.exportScale;
  const out = makeCanvas(Math.round((w * s) / 2) * 2, Math.round((h * s) / 2) * 2);
  compose(out, state);
  return out;
}

async function exportPNG() {
  if (!state.source) { toast('Importe uma imagem primeiro', true); return; }
  setStatus('Gerando PNG…', true);
  await new Promise((r) => setTimeout(r, 40));
  try {
    const c = await renderExportCanvas();
    const blob = await canvasToBlob(c);
    downloadBlob(blob, `posterlab-${state.view}-${Date.now()}.png`);
    toast(`PNG ${c.width}×${c.height} baixado`);
  } catch (err) {
    console.error(err);
    toast('Falha ao exportar PNG', true);
  }
  setStatus('Pronto');
}

function buildFrames() {
  const { w, h } = baseSize();
  const s = Math.min(state.exportScale, 2);
  const W = Math.round((w * s) / 2) * 2;
  const H = Math.round((h * s) / 2) * 2;
  const A = getAnalysis(state.source, state.pz);
  const fig = posterFigure(A, state.pz, state.seed);
  const n = Math.max(2, state.sm.frames);
  const frames = [];
  const hold = Math.max(1, Math.round(state.sm.hold || 1));
  for (let i = 0; i < n; i++) {
    for (let h = 0; h < hold; h++) {
      const c = makeCanvas(W, H);
      const g = c.getContext('2d');
      if (state.sm.bg !== 'transparent') {
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, W, H);
      }
      drawStopFrame(g, c, fig, i, state);
      frames.push(c);
    }
  }
  return frames;
}

async function exportGIF() {
  if (!state.source) { toast('Importe uma imagem primeiro', true); return; }
  try {
    setStatus('Gerando frames…', true);
    await new Promise((r) => setTimeout(r, 40));
    const frames = buildFrames();
    setStatus('Codificando GIF…', true);
    await new Promise((r) => setTimeout(r, 40));
    const enc = new GifEncoder(frames[0].width, frames[0].height);
    const delay = Math.max(2, Math.round(100 / Math.max(1, state.sm.fps)));
    const flat = makeCanvas(frames[0].width, frames[0].height);
    const fctx = flat.getContext('2d');
    for (const f of frames) {
      fctx.clearRect(0, 0, flat.width, flat.height);
      fctx.fillStyle = '#ffffff';
      fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(f, 0, 0);
      enc.addFrame(fctx.getImageData(0, 0, flat.width, flat.height), delay);
    }
    const blob = enc.build();
    downloadBlob(blob, `stop-motion-${Date.now()}.gif`);
    toast(`GIF com ${frames.length} frames · ${(blob.size / 1048576).toFixed(2)}MB`);
  } catch (err) {
    console.error(err);
    toast('Falha no GIF: ' + err.message, true);
  }
  setStatus('Pronto');
}

async function exportWebM() {
  if (!state.source) { toast('Importe uma imagem primeiro', true); return; }
  try {
    setStatus('Gerando frames…', true);
    await new Promise((r) => setTimeout(r, 40));
    const frames = buildFrames();
    setStatus('Gravando vídeo…', true);
    const blob = await recordWebM(frames, state.sm.fps, {
      onProgress: (p) => setStatus(`Gravando vídeo… ${Math.round(p * 100)}%`, true),
    });
    downloadBlob(blob, `stop-motion-${Date.now()}.webm`);
    toast(`WebM ${(blob.size / 1048576).toFixed(2)}MB baixado`);
  } catch (err) {
    console.error(err);
    toast('Falha no vídeo: ' + err.message, true);
  }
  setStatus('Pronto');
}

async function exportFrames() {
  if (!state.source) { toast('Importe uma imagem primeiro', true); return; }
  try {
    setStatus('Gerando frames…', true);
    await new Promise((r) => setTimeout(r, 40));
    const frames = buildFrames();
    const files = [];
    for (let i = 0; i < frames.length; i++) {
      const blob = await canvasToBlob(frames[i]);
      files.push({ name: `frame_${String(i + 1).padStart(3, '0')}.png`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    downloadBlob(zipStore(files), `stop-motion-frames-${Date.now()}.zip`);
    toast(`${frames.length} PNGs em ZIP`);
  } catch (err) {
    console.error(err);
    toast('Falha nos frames: ' + err.message, true);
  }
  setStatus('Pronto');
}

/* ------------------------------------------------------------------ */
/* randomizar                                                          */
/* ------------------------------------------------------------------ */
const rint = (rnd, a, b) => Math.round(a + rnd() * (b - a));
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length) % arr.length];

function randomize(view) {
  const rnd = mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  if (view === 'posterize') {
    const p = state.pz;
    p.levels = rint(rnd, 2, 6);
    p.contrast = rint(rnd, -10, 50);
    p.grain = rnd() > 0.5 ? rint(rnd, 0, 40) : 0;
    p.glitch = rnd() > 0.62 ? rint(rnd, 2, 12) : 0;
    p.clean = rint(rnd, 0, 3);
    p.mode = rnd() > 0.6 ? 'palette' : 'auto';
    const pal = pick(rnd, PALETTES).colors.slice();
    p.palette = pal;
    const idx = PALETTES.findIndex((q) => q.colors.join() === pal.join());
    $$('#pzPalettes .swatch').forEach((s, i) => s.classList.toggle('active', i === idx));
  } else if (view === 'lowpoly') {
    const p = state.lp;
    p.points = rint(rnd, 150, 1400);
    p.jitter = rint(rnd, 30, 100);
    p.relax = rint(rnd, 0, 2);
    p.hue = rint(rnd, 0, 24);
    p.line = rnd() > 0.35 ? rint(rnd, 6, 40) : 0;
    p.lineAlpha = rint(rnd, 30, 90);
    p.colorMode = pick(rnd, ['average', 'average', 'flat', 'poster']);
  } else if (view === 'stopmotion') {
    const p = state.sm;
    p.frames = rint(rnd, 6, 20);
    p.fps = rint(rnd, 6, 16);
    p.dx = rint(rnd, -14, 14);
    p.dy = rint(rnd, -14, 14);
    p.rot = rint(rnd, -6, 6);
    p.scale = rint(rnd, -6, 8);
    p.jump = rint(rnd, 0, 30);
    p.grain = rint(rnd, 10, 55);
    p.flicker = rint(rnd, 5, 40);
  } else if (view === 'grid') {
    const p = state.gr;
    p.type = pick(rnd, ['thirds', 'square', 'dots', 'iso', 'halftone']);
    p.gap = rint(rnd, 16, 120);
    p.weight = Number((0.4 + rnd() * 6).toFixed(1));
    p.alpha = rint(rnd, 25, 90);
  }
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  syncInputs();
  stopAnimation();
  clearCaches();
  scheduleRender();
}

/* ------------------------------------------------------------------ */
/* boot                                                                */
/* ------------------------------------------------------------------ */
function boot() {
  bindControls();
  syncInputs();
  setView('posterize');
  setStatus('Pronto');
  window.addEventListener('resize', debounce(fitCanvas, 120));
  // superfície de automação/teste
  window.__posterlab = {
    state, compose, renderOnce, loadFile, exportPNG, exportGIF, exportFrames, exportWebM,
    scheduleRender, loadSample: useSample, setView, baseSize, syncInputs, randomize,
    setSourceCanvas: (c) => setSourceImage(c),
    clearCaches,
  };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
