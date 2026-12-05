import React, { useEffect, useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { useBoard } from '../store/boardStore';

const STEPS = [
  {
    title: 'This is your board',
    body: 'Scroll to zoom, drag empty space to pan. Drop images right here, or press T to start typing.',
    pos: { left: 90, top: 130 },
  },
  {
    title: 'Connect the story',
    body: 'Hover an element to reveal its edge ports. Drag from a port to another element to link them.',
    pos: { left: 90, top: 230 },
  },
  {
    title: 'Tune every property',
    body: 'Select anything to edit its crop, texture, motion and more in this panel on the right.',
    pos: { right: 330, top: 160 },
  },
  {
    title: 'Play it back',
    body: 'Switch to Preview to watch the camera move through your story — then export it as an MP4 film.',
    pos: { right: 220, top: 66 },
  },
];

export function CoachMarks({ onDone }: { onDone?: () => void }) {
  const step = useBoard((s) => s.onboardingStep);
  const setStep = useBoard((s) => s.setOnboardingStep);
  if (step < 0 || step >= STEPS.length) return null;
  const finish = () => { setStep(-1); onDone?.(); };
  const s = STEPS[step];
  return (
    <div className="coach" style={{ ...s.pos, left: (s.pos as any).left, right: (s.pos as any).right }}>
      <button className="coach-close" onClick={finish}><X size={12} /></button>
      <div className="coach-step">Guide · {step + 1} of {STEPS.length}</div>
      <h4>{s.title}</h4>
      <p>{s.body}</p>
      <div className="coach-actions">
        <button className="btn primary" onClick={() => (step === STEPS.length - 1 ? finish() : setStep(step + 1))}>
          {step === STEPS.length - 1 ? 'Start creating' : 'Next'} <ArrowRight size={12} />
        </button>
        <button className="btn" onClick={finish}>Skip</button>
      </div>
    </div>
  );
}

export function useFirstRun() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  useEffect(() => {
    try {
      const seen = localStorage.getItem('boardify:onboarded');
      if (!seen) setShowOnboarding(true);
    } catch { /* private mode */ }
  }, []);
  const complete = () => {
    try { localStorage.setItem('boardify:onboarded', '1'); } catch { /* noop */ }
    setShowOnboarding(false);
  };
  return { showOnboarding, complete };
}
