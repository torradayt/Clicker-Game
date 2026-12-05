import React, { useCallback, useEffect, useRef, useState } from 'react';

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  /** called once when a drag ends, useful for history grouping */
  onCommit?: (v: number) => void;
  label?: string;
  display?: (v: number) => string;
  accent?: boolean;
  disabled?: boolean;
}

export function Slider({ value, min, max, step = 0.01, onChange, onCommit, label, display, accent, disabled }: SliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const latest = useRef(value);
  latest.current = value;

  const clampV = useCallback((v: number) => {
    const snapped = Math.round((v - min) / step) * step + min;
    const clamped = Math.max(min, Math.min(max, snapped));
    return Math.round(clamped * 10000) / 10000;
  }, [min, max, step]);

  const setFromEvent = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const v = clampV(min + ratio * (max - min));
    onChange(v);
    latest.current = v;
  }, [clampV, min, max, onChange]);

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => setFromEvent(e.clientX);
    const up = () => {
      setDragging(false);
      onCommit?.(latest.current);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dragging, setFromEvent, onCommit]);

  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div className="field">
      {(label || display) && (
        <div className="field-row">
          {label && <span className="field-label">{label}</span>}
          {display && <span className="field-value">{display(value)}</span>}
        </div>
      )}
      <div
        className={`slider ${dragging ? 'dragging' : ''} ${accent ? 'accent' : ''}`}
        ref={trackRef}
        role="slider"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
        tabIndex={disabled ? -1 : 0}
        style={disabled ? { opacity: 0.4, pointerEvents: 'none' } : undefined}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          setDragging(true);
          setFromEvent(e.clientX);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); onChange(clampV(value + step * 2)); onCommit?.(clampV(value + step * 2)); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); onChange(clampV(value - step * 2)); onCommit?.(clampV(value - step * 2)); }
        }}
      >
        <div className="slider-track">
          <div className="slider-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="slider-knob" style={{ left: `${pct}%` }} />
      </div>
    </div>
  );
}

export function formatPct(v: number) { return `${Math.round(v * 100)}%`; }
export function formatDeg(v: number) { return `${Math.round(v)}°`; }
export function formatPx(v: number) { return `${Math.round(v)}px`; }
export function formatX(v: number) { return `${v.toFixed(2)}×`; }
