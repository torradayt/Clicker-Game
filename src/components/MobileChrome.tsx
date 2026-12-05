import React from 'react';
import {
  MousePointer2, Hand, ImagePlus, Type, Heading1 as HeadingIcon,
  Shapes as ShapesIcon, Sticker, Spline, Eraser, X, ChevronLeft,
  Copy, Trash2, Lock, Unlock, SlidersHorizontal, ArrowUpToLine, ArrowDownToLine,
  MoreHorizontal, PlusSquare,
} from 'lucide-react';
import { useBoard } from '../store/boardStore';
import type { Tool } from '../types';

/* ============================================================
   Mobile editing chrome.

   BottomToolDock  — thumb-reachable tool rail + primary actions.
   InspectorSheet  — the desktop inspector, as a draggable sheet.
   ============================================================ */

const TOOLS: { id: Tool; icon: React.ReactNode; label: string }[] = [
  { id: 'select', icon: <MousePointer2 size={19} />, label: 'Select' },
  { id: 'hand', icon: <Hand size={19} />, label: 'Pan' },
  { id: 'image', icon: <ImagePlus size={19} />, label: 'Image' },
  { id: 'text', icon: <Type size={19} />, label: 'Text' },
  { id: 'heading', icon: <HeadingIcon size={19} />, label: 'Title' },
  { id: 'shape', icon: <ShapesIcon size={19} />, label: 'Shapes' },
  { id: 'connect', icon: <Spline size={19} />, label: 'Connect' },
  { id: 'sticker', icon: <Sticker size={19} />, label: 'Stickers' },
  { id: 'eraser', icon: <Eraser size={19} />, label: 'Erase' },
];

export function BottomToolDock({ hidden }: { hidden: boolean }) {
  const tool = useBoard((s) => s.tool);
  const setTool = useBoard((s) => s.setTool);
  const additive = useBoard((s) => s.additiveSelect);
  const [more, setMore] = React.useState(false);

  const pick = (t: Tool) => {
    const s = useBoard.getState();
    setMore(false);
    if (t === 'shape') { s.setModal('shape'); return; }
    if (t === 'sticker') { s.setModal('sticker'); return; }
    if (t === 'image') { s.setModal('image-url'); return; }
    setTool(t);
  };

  // The five most-used tools stay on the rail; the rest live one tap away,
  // which keeps every target thumb-sized even on a 320px phone.
  const primary = TOOLS.slice(0, 5);
  const overflow = TOOLS.slice(5);
  const overflowActive = overflow.some((t) => t.id === tool);

  return (
    <div className={`mobile-dock ${hidden ? 'hidden' : ''}`} role="toolbar" aria-label="Tools">
      {more && (
        <div className="mobile-more" role="menu" aria-label="More tools">
          {overflow.map((t) => (
            <button
              key={t.id}
              className={`mobile-more-item ${tool === t.id ? 'active' : ''}`}
              onClick={() => pick(t.id)}
              role="menuitem"
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
          <button
            className={`mobile-more-item ${additive ? 'active' : ''}`}
            onClick={() => useBoard.getState().setAdditiveSelect(!additive)}
            role="menuitemcheckbox"
            aria-checked={additive}
          >
            <PlusSquare size={19} />
            <span>Multi-select</span>
          </button>
        </div>
      )}
      <div className="mobile-dock-scroll">
        {primary.map((t) => (
          <button
            key={t.id}
            className={`mobile-tool ${tool === t.id ? 'active' : ''}`}
            onClick={() => pick(t.id)}
            aria-label={t.label}
            aria-pressed={tool === t.id}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
        <button
          className={`mobile-tool mobile-more-btn ${overflowActive ? 'active' : ''}`}
          onClick={() => setMore((v) => !v)}
          aria-label="More tools"
          aria-expanded={more}
        >
          <MoreHorizontal size={19} />
          <span>More</span>
        </button>
      </div>
    </div>
  );
}

/* Floating bar that appears above the dock while something is selected.
   It keeps the canvas visible — the full inspector is one tap away. */
export function SelectionBar({ onEdit }: { onEdit: () => void }) {
  const selection = useBoard((s) => s.selection);
  const elements = useBoard((s) => s.project.elements);
  const additive = useBoard((s) => s.additiveSelect);
  const count = selection.elementIds.length + selection.connectionIds.length;
  if (!count) return null;

  const els = elements.filter((e) => selection.elementIds.includes(e.id));
  const allLocked = els.length > 0 && els.every((e) => e.locked);
  const label = count > 1 ? `${count} selected` : els[0]?.name ?? 'Link';

  return (
    <div className="selection-bar" role="toolbar" aria-label="Selection actions">
      <span className="selection-label">{label}</span>
      <div className="selection-actions">
        <button
          className={`icon-btn ${additive ? 'on' : ''}`}
          onClick={() => useBoard.getState().setAdditiveSelect(!additive)}
          aria-label="Add to selection"
          aria-pressed={additive}
          title="Add to selection"
        >
          <PlusSquare size={17} />
        </button>
        <button className="icon-btn" onClick={onEdit} aria-label="Properties"><SlidersHorizontal size={17} /></button>
        <button className="icon-btn" onClick={() => useBoard.getState().duplicateSelection()} aria-label="Duplicate"><Copy size={17} /></button>
        <button className="icon-btn" onClick={() => useBoard.getState().toggleLock()} aria-label="Lock"><>{allLocked ? <Lock size={17} /> : <Unlock size={17} />}</></button>
        <button className="icon-btn" onClick={() => useBoard.getState().bringToFront()} aria-label="Bring to front"><ArrowUpToLine size={17} /></button>
        <button className="icon-btn" onClick={() => useBoard.getState().sendToBack()} aria-label="Send to back"><ArrowDownToLine size={17} /></button>
        <button className="icon-btn danger" onClick={() => useBoard.getState().removeSelection()} aria-label="Delete"><Trash2 size={17} /></button>
      </div>
    </div>
  );
}

export function InspectorSheet({ hidden, onClose }: { hidden: boolean; onClose: () => void }) {
  const selection = useBoard((s) => s.selection);
  const hasSelection = selection.elementIds.length > 0 || selection.connectionIds.length > 0;
  const dragging = React.useRef(false);

  return (
    <div
      className={`sheet-backdrop ${hidden || !hasSelection ? 'closed' : ''}`}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="mobile-sheet" role="dialog" aria-label="Element properties">
        <div
          className="sheet-grip"
          onPointerDown={(e) => {
            if (dragging.current) return;
            dragging.current = true;
            const sheet = (e.currentTarget as HTMLElement).parentElement as HTMLElement;
            const startY = e.clientY;
            sheet.style.transition = 'none';
            const move = (ev: PointerEvent) => {
              const dy = Math.max(0, ev.clientY - startY);
              sheet.style.transform = `translateY(${dy}px)`;
            };
            const up = (ev: PointerEvent) => {
              dragging.current = false;
              window.removeEventListener('pointermove', move);
              window.removeEventListener('pointerup', up);
              window.removeEventListener('pointercancel', up);
              const dy = Math.max(0, ev.clientY - startY);
              sheet.style.transition = '';
              sheet.style.transform = '';
              if (dy > 110) onClose();
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
          }}
        >
          <span />
        </div>
        <div className="sheet-head">
          <button className="icon-btn sm" onClick={onClose} aria-label="Close properties">
            <ChevronLeft size={16} />
          </button>
          <span className="sheet-title">Properties</span>
          <button className="icon-btn sm" onClick={onClose} aria-label="Done">
            <X size={15} />
          </button>
        </div>
        <div className="sheet-body">
          {/* Desktop inspector reused verbatim so both layouts stay in sync */}
          <InspectorInline />
        </div>
      </div>
    </div>
  );
}

/* Lazy import avoids a circular module graph (Inspector → store → …). */
function InspectorInline() {
  const [Node, setNode] = React.useState<null | React.ComponentType<{ hidden: boolean }>>(null);
  React.useEffect(() => {
    let alive = true;
    void import('../panels/Inspector').then((m) => {
      if (alive) setNode(() => m.Inspector);
    });
    return () => { alive = false; };
  }, []);
  if (!Node) {
    return <div style={{ padding: 18, color: 'var(--muted)', fontSize: 12 }}>Loading properties…</div>;
  }
  return <Node hidden={false} />;
}
