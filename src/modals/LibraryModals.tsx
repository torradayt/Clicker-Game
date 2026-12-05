import React, { useEffect, useMemo, useState } from 'react';
import { X, Search, Link2, ImagePlus } from 'lucide-react';
import { useBoard } from '../store/boardStore';
import { SHAPE_LIBRARY, shapePath } from '../lib/shapes';
import { STICKER_LIBRARY } from '../lib/stickers';
import { BUILTIN_IMAGES } from '../assets/images';
import { sampleImages } from '../demo/samples';
import { createShapeElement, createStickerElement, TEXTURE_LIBRARY } from '../lib/defaults';
import { importFiles, loadImage } from '../lib/images';
import { buildImageElement } from '../components/Board';
import { StickerGlyph } from '../panels/StickerPanel';
import { TextureSwatch } from '../panels/TextureControls';

function ModalShell({ children, onClose, wide, title, eyebrow, sub, footer }: {
  children: React.ReactNode; onClose: () => void; wide?: boolean;
  title: string; eyebrow: string; sub?: string; footer?: React.ReactNode;
}) {
  const backdropRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); return; }
      if (e.key === 'Tab' && backdropRef.current) {
        const items = [...backdropRef.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
          .filter((n) => !n.hasAttribute('disabled') && n.offsetParent !== null);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  return (
    <div className="modal-backdrop" ref={backdropRef} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${wide ? 'wide' : ''}`}>
        <div className="modal-head">
          <div className="mt">
            <div className="modal-eyebrow">{eyebrow}</div>
            <h2 className="modal-title">{title}</h2>
            {sub && <p className="modal-sub">{sub}</p>}
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ShapeModal() {

  const setModal = useBoard((s) => s.setModal);
  const addElement = useBoard((s) => s.addElement);
  const pushToast = useBoard((s) => s.pushToast);
  const [selected, setSelected] = useState('blob');

  const insert = (kind: string) => {
    const state = useBoard.getState();
    const view = state.view;
    const center = { x: (window.innerWidth / 2 - view.x) / view.zoom, y: (window.innerHeight / 2 - view.y) / view.zoom };
    const el = createShapeElement(kind as never);
    el.x = center.x - el.width / 2;
    el.y = center.y - el.height / 2;
    el.rotation = kind === 'star' || kind === 'burst' ? -6 : 0;
    addElement(el);
    setModal(null);
    pushToast(`Added ${kind}`, 'success');
  };

  return (
    <ModalShell
      onClose={() => setModal(null)}
      title="Shapes & marks"
      eyebrow="Add to board"
      sub="Hand-drawn forms with paper tooth. Click to place at the center of your view."
    >
      <div className="texture-modal-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(92px,1fr))' }}>
        {SHAPE_LIBRARY.map((sh) => {
          const d = shapePath(sh.kind, 54, 40, { wobble: 0.4 }, 9);
          return (
            <button
              key={sh.kind}
              className={`tex-tile ${selected === sh.kind ? 'active' : ''}`}
              onDoubleClick={() => insert(sh.kind)}
              onClick={() => setSelected(sh.kind)}
            >
              <span className="tex-img" style={{ display: 'grid', placeItems: 'center', background: 'var(--paper-2)', aspectRatio: '1.2' }}>
                <svg width="52" height="40" viewBox="0 0 54 40">
                  <path d={d.d} fill={d.isLine ? 'none' : 'var(--ink)'} stroke={d.isLine ? 'var(--ink)' : 'none'} strokeWidth={d.isLine ? 4 : 0} strokeLinecap="round" fillRule={d.fillRule} />
                </svg>
              </span>
              <span className="tex-name">{sh.name}</span>
            </button>
          );
        })}
      </div>
      <div className="modal-foot" style={{ border: 'none', padding: '16px 0 2px' }}>
        <span className="field-hint">Tip: double-click a shape to drop it in instantly.</span>
        <div style={{ flex: 1 }} />
        <button className="btn coral" onClick={() => insert(selected)}>Add {selected}</button>
      </div>
    </ModalShell>
  );
}

export function StickerModal() {
  const setModal = useBoard((s) => s.setModal);
  const addElement = useBoard((s) => s.addElement);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<'all' | 'symbols' | 'doodles' | 'nature' | 'objects' | 'type'>('all');

  const insert = (id: string) => {
    const state = useBoard.getState();
    const view = state.view;
    const center = { x: (window.innerWidth / 2 - view.x) / view.zoom, y: (window.innerHeight / 2 - view.y) / view.zoom };
    const el = createStickerElement(id, {});
    el.x = center.x - el.width / 2;
    el.y = center.y - el.height / 2;
    if (id === 'tape') el.sticker = { ...el.sticker!, color: '#e7d3a8', strokeWidth: 0 };
    addElement(el);
    setModal(null);
    state.pushToast('Sticker added', 'success');
  };

  const items = STICKER_LIBRARY.filter((s) => (group === 'all' || s.group === group) && s.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <ModalShell
      onClose={() => setModal(null)}
      title="Stickers & doodles"
      eyebrow="Decorations"
      sub="Markers, tapes, arrows and little illustrations. Click to place."
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
          <input className="text-input" style={{ paddingLeft: 30 }} placeholder="Search stickers…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="select-input" style={{ width: 130 }} value={group} onChange={(e) => setGroup(e.target.value as never)}>
          <option value="all">All groups</option>
          <option value="symbols">Symbols</option>
          <option value="doodles">Doodles</option>
          <option value="nature">Nature</option>
          <option value="objects">Objects</option>
          <option value="type">Type</option>
        </select>
      </div>
      <div className="texture-modal-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(74px,1fr))' }}>
        {items.map((s) => (
          <button key={s.id} className="tex-tile" onClick={() => insert(s.id)} title={s.name}>
            <span className="tex-img" style={{ display: 'grid', placeItems: 'center', aspectRatio: '1', background: 'var(--paper-2)', color: 'var(--ink)', padding: 12 }}>
              <StickerGlyph id={s.id} size={38} />
            </span>
            <span className="tex-name">{s.name}</span>
          </button>
        ))}
      </div>
    </ModalShell>
  );
}

export function ImageModal() {
  const setModal = useBoard((s) => s.setModal);
  const addElement = useBoard((s) => s.addElement);
  const pushToast = useBoard((s) => s.pushToast);
  const [url, setUrl] = useState('');
  const [over, setOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<'library' | 'url' | 'upload'>('library');
  const samples = useMemo(() => sampleImages(), []);
  const shots = useMemo(() => BUILTIN_IMAGES.map((b) => ({ id: b.id, name: b.name, src: b.make() })), []);

  const place = (src: string, w: number, h: number, name?: string) => {
    const state = useBoard.getState();
    const view = state.view;
    const center = { x: (window.innerWidth / 2 - view.x) / view.zoom, y: (window.innerHeight / 2 - view.y) / view.zoom };
    const el = buildImageElement(src, w, h, center.x, center.y);
    if (name) el.name = name;
    addElement(el);
    setModal(null);
    pushToast('Collage piece added', 'success');
  };

  const fromUrl = async () => {
    if (!url.trim()) return;
    setLoading(true);
    const res = await loadImage(url.trim());
    setLoading(false);
    if (!res) { pushToast('Could not load that image URL', 'warn'); return; }
    place(url.trim(), res.width, res.height, 'Imported');
  };

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setLoading(true);
    const imported = await importFiles(files);
    setLoading(false);
    if (!imported.length) { pushToast('No images found in that selection', 'warn'); return; }
    imported.forEach((img) => place(img.src, img.width, img.height));
    setModal(null);
    pushToast(`Added ${imported.length} image${imported.length > 1 ? 's' : ''}`, 'success');
  };

  return (
    <ModalShell
      onClose={() => setModal(null)}
      title="Add a collage piece"
      eyebrow="Images"
      wide
      sub="Upload from your device, paste a URL, or start from the built-in art library."
    >
      <div className="segmented" style={{ marginBottom: 16 }}>
        <button className={tab === 'library' ? 'active' : ''} onClick={() => setTab('library')}>Art library</button>
        <button className={tab === 'upload' ? 'active' : ''} onClick={() => setTab('upload')}>Upload</button>
        <button className={tab === 'url' ? 'active' : ''} onClick={() => setTab('url')}>Image URL</button>
      </div>

      {tab === 'library' && (
        <>
          <div className="modal-section-title">Ready to collage</div>
          <div className="texture-modal-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px,1fr))', marginBottom: 18 }}>
            {samples.map((s) => (
              <button key={s.id} className="tex-tile" onClick={() => place(s.src, s.w, s.h, s.name)}>
                <span className="tex-img" style={{ backgroundImage: `url(${s.src})`, aspectRatio: '1' }} />
                <span className="tex-name">{s.name}</span>
              </button>
            ))}
          </div>
          <div className="modal-section-title">Abstract plates</div>
          <div className="texture-modal-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px,1fr))' }}>
            {shots.map((s) => (
              <button key={s.id} className="tex-tile" onClick={() => place(s.src, 800, 900, s.name)}>
                <span className="tex-img" style={{ backgroundImage: `url(${s.src})`, aspectRatio: '1' }} />
                <span className="tex-name">{s.name}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {tab === 'upload' && (
        <label
          className={`url-drop ${over ? 'over' : ''}`}
          style={{ display: 'block', padding: '48px 20px', cursor: 'pointer' }}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}
        >
          <input type="file" accept="image/*" multiple hidden onChange={(e) => pick(e.target.files)} />
          <ImagePlus size={30} style={{ marginBottom: 10, color: 'var(--coral)' }} />
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>{loading ? 'Processing…' : 'Drop images here or click to browse'}</div>
          <div style={{ marginTop: 4 }}>JPG, PNG, WebP · large files are compressed automatically</div>
        </label>
      )}

      {tab === 'url' && (
        <div>
          <div className="modal-section-title">Paste an image URL</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Link2 size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input
                className="text-input"
                style={{ paddingLeft: 32, height: 38 }}
                placeholder="https://images.example.com/photo.jpg"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') fromUrl(); }}
                autoFocus
              />
            </div>
            <button className="btn coral" onClick={fromUrl} disabled={loading}>{loading ? 'Loading…' : 'Add image'}</button>
          </div>
          <p className="field-hint" style={{ marginTop: 10 }}>
            Remote images are fetched through Boardify's proxy so they can be cropped and rendered into your export.
          </p>
        </div>
      )}
    </ModalShell>
  );
}

export function TextureModal() {
  const setModal = useBoard((s) => s.setModal);
  const setBackground = useBoard((s) => s.setBackground);
  const bg = useBoard((s) => s.project.background);
  const [category, setCategory] = useState<'all' | 'paper' | 'fabric' | 'print' | 'grunge'>('all');
  const list = category === 'all' ? TEXTURE_LIBRARY : TEXTURE_LIBRARY.filter((t) => t.category === category);
  return (
    <ModalShell
      onClose={() => setModal(null)}
      title="Board textures"
      eyebrow="Canvas surface"
      sub="Pick a paper stock or fabric for the whole board."
      wide
      footer={<button className="btn ghost" onClick={() => setModal(null)}>Cancel</button>}
    >
      <div className="segmented" style={{ marginBottom: 14 }}>
        {(['all', 'paper', 'fabric', 'print', 'grunge'] as const).map((c) => (
          <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)} style={{ textTransform: 'capitalize' }}>{c}</button>
        ))}
      </div>
      <div className="texture-modal-grid">
        {list.map((t) => (
          <button
            key={t.id}
            className={`tex-tile ${bg.texture.id === t.id ? 'active' : ''}`}
            onClick={() => {
              setBackground({ ...bg, mode: 'texture', texture: { ...bg.texture, id: t.id, intensity: Math.max(0.4, bg.texture.intensity) } });
            }}
          >
            <span className="tex-img" style={{ overflow: 'hidden' }}><TextureSwatch id={t.id} size={0 as never} /></span>
            <span className="tex-name">{t.name}<span className="tex-cat">{t.category}</span></span>
          </button>
        ))}
      </div>
    </ModalShell>
  );
}
