import React, { useEffect, useRef, useState } from 'react';
import { X, Plus, Trash2, FolderOpen, Clock, LayoutGrid } from 'lucide-react';
import type { SaveSummary } from '../types';
import { listProjects, deleteProject, loadProject } from '../lib/storage';
import { useBoard } from '../store/boardStore';
import { createDefaultProject } from '../lib/defaults';
import { buildDemoBoard } from '../demo/demoBoard';

export function ProjectsModal() {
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
  const [items, setItems] = useState<SaveSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState<string | null>(null);

  const refresh = () => {
    listProjects().then((r) => { setItems(r); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(refresh, []);

  const open = async (id: string) => {
    const p = await loadProject(id);
    if (!p) return;
    useBoard.getState().setProject(p);
    setModal(null);
    useBoard.getState().pushToast(`Opened “${p.name}”`, 'success');
  };

  const currentId = useBoard((s) => s.project.id);

  return (
    <div className="modal-backdrop" ref={backdropRef} onPointerDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
      <div className="modal wide">
        <div className="modal-head">
          <div className="mt">
            <div className="modal-eyebrow">Your studio</div>
            <h2 className="modal-title">Saved boards</h2>
            <p className="modal-sub">Everything is stored locally in this browser — your work never leaves the device.</p>
          </div>
          <button className="icon-btn" onClick={() => setModal(null)}><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="project-grid">
            <button
              className="new-tile"
              onClick={() => {
                useBoard.getState().setProject(createDefaultProject());
                setModal(null);
                useBoard.getState().pushToast('New blank board', 'success');
              }}
            >
              <Plus size={20} />
              New blank board
            </button>
            <button
              className="new-tile"
              onClick={() => {
                useBoard.getState().setProject(buildDemoBoard());
                setModal(null);
                useBoard.getState().pushToast('Demo board loaded', 'success');
              }}
            >
              <LayoutGrid size={20} />
              Load demo story
            </button>
            {loading && <div style={{ padding: 20, color: 'var(--muted)', fontSize: 12 }}>Loading boards…</div>}
            {!loading && items.length === 0 && (
              <div className="new-tile" style={{ borderStyle: 'solid', borderColor: 'var(--line)', cursor: 'default', color: 'var(--faint)', fontSize: 11 }}>
                <Clock size={18} /> No boards saved yet
              </div>
            )}
            {items.map((p) => (
              <div key={p.id} className={`project-tile ${p.id === currentId ? 'current' : ''}`}>
                <button
                  className="project-thumb"
                  style={p.thumbnail ? { backgroundImage: `url(${p.thumbnail})` } : undefined}
                  onClick={() => open(p.id)}
                  title={`Open ${p.name}`}
                >
                  {!p.thumbnail && <span className="pt-empty">{(p.name || 'B').slice(0, 1)}</span>}
                </button>
                <div className="project-tile-meta" onClick={() => open(p.id)} style={{ cursor: 'pointer' }}>
                  <h4>{p.name}</h4>
                  <p>
                    <span>{p.count} items</span>
                    <span>{new Date(p.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                  </p>
                </div>
                <button
                  className="project-del"
                  title="Delete board"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm === p.id) {
                      deleteProject(p.id).then(refresh);
                      setConfirm(null);
                    } else {
                      setConfirm(p.id);
                      window.setTimeout(() => setConfirm((c) => (c === p.id ? null : c)), 2400);
                    }
                  }}
                >
                  <Trash2 size={11} />
                </button>
                {confirm === p.id && (
                  <span style={{ position: 'absolute', inset: 'auto 6px 46px 6px', background: 'var(--danger)', color: '#fff', fontSize: 9, padding: '3px 6px', borderRadius: 5, textAlign: 'center', fontWeight: 700 }}>
                    click again to delete
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="modal-foot">
          <span className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <FolderOpen size={12} /> {items.length} board{items.length === 1 ? '' : 's'} · autosaved every few seconds
          </span>
          <div style={{ flex: 1 }} />
          <button className="btn ghost" onClick={() => setModal(null)}>Close</button>
        </div>
      </div>
    </div>
  );
}
