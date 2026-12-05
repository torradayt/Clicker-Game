import React from 'react';
import {
  MousePointer2, Hand, ImagePlus, Type, Shapes as ShapesIcon,
  Spline, Sticker, Heading1, Eraser,
} from 'lucide-react';
import { useBoard } from '../store/boardStore';
import type { Tool } from '../types';

const TOOLS: { id: Tool; icon: React.ReactNode; label: string; key: string }[] = [
  { id: 'select', icon: <MousePointer2 size={18} />, label: 'Select', key: 'V' },
  { id: 'hand', icon: <Hand size={18} />, label: 'Pan canvas', key: 'H' },
  { id: 'image', icon: <ImagePlus size={18} />, label: 'Add image', key: 'I' },
  { id: 'text', icon: <Type size={18} />, label: 'Text', key: 'T' },
  { id: 'heading', icon: <Heading1 size={18} />, label: 'Heading', key: 'Y' },
  { id: 'shape', icon: <ShapesIcon size={18} />, label: 'Shapes', key: 'S' },
  { id: 'connect', icon: <Spline size={18} />, label: 'Connect elements', key: 'C' },
  { id: 'sticker', icon: <Sticker size={18} />, label: 'Stickers & doodles', key: 'K' },
  { id: 'eraser', icon: <Eraser size={18} />, label: 'Eraser', key: 'E' },
];

export function Toolbar({ hidden }: { hidden: boolean }) {
  const tool = useBoard((s) => s.tool);
  const setTool = useBoard((s) => s.setTool);

  const onPick = (t: Tool) => {
    const state = useBoard.getState();
    if (t === 'shape') { state.setModal('shape'); return; }
    if (t === 'sticker') { state.setModal('sticker'); return; }
    if (t === 'image') { state.setModal('image-url'); return; }
    setTool(t);
  };

  return (
    <div className={`toolbar ${hidden ? 'hidden' : ''}`}>
      {TOOLS.map((t, i) => (
        <React.Fragment key={t.id}>
          <button
            className={`tool-btn tip ${tool === t.id ? 'active' : ''}`}
            data-tip={`${t.label}  ·  ${t.key}`}
            onClick={() => onPick(t.id)}
          >
            {t.icon}
            <span className="tool-badge">{t.key}</span>
          </button>
          {(i === 1 || i === 4 || i === 7) && <div className="tool-sep" />}
        </React.Fragment>
      ))}
    </div>
  );
}
