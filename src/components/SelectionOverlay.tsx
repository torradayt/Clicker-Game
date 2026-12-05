import React, { useMemo } from 'react';
import { useBoard } from '../store/boardStore';
import type { BoardElement } from '../types';
import { elementCorners } from '../lib/geom';

/* ============================================================
   Selection frame with resize + rotate handles, drawn in
   world space so it follows rotation exactly.
   ============================================================ */

interface Props {
  interaction: unknown;
  setInteraction: (i: unknown) => void;
  selectedElementIds: string[];
  onStartResize: (handle: string, e: React.PointerEvent) => void;
  onStartRotate: (e: React.PointerEvent) => void;
}

export function SelectionOverlay({ selectedElementIds, onStartResize, onStartRotate }: Props) {
  const project = useBoard((s) => s.project);
  const view = useBoard((s) => s.view);
  // Fingers need much bigger grabbable handles than a mouse does. Handles are
  // sized in world units (so they stay constant on screen), which means the
  // floor must be expressed per input type — at 20% zoom a 9px handle is a
  // 45-unit world square and still vanishes into an 8px tap target.
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const handlePx = coarse ? 18 : 9;
  const rotatePx = coarse ? 20 : 12;
  const rotateGapPx = coarse ? 34 : 26;
  const els = useMemo(
    () => project.elements.filter((e) => selectedElementIds.includes(e.id) && !e.hidden),
    [project.elements, selectedElementIds],
  );

  if (!els.length) return null;

  if (els.length === 1) {
    const el = els[0];
    const w = el.width, h = el.height;
    const handleSeat = (coarse ? 9 : 5) / view.zoom;
    // On a phone the selection is often a few dozen screen pixels wide. Eight
    // handles then overlap each other and bury the artwork, so touch devices
    // get corners only once the element is too small to seat 8 targets.
    const screenW = w * view.zoom, screenH = h * view.zoom;
    const cornersOnly = coarse && (screenW < 132 || screenH < 132);
    const all: { id: string; x: number; y: number; cursor: string }[] = [
      { id: 'nw', x: 0, y: 0, cursor: 'nwse-resize' },
      { id: 'n', x: w / 2, y: 0, cursor: 'ns-resize' },
      { id: 'ne', x: w, y: 0, cursor: 'nesw-resize' },
      { id: 'e', x: w, y: h / 2, cursor: 'ew-resize' },
      { id: 'se', x: w, y: h, cursor: 'nwse-resize' },
      { id: 's', x: w / 2, y: h, cursor: 'ns-resize' },
      { id: 'sw', x: 0, y: h, cursor: 'nesw-resize' },
      { id: 'w', x: 0, y: h / 2, cursor: 'ew-resize' },
    ];
    const hs = cornersOnly ? all.filter((x) => x.id.length === 2) : all;
    if (el.locked) {
      return (
        <div className="sel-frame" style={{ left: el.x, top: el.y, width: w, height: h, transform: `rotate(${el.rotation}deg)`, transformOrigin: 'center' }}>
          <div className="sel-box" style={{ borderStyle: 'dashed', borderColor: 'rgba(33,30,24,0.5)' }} />
        </div>
      );
    }
    return (
      <div
        className="sel-frame"
        style={{
          left: el.x, top: el.y, width: w, height: h,
          transform: `rotate(${el.rotation}deg)`,
          transformOrigin: 'center',
        }}
      >
        <div className="sel-box" style={{ inset: 0 }} />
        <div
          className="rot-stem"
          style={{ left: '50%', top: -26 / view.zoom, height: 26 / view.zoom, transform: 'translateX(-50%)' }}
        />
        <div
          className="sel-handle rot"
          style={{ left: '50%', top: -rotateGapPx / view.zoom, width: rotatePx / view.zoom, height: rotatePx / view.zoom, marginLeft: -rotatePx / 2 / view.zoom, marginTop: -rotatePx / 2 / view.zoom, cursor: 'grab' }}
          onPointerDown={(e) => { e.stopPropagation(); onStartRotate(e); }}
          title="Rotate (Shift snaps 15°)"
        />
        {hs.map((hd) => (
          <div
            key={hd.id}
            className="sel-handle"
            style={{
              left: hd.x, top: hd.y, cursor: hd.cursor,
              width: handlePx / view.zoom, height: handlePx / view.zoom,
              marginLeft: -handleSeat, marginTop: -handleSeat,
            }}
            onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onStartResize(hd.id, e); }}
          />
        ))}
        <SizeBadge el={el} zoom={view.zoom} />
      </div>
    );
  }

  // multi selection
  const all = els.flatMap((e) => elementCorners(e));
  const minX = Math.min(...all.map((p) => p.x)), minY = Math.min(...all.map((p) => p.y));
  const maxX = Math.max(...all.map((p) => p.x)), maxY = Math.max(...all.map((p) => p.y));
  return (
    <div className="sel-multi-outline" style={{ left: minX, top: minY, width: maxX - minX, height: maxY - minY }}>
      <span style={{
        position: 'absolute', left: '50%', top: -22 / view.zoom, transform: 'translateX(-50%)',
        background: 'var(--coral)', color: '#fff', fontSize: 9.5 / view.zoom, padding: `${2 / view.zoom}px ${7 / view.zoom}px`,
        borderRadius: 4 / view.zoom, fontWeight: 700, whiteSpace: 'nowrap',
      }}>
        {els.length} selected
      </span>
    </div>
  );
}

function SizeBadge({ el, zoom }: { el: BoardElement; zoom: number }) {
  return (
    <span
      style={{
        position: 'absolute', left: '50%', bottom: -24 / zoom, transform: 'translateX(-50%)',
        background: 'rgba(33,30,24,0.82)', color: '#f6f1e6', fontFamily: 'var(--font-mono)',
        fontSize: Math.max(8, 9 / zoom), padding: `${2 / zoom}px ${6 / zoom}px`, borderRadius: 3 / zoom,
        whiteSpace: 'nowrap', pointerEvents: 'none',
      }}
    >
      {Math.round(el.width)} × {Math.round(el.height)}
    </span>
  );
}
