import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, X, Image as ImageIcon, Spline, Film, Clapperboard, Sparkles, Shapes as ShapesIcon } from 'lucide-react';
import { useBoard } from '../store/boardStore';
import { buildDemoBoard } from '../demo/demoBoard';
import { createDefaultProject } from '../lib/defaults';
import { renderScene } from '../lib/renderer';
import { preloadSceneImages } from '../lib/renderer';
import { prepareAllStickers } from '../lib/stickerRender';
import { buildPlan, sampleFrame } from '../lib/camera';

const STEPS = [
  {
    eyebrow: 'Step 1 · Compose',
    title: 'A board that feels like paper',
    body: 'Drop in photos, type a headline, add tape and doodles. The infinite canvas keeps everything in view, with smart guides to align your collage.',
    icon: <ImageIcon size={16} />,
  },
  {
    eyebrow: 'Step 2 · Connect',
    title: 'Every link is part of the story',
    body: 'Drag from any edge port to another element to link them. The order you connect them becomes the order the camera visits each piece.',
    icon: <Spline size={16} />,
  },
  {
    eyebrow: 'Step 3 · Animate',
    title: 'Turn stills into stop-motion',
    body: 'Enable stop motion on any element to make it jitter like hand-placed paper. Choose a preset, tune the intensity, or go chaotic.',
    icon: <Film size={16} />,
  },
  {
    eyebrow: 'Step 4 · Film',
    title: 'Preview, then export a real MP4',
    body: 'Preview Mode turns your board into a cinematic sequence with a subtle handheld camera. Export renders every frame to a downloadable MP4.',
    icon: <Clapperboard size={16} />,
  },
];

export function OnboardingModal() {
  const setModal = useBoard((s) => s.setModal);
  const [step, setStep] = useState(0);
  const heroRef = useRef<HTMLCanvasElement>(null);
  const current = STEPS[step];

  useEffect(() => {
    const c = heroRef.current;
    if (!c) return;
    c.width = 620 * 2; c.height = 190 * 2;
    const ctx = c.getContext('2d')!;
    const project = buildDemoBoard();
    let alive = true;
    let raf = 0;
    void preloadSceneImages(project).then(() => prepareAllStickers(project.elements)).then(() => {
      const plan = buildPlan(project, { width: 620, height: 190 });
      let t0 = performance.now();
      const loop = () => {
        if (!alive) return;
        const t = Math.min(plan.duration, ((performance.now() - t0) / 1000) % plan.duration);
        const cam = sampleFrame(plan, project, t);
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        renderScene(ctx, project, {
          viewport: { width: 620, height: 190 },
          camera: { cx: cam.cx, cy: cam.cy, zoom: cam.zoom * 0.8, rotation: cam.rotation },
          timeSec: t, withBackground: true, dim: cam.dimOther,
          highlightId: cam.activeId, highlightStyle: 'glow', highlightAmount: cam.highlight,
          withFinish: true, vignette: 0.3, grain: 0.14,
        });
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, []);

  return (
    <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
      <div className="modal onboard-card">
        <div className="onboard-hero">
          <canvas ref={heroRef} style={{ width: '100%', height: '100%' }} />
          <button className="icon-btn" style={{ position: 'absolute', right: 10, top: 10, background: 'rgba(20,17,12,.5)', color: '#fff' }} onClick={() => setModal(null)}><X size={16} /></button>
          <span style={{ position: 'absolute', left: 14, bottom: 12, fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '.18em', textTransform: 'uppercase', color: 'rgba(246,239,225,.7)', background: 'rgba(20,17,12,.45)', padding: '4px 8px', borderRadius: 20 }}>
            live render · the demo story
          </span>
        </div>
        <div className="modal-head" style={{ paddingBottom: 8 }}>
          <div className="mt">
            <div className="modal-eyebrow">{current.eyebrow}</div>
            <h2 className="modal-title">{current.title}</h2>
            <p className="modal-sub">{current.body}</p>
            <div className="onboard-steps">
              {STEPS.map((_, i) => <span key={i} className={`onboard-dot ${i <= step ? 'on' : ''}`} />)}
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button className="btn ghost" onClick={() => {
            useBoard.getState().setProject(createDefaultProject());
            setModal(null);
          }}>Start blank</button>
          <div className="spacer" />
          {step < STEPS.length - 1 ? (
            <>
              <button className="btn ghost" onClick={() => setStep(step + 1)}>Skip</button>
              <button className="btn ink" onClick={() => setStep(step + 1)}>Next <ArrowRight size={13} /></button>
            </>
          ) : (
            <button className="btn coral" onClick={() => {
              useBoard.getState().setProject(buildDemoBoard());
              setModal(null);
              useBoard.getState().pushToast('Demo board loaded — try Preview', 'success');
            }}>
              <Sparkles size={14} /> Open the demo board
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

void ShapesIcon;
