import React, { useEffect, useRef, useState } from 'react';
import {
  Undo2, Redo2, Download, Play, PencilRuler, FolderOpen, HelpCircle,
  Keyboard, Save, Check, Loader2, Sparkles, LayoutGrid, ChevronDown, Film, MoreHorizontal,
} from 'lucide-react';
import { useBoard, undo, redo } from '../store/boardStore';
import { useViewport } from '../hooks/useViewport';
import { Button, IconButton } from './ui/Button';

export function TopBar({ onSaveNow, onOpenProjects, onOpenShortcuts }: {
  onSaveNow: () => void;
  onOpenProjects: () => void;
  onOpenShortcuts: () => void;
}) {
  const project = useBoard((s) => s.project);
  const saveStatus = useBoard((s) => s.saveStatus);
  const mode = useBoard((s) => s.canvasMode);
  const undoLen = useBoard((s) => s.undoStack.length);
  const redoLen = useBoard((s) => s.redoStack.length);
  const renameProject = useBoard((s) => s.renameProject);
  const setMode = useBoard((s) => s.setMode);
  const setModal = useBoard((s) => s.setModal);
  const [nameDraft, setNameDraft] = useState(project.name);
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ x: 3, w: 92 });
  const compact = useViewport().compact;
  const [menuOpen, setMenuOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!moreRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [menuOpen]);

  useEffect(() => { setNameDraft(project.name); }, [project.name]);

  useEffect(() => {
    const el = modeRef.current?.querySelector('button.active') as HTMLElement | null;
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
  }, [mode, project.name]);

  const startPreview = () => {
    const state = useBoard.getState();
    const hasElements = state.project.elements.length > 0;
    if (!hasElements) { state.pushToast('Add something to the board first', 'warn'); return; }
    setMode('preview');
  };

  return (
    <div className={`topbar ${mode === 'preview' ? 'in-preview' : ''}`}>
      <div className="logo" title={compact ? project.name.replace(/\.md$/, '') : undefined}>
        <div className="logo-mark">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M5 19V5h6.6c2.5 0 4 1.2 4 3.2 0 1.4-.8 2.3-2 2.8 1.6.4 2.6 1.5 2.6 3.2 0 2-1.6 3.2-4.2 3.2H9v1.6H5Z" fill="#f6f1e6" />
          </svg>
        </div>
        <div className="logo-text">
          <span className="logo-name">Boardify</span>
          <span className="logo-sub">Motion Collage Studio</span>
        </div>
      </div>

      <div className="divider" />

      <div className="project-block">
        <div className="project-meta">
          <input
            ref={inputRef}
            className="project-name-input"
            value={nameDraft}
            title="Rename board"
            onChange={(e) => setNameDraft(e.target.value)}
            onFocus={() => setEditing(true)}
            onBlur={() => { setEditing(false); if (nameDraft.trim() && nameDraft !== project.name) renameProject(nameDraft.trim()); else setNameDraft(project.name); }}
            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setNameDraft(project.name); (e.target as HTMLInputElement).blur(); } }}
            spellCheck={false}
          />
          <span className={`save-state ${saveStatus === 'saving' ? 'saving' : saveStatus === 'dirty' ? 'dirty' : ''}`}>
            <span className="save-dot" />
            {saveStatus === 'saving' ? 'Saving…' : saveStatus === 'dirty' ? 'Unsaved changes' : 'All changes saved'}
            <span style={{ opacity: 0.5 }}>· {project.elements.length} items</span>
          </span>
        </div>
      </div>

      <div className="spacer" />

      <div className="history-group">
        <IconButton size="sm" tip="Undo ⌘Z" tipSide="down" onClick={undo} data-disabled={undoLen === 0}><Undo2 size={15} /></IconButton>
        <IconButton size="sm" tip="Redo ⇧⌘Z" tipSide="down" onClick={redo} data-disabled={redoLen === 0}><Redo2 size={15} /></IconButton>
      </div>

      <div className="divider" />

      <div className="mode-switch" ref={modeRef}>
        <div className="pill" style={{ transform: `translateX(${pill.x - 3}px)`, width: pill.w }} />
        <button className={mode === 'editor' ? 'active' : ''} onClick={() => setMode('editor')}>
          <PencilRuler size={13} /> Editor
        </button>
        <button className={mode === 'preview' ? 'active' : ''} onClick={startPreview}>
          <Film size={13} /> Preview
        </button>
      </div>

      <div className="spacer" />

      <div className="topbar-secondary">
        <Button variant="ghost" tip="Boards library" tipSide="down" onClick={onOpenProjects} icon={<LayoutGrid size={14} />}>
          Boards
        </Button>
        <IconButton tip="Save now ⌘S" tipSide="down" onClick={onSaveNow}>
          {saveStatus === 'saving' ? <Loader2 size={16} className="spin" style={{ animation: 'spin 1s linear infinite' }} /> : saveStatus === 'saved' ? <Check size={16} /> : <Save size={16} />}
        </IconButton>
        <IconButton tip="Keyboard shortcuts ⌘/" tipSide="down" onClick={onOpenShortcuts}>
          <Keyboard size={16} />
        </IconButton>
        <div className="divider" />
      </div>

      <Button variant="coral" className="export-btn" onClick={() => setModal('export')} icon={<Download size={14} />} tip="Export MP4 video" tipSide="down">
        <span className="btn-label">Export</span>
      </Button>

      {compact && (
        <div className="topbar-more" ref={moreRef}>
          <IconButton tip="More" tipSide="down" onClick={() => setMenuOpen((v) => !v)}><MoreHorizontal size={17} /></IconButton>
          {menuOpen && (
            <div className="topbar-menu">
              <button onClick={() => { setMenuOpen(false); onOpenProjects(); }}>
                <LayoutGrid size={15} /> Boards
              </button>
              <button onClick={() => { setMenuOpen(false); onSaveNow(); }}>
                <Save size={15} /> Save now
              </button>
              <button onClick={() => { setMenuOpen(false); onOpenShortcuts(); }}>
                <Keyboard size={15} /> Shortcuts
              </button>
              <div className="menu-sep" />
              <button onClick={() => { setMenuOpen(false); undo(); }} disabled={undoLen === 0}>
                <Undo2 size={15} /> Undo
              </button>
              <button onClick={() => { setMenuOpen(false); redo(); }} disabled={redoLen === 0}>
                <Redo2 size={15} /> Redo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
