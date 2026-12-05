import React, { useEffect, useRef } from 'react';
import { X, Keyboard } from 'lucide-react';
import { useBoard } from '../store/boardStore';

const GROUPS: { title: string; rows: [string, string[]][] }[] = [
  {
    title: 'Canvas',
    rows: [
      ['Zoom in / out', ['⌘', 'scroll']],
      ['Pan canvas', ['Space', 'drag']],
      ['Pan canvas', ['H']],
      ['Zoom to fit', ['⇧', '1']],
      ['Reset zoom', ['⌘', '0']],
      ['Toggle grid', ['G']],
      ['Toggle snap', ['⇧', 'G']],
    ],
  },
  {
    title: 'Elements',
    rows: [
      ['Select tool', ['V']],
      ['Add text', ['T']],
      ['Add heading', ['Y']],
      ['Add image', ['I']],
      ['Shapes library', ['S']],
      ['Stickers', ['K']],
      ['Connect mode', ['C']],
      ['Eraser', ['E']],
      ['Duplicate', ['⌘', 'D']],
      ['Delete', ['⌫']],
      ['Group', ['⌘', 'G']],
      ['Ungroup', ['⇧', '⌘', 'G']],
      ['Bring to front', ['⌘', ']']],
      ['Send to back', ['⌘', '[']],
      ['Lock / unlock', ['⌘', 'L']],
      ['Select all', ['⌘', 'A']],
    ],
  },
  {
    title: 'Story',
    rows: [
      ['Enter preview', ['P']],
      ['Exit preview', ['Esc']],
      ['Play / pause', ['Space']],
      ['Next shot', ['→']],
      ['Previous shot', ['←']],
      ['Restart film', ['R']],
      ['Export', ['⌘', 'E']],
    ],
  },
  {
    title: 'Project',
    rows: [
      ['Save now', ['⌘', 'S']],
      ['Undo', ['⌘', 'Z']],
      ['Redo', ['⇧', '⌘', 'Z']],
      ['Shortcuts', ['⌘', '/']],
    ],
  },
];

export function ShortcutsModal() {
  // modal keyboard contract: Escape closes, focus stays inside
  const backdropRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setModal(null); }
      if (e.key === 'Tab' && backdropRef.current) {
        const items = [...backdropRef.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((n) => !n.hasAttribute('disabled') && n.offsetParent !== null);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const setModal = useBoard((s) => s.setModal);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setModal(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setModal]);

  return (
    <div className="modal-backdrop" ref={backdropRef} onPointerDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
      <div className="modal">
        <div className="modal-head">
          <div className="mt">
            <div className="modal-eyebrow"><Keyboard size={11} style={{ verticalAlign: -1 }} /> Reference</div>
            <h2 className="modal-title">Keyboard shortcuts</h2>
            <p className="modal-sub">Built for speed — most flows never need the toolbar.</p>
          </div>
          <button className="icon-btn" onClick={() => setModal(null)}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="shortcut-cols">
            {GROUPS.map((g) => (
              <div key={g.title} style={{ breakInside: 'avoid', marginBottom: 10 }}>
                <div className="modal-section-title">{g.title}</div>
                {g.rows.map(([label, keys]) => (
                  <div className="shortcut-row" key={label + keys.join('')}>
                    <span>{label}</span>
                    <span className="shortcut-keys">
                      {keys.map((k) => <span key={k} className="kbd">{k}</span>)}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="modal-foot">
          <span className="field-hint">Tip: hold <span className="kbd">Shift</span> while rotating to snap to 15°.</span>
          <div style={{ flex: 1 }} />
          <button className="btn ink" onClick={() => setModal(null)}>Got it</button>
        </div>
      </div>
    </div>
  );
}
