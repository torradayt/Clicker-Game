import React from 'react';
import { Minus, Plus, Maximize, Grid3x3, Magnet, Ruler, AlignStartVertical } from 'lucide-react';
import { useBoard } from '../store/boardStore';

export function ZoomDock({ hidden }: { hidden: boolean }) {
  const view = useBoard((s) => s.view);
  const setView = useBoard((s) => s.setView);
  const zoomTo = useBoard((s) => s.zoomTo);

  const fitAll = () => {
    const els = useBoard.getState().project.elements.filter((e) => !e.hidden);
    if (!els.length) { setView({ x: 0, y: 0, zoom: 0.8 }); return; }
    useBoard.getState().frameBoard();
  };

  const pct = Math.round(view.zoom * 100);

  return (
    <div className={`zoom-dock ${hidden ? 'hidden' : ''}`}>
      <button className="icon-btn sm" onClick={() => zoomTo(view.zoom / 1.25)} title="Zoom out"><Minus size={14} /></button>
      <button className="zoom-value" onClick={() => zoomTo(1)} title="Reset zoom to 100%">{pct}%</button>
      <button className="icon-btn sm" onClick={() => zoomTo(view.zoom * 1.25)} title="Zoom in"><Plus size={14} /></button>
      <div className="divider" />
      <button className="icon-btn sm" onClick={fitAll} title="Zoom to fit"><Maximize size={14} /></button>
      <div className="divider" />
      <button className={`icon-btn sm tip up ${view.showGrid ? 'active' : ''}`} data-tip="Grid" onClick={() => setView({ showGrid: !view.showGrid })}><Grid3x3 size={14} /></button>
      <button className={`icon-btn sm tip up ${view.snap ? 'active' : ''}`} data-tip="Snap to grid" onClick={() => setView({ snap: !view.snap })}><Magnet size={14} /></button>
      <button className={`icon-btn sm tip up ${view.guides ? 'active' : ''}`} data-tip="Alignment guides" onClick={() => setView({ guides: !view.guides })}><AlignStartVertical size={14} /></button>
      <button className={`icon-btn sm tip up ${view.rulers ? 'active' : ''}`} data-tip="Rulers" onClick={() => setView({ rulers: !view.rulers })}><Ruler size={14} /></button>
    </div>
  );
}
