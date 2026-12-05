import React, { useMemo } from 'react';
import { useBoard } from '../store/boardStore';
import type { BoardElement, Connection } from '../types';
import { connectionCurve, portPoint } from '../lib/geom';
import { rgba } from '../lib/color';

/* ============================================================
   Connections — SVG overlay of bezier links between ports,
   with editable style, labels, arrowheads and animations.
   ============================================================ */

export function ConnectionsLayer({ layer }: { layer: 'back' | 'front' }) {
  const project = useBoard((s) => s.project);
  const selection = useBoard((s) => s.selection);
  const hover = useBoard((s) => s.hoverElementId);
  const view = useBoard((s) => s.view);
  const tool = useBoard((s) => s.tool);

  const byId = useMemo(() => new Map(project.elements.map((e) => [e.id, e])), [project.elements]);
  const conns = project.connections.filter((c) => (layer === 'back' ? c.z === 'back' : c.z !== 'back'));

  if (!conns.length) return null;

  // Bound the SVG to the connected elements so we never create a giant surface.
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of conns) {
    const a = byId.get(c.from.elementId), b = byId.get(c.to.elementId);
    if (!a || !b) continue;
    for (const e of [a, b]) {
      minX = Math.min(minX, e.x - e.width / 2);
      minY = Math.min(minY, e.y - e.height / 2);
      maxX = Math.max(maxX, e.x + e.width * 1.5);
      maxY = Math.max(maxY, e.y + e.height * 1.5);
    }
  }
  if (!Number.isFinite(minX)) return null;
  const pad = 600;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;
  const w = maxX - minX, h = maxY - minY;

  const selected = new Set(selection.connectionIds);

  return (
    <svg
      className={`connections-svg ${layer === 'front' ? 'front' : ''}`}
      style={{ left: minX, top: minY, width: w, height: h, zIndex: layer === 'front' ? 8 : 1 }}
      viewBox={`${minX} ${minY} ${w} ${h}`}
      preserveAspectRatio="none"
    >
      <defs>
        <filter id="conn-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.4" floodColor="#211e18" floodOpacity="0.25" />
        </filter>
      </defs>
      {conns.map((conn) => {
        const from = byId.get(conn.from.elementId);
        const to = byId.get(conn.to.elementId);
        if (!from || !to || from.hidden || to.hidden) return null;
        return (
          <ConnectionPath
            key={conn.id}
            conn={conn}
            from={from}
            to={to}
            selected={selected.has(conn.id)}
            dimmed={!!hover && hover !== from.id && hover !== to.id}
            zoom={view.zoom}
            connectMode={tool === 'connect'}
          />
        );
      })}
    </svg>
  );
}

function ConnectionPath({ conn, from, to, selected, dimmed, zoom, connectMode }: {
  conn: Connection; from: BoardElement; to: BoardElement; selected: boolean; dimmed: boolean; zoom: number; connectMode: boolean;
}) {
  const p0 = portPoint(from, conn.from.port);
  const p1 = portPoint(to, conn.to.port);
  const { c1, c2 } = connectionCurve(p0, conn.from.port, p1, conn.to.port, conn.line, conn.bow);
  const d = `M${p0.x},${p0.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${p1.x},${p1.y}`;
  const w = conn.width;

  const dash = conn.dash === 'dashed' ? `${w * 4.2} ${w * 2.6}` : conn.dash === 'dotted' ? `${w * 0.1} ${w * 2.4}` : conn.dash === 'dashdot' ? `${w * 5} ${w * 2} ${w * 1.1} ${w * 2}` : undefined;

  const startMarker = arrowMarker(conn.arrowStart);
  const endMarker = arrowMarker(conn.arrowEnd);
  const startAng = Math.atan2(p0.y - c1.y, p0.x - c1.x);
  const endAng = Math.atan2(p1.y - c2.y, p1.x - c2.x);

  const midT = 0.5;
  const mt = 1 - midT;
  const mid = {
    x: mt ** 3 * p0.x + 3 * mt * mt * midT * c1.x + 3 * mt * midT * midT * c2.x + midT ** 3 * p1.x,
    y: mt ** 3 * p0.y + 3 * mt * mt * midT * c1.y + 3 * mt * midT * midT * c2.y + midT ** 3 * p1.y,
  };

  return (
    <g
      className={`conn-group ${selected ? 'conn-selected' : ''}`}
      style={{ opacity: dimmed ? 0.32 : 1, transition: 'opacity .2s' }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        const state = useBoard.getState();
        if (e.shiftKey) state.toggleSelect(conn.id, 'connection');
        else state.select([], [conn.id]);
      }}
    >
      <path d={d} className="conn-hit" stroke="transparent" strokeWidth={Math.max(16, w * 3)} />
      {selected && (
        <path d={d} fill="none" stroke="rgba(222,81,39,0.28)" strokeWidth={w + 8 / zoom} strokeLinecap="round" />
      )}
      <path
        d={d}
        className={`conn-line ${conn.anim === 'flow' ? 'conn-anim-flow' : conn.anim === 'pulse' ? 'conn-anim-pulse' : conn.anim === 'dash' ? 'conn-anim-dash' : ''}`}
        stroke={conn.color}
        strokeOpacity={conn.opacity}
        strokeWidth={w}
        strokeLinecap="round"
        strokeDasharray={dash}
        filter="url(#conn-soft)"
      />
      <Arrow end={conn.arrowStart} tip={p0} ang={startAng} color={conn.color} opacity={conn.opacity} w={w} />
      <Arrow end={conn.arrowEnd} tip={p1} ang={endAng} color={conn.color} opacity={conn.opacity} w={w} />
      {conn.label && (
        <g>
          <rect
            x={mid.x - (conn.label.length * Math.max(11, w * 5.2) * 0.52) / 2 - 6}
            y={mid.y - Math.max(11, w * 5.2) * 0.82}
            width={conn.label.length * Math.max(11, w * 5.2) * 0.52 + 12}
            height={Math.max(11, w * 5.2) * 1.64}
            rx={Math.max(11, w * 5.2) * 0.4}
            className="conn-label-bg"
          />
          <text
            x={mid.x} y={mid.y}
            textAnchor="middle"
            dominantBaseline="central"
            className="conn-label"
            fontSize={Math.max(11, w * 5.2)}
            fill={conn.color}
            opacity={conn.opacity}
          >
            {conn.label}
          </text>
        </g>
      )}
      {connectMode && selected && (
        <circle cx={mid.x} cy={mid.y} r={6 / zoom} fill="var(--coral)" stroke="#fff" strokeWidth={2 / zoom} />
      )}
    </g>
  );
}

function Arrow({ end, tip, ang, color, opacity, w }: {
  end: Connection['arrowEnd']; tip: { x: number; y: number }; ang: number; color: string; opacity: number; w: number;
}) {
  const size = Math.max(8, w * 3.6);
  if (end === 'none') return null;
  if (end === 'arrow') {
    const p1 = { x: tip.x - Math.cos(ang - 0.42) * size, y: tip.y - Math.sin(ang - 0.42) * size };
    const p2 = { x: tip.x - Math.cos(ang + 0.42) * size, y: tip.y - Math.sin(ang + 0.42) * size };
    return <path d={`M${tip.x},${tip.y} L${p1.x},${p1.y} L${p2.x},${p2.y} Z`} fill={color} opacity={opacity} />;
  }
  if (end === 'open') {
    const p1 = { x: tip.x - Math.cos(ang - 0.5) * size, y: tip.y - Math.sin(ang - 0.5) * size };
    const p2 = { x: tip.x - Math.cos(ang + 0.5) * size, y: tip.y - Math.sin(ang + 0.5) * size };
    return <path d={`M${p1.x},${p1.y} L${tip.x},${tip.y} L${p2.x},${p2.y}`} fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
  }
  if (end === 'dot') return <circle cx={tip.x} cy={tip.y} r={size * 0.3} fill={color} opacity={opacity} />;
  if (end === 'bar') {
    const p1 = { x: tip.x - Math.cos(ang + Math.PI / 2) * size * 0.7, y: tip.y - Math.sin(ang + Math.PI / 2) * size * 0.7 };
    const p2 = { x: tip.x - Math.cos(ang - Math.PI / 2) * size * 0.7, y: tip.y - Math.sin(ang - Math.PI / 2) * size * 0.7 };
    return <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={color} strokeOpacity={opacity} strokeWidth={w} strokeLinecap="round" />;
  }
  return null;
}

function arrowMarker(end: Connection['arrowEnd']) {
  return end;
}

/* Connection mid-point helper reused by the inspector. */
export function connectionMidpoint(conn: Connection, project: { elements: BoardElement[] }) {
  const from = project.elements.find((e) => e.id === conn.from.elementId);
  const to = project.elements.find((e) => e.id === conn.to.elementId);
  if (!from || !to) return null;
  const p0 = portPoint(from, conn.from.port);
  const p1 = portPoint(to, conn.to.port);
  const { c1, c2 } = connectionCurve(p0, conn.from.port, p1, conn.to.port, conn.line, conn.bow);
  const t = 0.5, mt = 0.5;
  return {
    x: mt ** 3 * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t ** 3 * p1.x,
    y: mt ** 3 * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t ** 3 * p1.y,
  };
}

void rgba;
