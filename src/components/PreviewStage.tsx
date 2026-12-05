import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play, Pause, SkipBack, RotateCcw, Settings2, X, ChevronLeft, ChevronRight,
  Film, Sparkles, Hand, Gauge,
} from 'lucide-react';
import { useBoard } from '../store/boardStore';
import { buildPlan, sampleFrame, type SequencePlan } from '../lib/camera';
import { renderScene, preloadSceneImages } from '../lib/renderer';
import { prepareAllStickers } from '../lib/stickerRender';
import { clamp } from '../lib/geom';
import { formatDuration } from '../lib/exporter';

/* ============================================================
   Preview Mode — cinematic playback of the connected story.
   The camera engine runs in real time on a canvas that uses the
   exact same renderer as the MP4 exporter.
   ============================================================ */

export function PreviewStage() {
  const project = useBoard((s) => s.project);
  const playing = useBoard((s) => s.previewPlaying);
  const setPlaying = useBoard((s) => s.setPlaying);
  const setMode = useBoard((s) => s.setMode);
  const setModal = useBoard((s) => s.setModal);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<SequencePlan | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [filmMode, setFilmMode] = useState(false);

  // Letterbox the film on phones and small tablets only, where the stage is
  // far from 16:9. Desktop keeps its original full-bleed studio view.
  useEffect(() => {
    const check = () => {
      const w = window.innerWidth, h = window.innerHeight;
      const compact = w <= 820 || (window.matchMedia('(pointer: coarse)').matches && w / h < 16 / 9 * 0.92);
      setFilmMode(compact);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);
  const [hudFaded, setHudFaded] = useState(false);
  const [frameInfo, setFrameInfo] = useState({ t: 0, activeId: null as string | null, step: 0, phase: 'idle' as string });
  const timeRef = useRef(0);
  const lastTs = useRef(0);
  const fadeTimer = useRef<number | null>(null);
  const [ready, setReady] = useState(false);

  const preview = project.preview;

  /* ---------------- plan ---------------- */

  /** The film frame is the canvas' own box: on phones it is a 16:9 letterbox
      inside a tall stage, so measuring the stage would mis-frame every shot. */
  const measure = useCallback(() => {
    const c = canvasRef.current;
    return { width: c?.clientWidth || 0, height: c?.clientHeight || 0 };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const rebuild = async () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const { width: w, height: h } = measure();
      await preloadSceneImages(project);
      await prepareAllStickers(project.elements);
      if (document.fonts?.ready) await document.fonts.ready;
      if (cancelled) return;
      setPlan(buildPlan(project, { width: w, height: h }));
      setReady(true);
    };
    void rebuild();
    return () => { cancelled = true; };
  }, [project.elements, project.connections, project.preview]);

  useEffect(() => {
    if (!plan) return;
    const onResize = () => {
      const { width, height } = measure();
      if (!width || !height) return;
      setPlan(buildPlan(useBoard.getState().project, { width, height }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [plan]);

  /* ---------------- render loop ---------------- */

  const drawFrame = useCallback((time: number) => {
    const canvas = canvasRef.current;
    const p = plan;
    if (!canvas || !p) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { width: w, height: h } = measure();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d')!;
    const cam = sampleFrame(p, useBoard.getState().project, time);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderScene(ctx, useBoard.getState().project, {
      viewport: { width: w, height: h },
      camera: { cx: cam.cx, cy: cam.cy, zoom: cam.zoom, rotation: cam.rotation },
      timeSec: time,
      withBackground: true,
      dim: cam.dimOther,
      highlightId: cam.activeId,
      highlightStyle: preview.highlight,
      highlightAmount: cam.highlight,
      withFinish: true,
      vignette: preview.vignette,
      grain: preview.grain,
    });
    ctx.restore();
    setFrameInfo({ t: time, activeId: cam.activeId, step: cam.stepIndex, phase: cam.phase });
  }, [plan, preview.highlight, preview.vignette, preview.grain]);

  useEffect(() => {
    if (!plan || !ready) return;
    let raf = 0;
    lastTs.current = performance.now();
    const loop = (ts: number) => {
      const dt = Math.min(0.1, (ts - lastTs.current) / 1000);
      lastTs.current = ts;
      if (playing) {
        timeRef.current += dt;
        if (timeRef.current >= plan.duration) {
          timeRef.current = 0;
          // loop seamlessly
        }
      }
      drawFrame(timeRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [plan, ready, playing, drawFrame]);

  // redraw when settings change while paused
  useEffect(() => {
    if (!playing) drawFrame(timeRef.current);
  }, [playing, preview.hold, preview.transition, preview.zoom, preview.framing, preview.curve, preview.order, preview.direction, preview.dim, preview.handheld, preview.intro, preview.outro, preview.includeAll, playing, drawFrame]);

  useEffect(() => {
    if (!playing) return;
    lastTs.current = performance.now();
  }, [playing]);

  /* ---------------- HUD auto-hide ---------------- */

  const pokeHud = useCallback(() => {
    setHudFaded(false);
    if (fadeTimer.current) window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(() => setHudFaded(true), 3200);
  }, []);

  useEffect(() => {
    pokeHud();
    return () => { if (fadeTimer.current) window.clearTimeout(fadeTimer.current); };
  }, [pokeHud]);

  /* ---------------- keyboard ---------------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useBoard.getState().modal) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); setPlaying(!useBoard.getState().previewPlaying); }
      if (e.key === 'Escape') useBoard.getState().setMode('editor');
      if (e.key === 'r' || e.key === 'R') { timeRef.current = 0; drawFrame(0); }
      if (e.key === 'f' || e.key === 'F') {
        setSettingsOpen((v) => !v);
      }
      if (e.key === 'ArrowRight' && plan) {
        const next = plan.steps.find((s) => s.start > timeRef.current + 0.05);
        if (next) { timeRef.current = next.holdStart; drawFrame(timeRef.current); }
      }
      if (e.key === 'ArrowLeft' && plan) {
        const prev = [...plan.steps].reverse().find((s) => s.holdStart < timeRef.current - 0.4);
        timeRef.current = prev ? prev.holdStart : 0;
        drawFrame(timeRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [plan, drawFrame, setPlaying]);

  /* ---------------- timeline ---------------- */

  const onScrub = (e: React.PointerEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    timeRef.current = ratio * (plan?.duration ?? 1);
    drawFrame(timeRef.current);
    pokeHud();
  };

  const duration = plan?.duration ?? 0;
  const pct = duration ? (frameInfo.t / duration) * 100 : 0;
  const activeEl = project.elements.find((e) => e.id === frameInfo.activeId);
  const steps = plan?.steps ?? [];

  const jumpTo = (index: number) => {
    if (!plan) return;
    const s = plan.steps[index];
    if (!s) return;
    timeRef.current = s.holdStart;
    drawFrame(timeRef.current);
  };

  if (!project.elements.length) {
    return (
      <div className="preview-stage" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center', color: '#f1e8d6' }}>
          <Sparkles size={30} style={{ marginBottom: 14, opacity: 0.6 }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 34, margin: '0 0 6px' }}>Nothing to play yet</h2>
          <p style={{ color: 'rgba(241,232,214,0.55)', fontSize: 13, margin: '0 0 18px' }}>Add elements to the board, then preview the film.</p>
          <button className="btn coral" onClick={() => setMode('editor')}>Back to editor</button>
        </div>
      </div>
    );
  }

  return (
    <div className={`preview-stage ${filmMode ? 'film-mode' : ''}`} ref={wrapRef} onPointerMove={pokeHud} onClick={pokeHud}>
      {/* The film box is the exact 16:9 frame that gets encoded. On desktop it
          fills the stage (stage and film share an aspect); on phones it is a
          centred letterboxed frame so the preview matches the export. */}
      <div className="film-box">
        <canvas ref={canvasRef} className="preview-canvas" />
        <div className="preview-vignette" style={{ opacity: preview.vignette > 0.4 ? 0.7 : 0.4 }} />
        <div className="preview-frame-lines" />
      </div>

      {!ready && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#f1e8d6', gap: 10 }}>
          <div style={{ textAlign: 'center' }}>
            <Film size={24} style={{ opacity: 0.5 }} />
            <p style={{ fontSize: 12, letterSpacing: '.16em', textTransform: 'uppercase', opacity: 0.5 }}>Preparing the film…</p>
          </div>
        </div>
      )}

      {/* sequence pills */}
      <div className={`preview-sequence ${hudFaded ? 'faded' : ''}`}>
        {steps.map((s, i) => (
          <React.Fragment key={s.elementId}>
            {i > 0 && <span className="seq-arrow"><ChevronRight size={11} /></span>}
            <button
              className={`seq-node ${frameInfo.step === i && frameInfo.phase !== 'intro' ? 'active' : ''} ${i < frameInfo.step ? 'past' : ''}`}
              onClick={() => jumpTo(i)}
              title={project.elements.find((e) => e.id === s.elementId)?.name}
            >
              {i + 1}
            </button>
          </React.Fragment>
        ))}
      </div>

      {/* controls */}
      <div className={`preview-hud ${hudFaded ? 'faded' : ''}`}>
        <div className="preview-controls">
          <button className="icon-btn" title="Restart" onClick={() => { timeRef.current = 0; drawFrame(0); }}>
            <RotateCcw size={15} />
          </button>
          <button className="icon-btn" title="Previous shot" onClick={() => {
            const prev = [...steps].reverse().find((s) => s.holdStart < frameInfo.t - 0.3);
            timeRef.current = prev ? prev.holdStart : 0;
            drawFrame(timeRef.current);
          }}>
            <ChevronLeft size={17} />
          </button>
          <button className="preview-play" onClick={() => setPlaying(!playing)} title={playing ? 'Pause (Space)' : 'Play (Space)'}>
            {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" style={{ marginLeft: 2 }} />}
          </button>
          <button className="icon-btn" title="Next shot" onClick={() => {
            const next = steps.find((s) => s.start > frameInfo.t + 0.05);
            if (next) { timeRef.current = next.holdStart; drawFrame(timeRef.current); }
          }}>
            <ChevronRight size={17} />
          </button>

          <div className="preview-timeline" onPointerDown={(e) => { e.preventDefault(); onScrub(e); }}>
            <div className="timeline-track">
              {steps.map((s, i) => (
                <div
                  key={s.elementId}
                  className={`timeline-seg ${i === 0 ? 'first' : ''}`}
                  style={{ left: `${(s.start / Math.max(0.001, duration)) * 100}%`, width: `${((s.end - s.start) / Math.max(0.001, duration)) * 100}%` }}
                />
              ))}
              <div className="timeline-fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="timeline-head" style={{ left: `${pct}%` }} />
          </div>

          <span className="preview-time">{formatDuration(frameInfo.t)} / {formatDuration(duration)}</span>
          <span className="preview-step-label">
            {frameInfo.phase === 'intro' ? 'Intro' : frameInfo.phase === 'outro' ? 'Outro' : activeEl ? activeEl.name : '—'}
          </span>
          <div className="divider" style={{ background: 'rgba(255,248,232,0.16)', height: 22 }} />
          <button className="icon-btn" title="Preview settings" onClick={() => setSettingsOpen((v) => !v)}>
            <Settings2 size={16} />
          </button>
          <button className="icon-btn" title="Exit preview (Esc)" onClick={() => setMode('editor')}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className={`preview-settings-drawer ${settingsOpen ? '' : 'closed'}`}>
        <div className="insp-head">
          <div className="insp-ico"><Gauge size={15} /></div>
          <div className="insp-head-text">
            <span className="insp-title">Camera & Shots</span>
            <span className="insp-sub">{steps.length} shots · {formatDuration(duration)}</span>
          </div>
          <button className="icon-btn sm" onClick={() => setSettingsOpen(false)}><X size={14} /></button>
        </div>
        <div className="insp-body">
          <PreviewSettingsPanel />
        </div>
      </div>
    </div>
  );
}

import { PreviewSettingsPanel } from '../panels/PreviewSettingsPanel';
void Hand;
