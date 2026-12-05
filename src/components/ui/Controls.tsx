import React, { useEffect, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { SWATCHES } from '../../lib/color';

/* ---------------- toggle ---------------- */

export function Toggle({ on, onChange, accent, small, disabled }: { on: boolean; onChange: (v: boolean) => void; accent?: boolean; small?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={`toggle ${on ? 'on' : ''} ${accent ? 'accent' : ''} ${small ? 'sm' : ''}`}
      style={disabled ? { opacity: 0.4, pointerEvents: 'none' } : undefined}
      onClick={(e) => { e.stopPropagation(); onChange(!on); }}
    />
  );
}

export function ToggleRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <div className="field-row">
        <span className="field-label">{label}</span>
        {children}
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

/* ---------------- segmented ---------------- */

export function Segmented<T extends string | number>({
  value, options, onChange, dark,
}: {
  value: T;
  options: { value: T; label?: string; icon?: React.ReactNode; tip?: string }[];
  onChange: (v: T) => void;
  dark?: boolean;
}) {
  return (
    <div className={`segmented ${dark ? 'dark' : ''}`}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className={o.value === value ? 'active' : ''}
          onClick={() => onChange(o.value)}
          title={o.tip}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- number fields ---------------- */

export function NumberField({ label, value, onChange, step = 1, min = -99999, max = 99999, suffix }: {
  label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; suffix?: string;
}) {
  const [draft, setDraft] = useState(String(Math.round(value * 100) / 100));
  useEffect(() => { setDraft(String(Math.round(value * 100) / 100)); }, [value]);
  const commit = (raw: string) => {
    const n = parseFloat(raw.replace(',', '.'));
    if (!Number.isNaN(n)) onChange(Math.max(min, Math.min(max, n)));
    else setDraft(String(Math.round(value * 100) / 100));
  };
  return (
    <div className="num-wrap">
      <input
        className="num-input"
        value={draft}
        inputMode="decimal"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { commit((e.target as HTMLInputElement).value); (e.target as HTMLInputElement).blur(); }
          if (e.key === 'ArrowUp') { e.preventDefault(); onChange(value + step); }
          if (e.key === 'ArrowDown') { e.preventDefault(); onChange(value - step); }
        }}
        onFocus={(e) => e.target.select()}
      />
      <span className="num-label">{label}</span>
      {suffix && <span className="num-label" style={{ marginTop: -2 }}>{suffix}</span>}
    </div>
  );
}

/* ---------------- color ---------------- */

export function ColorField({ label, value, onChange, swatches = SWATCHES, compact }: {
  label?: string; value: string; onChange: (v: string) => void; swatches?: string[]; compact?: boolean;
}) {
  const [draft, setDraft] = useState(value.replace('#', ''));
  useEffect(() => { setDraft(value.replace('#', '')); }, [value]);
  const normalized = value.startsWith('#') ? value : `#${value}`;
  return (
    <div className="field">
      {label && <span className="field-label">{label}</span>}
      <div className="color-row">
        <label className="color-chip" style={{ background: normalized }} title="Pick a color">
          <input type="color" value={normalized.length === 7 ? normalized : '#000000'} onChange={(e) => onChange(e.target.value)} />
        </label>
        <input
          className="hex-input"
          value={draft}
          maxLength={7}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const v = draft.startsWith('#') ? draft : `#${draft}`;
            if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v);
            else setDraft(value.replace('#', ''));
          }}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        />
      </div>
      {!compact && (
        <div className="swatch-grid">
          {swatches.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch ${c.toLowerCase() === normalized.toLowerCase() ? 'active' : ''}`}
              style={{ background: c }}
              title={c}
              onClick={() => onChange(c)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- select ---------------- */

export function SelectField({ label, value, options, onChange }: {
  label?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="field">
      {label && <span className="field-label">{label}</span>}
      <select className="select-input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

/* ---------------- collapsible section ---------------- */

export function Section({
  title, children, defaultOpen = true, badge, right, id,
}: {
  title: string; children: React.ReactNode; defaultOpen?: boolean; badge?: string | number; right?: React.ReactNode; id?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`section ${open ? '' : 'collapsed'}`} id={id}>
      <button type="button" className="section-head" onClick={() => setOpen(!open)}>
        <span className="section-title">{title}</span>
        {badge !== undefined && badge !== null && <span className="section-badge">{badge}</span>}
        {right && <span onClick={(e) => e.stopPropagation()}>{right}</span>}
        <ChevronDown size={13} className="section-toggle" />
      </button>
      {open && <div className="section-body">{children}</div>}
    </div>
  );
}

/* ---------------- misc ---------------- */

export function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" className="field-row" style={{ cursor: 'pointer' }} onClick={() => onChange(!checked)}>
      <span className="field-label">{label}</span>
      <span
        style={{
          width: 17, height: 17, borderRadius: 5, border: '1.5px solid var(--line-strong)',
          display: 'grid', placeItems: 'center',
          background: checked ? 'var(--ink)' : 'transparent',
          borderColor: checked ? 'var(--ink)' : 'var(--line-strong)',
          color: 'var(--card)', transition: 'all .15s',
        }}
      >
        {checked && <Check size={11} strokeWidth={3} />}
      </span>
    </button>
  );
}

export function Divider() { return <div className="divider v" />; }
