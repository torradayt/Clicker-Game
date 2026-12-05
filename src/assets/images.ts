/* ============================================================
   Built-in collage artwork. Every piece is generated at runtime
   from deterministic noise + vector shapes, so the library works
   offline and is free of licensing constraints.
   ============================================================ */

import { mulberry32 } from '../lib/rng';

const cache = new Map<string, string>();

function canvasOf(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amt = 0.06, seed = 1) {
  const img = ctx.getImageData(0, 0, w, h);
  const rnd = mulberry32(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 255 * amt;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function blobs(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[], seed: number, count = 5, alpha = 0.9) {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const cx = rnd() * w, cy = rnd() * h;
    const r = Math.min(w, h) * (0.22 + rnd() * 0.45);
    if (rnd() > 0.5) {
      const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      g.addColorStop(0, colors[i % colors.length]);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = alpha * 0.8;
      ctx.beginPath();
      const pts = 7;
      for (let p = 0; p < pts; p++) {
        const a = (p / pts) * Math.PI * 2;
        const rr = r * (0.6 + rnd() * 0.5);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (p === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function stripes(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[], count: number) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect((i / count) * w, 0, w / count + 1, h);
  }
}

function scallop(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, rows: number, cols: number) {
  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.beginPath();
      ctx.arc((c + 0.5) * (w / cols), (r + 0.5) * (h / rows), Math.min(w / cols, h / rows) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function painted(name: string, w: number, h: number, seed: number, paint: (ctx: CanvasRenderingContext2D) => void): string {
  const key = `${name}|${w}|${h}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { c, ctx } = canvasOf(w, h);
  paint(ctx);
  grain(ctx, w, h, 0.05, seed);
  const url = c.toDataURL('image/jpeg', 0.86);
  cache.set(key, url);
  return url;
}

export const BUILTIN_IMAGES: { id: string; name: string; tag: string; make: () => string }[] = [
  {
    id: 'sun-arch', name: 'Sun Arch', tag: 'gradient',
    make: () => painted('sun-arch', 720, 940, 3, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 940);
      g.addColorStop(0, '#f0b478'); g.addColorStop(0.6, '#e2805e'); g.addColorStop(1, '#a84a43');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 940);
      ctx.fillStyle = '#f8e8c4';
      ctx.beginPath(); ctx.arc(360, 470, 190, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b4534a';
      for (let i = 0; i < 8; i++) ctx.fillRect(120, 470 + i * 26, 480, 8 + i * 1.6);
      ctx.fillStyle = 'rgba(255,240,214,0.5)';
      ctx.beginPath(); ctx.arc(360, 470, 250, 0, Math.PI * 2); ctx.fill();
    }),
  },
  {
    id: 'pool-tile', name: 'Pool Tile', tag: 'texture',
    make: () => painted('pool-tile', 800, 800, 4, (ctx) => {
      ctx.fillStyle = '#9cc4c2'; ctx.fillRect(0, 0, 800, 800);
      const rnd = mulberry32(7);
      for (let y = 0; y < 800; y += 80) {
        for (let x = 0; x < 800; x += 80) {
          ctx.fillStyle = `rgba(${90 + rnd() * 40},${160 + rnd() * 40},${165 + rnd() * 30},0.5)`;
          ctx.fillRect(x + 3, y + 3, 74, 74);
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < 800; x += 24) ctx.lineTo(x, 400 + Math.sin(x * 0.02) * 60);
      ctx.stroke();
    }),
  },
  {
    id: 'soft-folds', name: 'Soft Folds', tag: 'abstract',
    make: () => painted('soft-folds', 780, 1000, 8, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 780, 1000);
      g.addColorStop(0, '#e8cdb4'); g.addColorStop(1, '#b7907c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 780, 1000);
      const rnd = mulberry32(12);
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.moveTo((i / 18) * 780, 0);
        ctx.bezierCurveTo(200 + rnd() * 300, 300, 300 + rnd() * 300, 700, (i / 18) * 780 + 40, 1000);
        ctx.strokeStyle = `rgba(120,80,60,${0.05 + rnd() * 0.1})`;
        ctx.lineWidth = 2 + rnd() * 8;
        ctx.stroke();
      }
    }),
  },
  {
    id: 'citrus', name: 'Citrus Slice', tag: 'still life',
    make: () => painted('citrus', 760, 760, 13, (ctx) => {
      ctx.fillStyle = '#f2e6c8'; ctx.fillRect(0, 0, 760, 760);
      ctx.fillStyle = '#e08a3c';
      ctx.beginPath(); ctx.arc(380, 380, 300, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f6d492';
      ctx.beginPath(); ctx.arc(380, 380, 258, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e89a45';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(380, 380);
        ctx.arc(380, 380, 240, a, a + 0.32);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#f8e8c6';
      ctx.beginPath(); ctx.arc(380, 380, 34, 0, Math.PI * 2); ctx.fill();
    }),
  },
  {
    id: 'meadow', name: 'Meadow Band', tag: 'landscape',
    make: () => painted('meadow', 960, 640, 17, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 640);
      g.addColorStop(0, '#dfe8d8'); g.addColorStop(0.5, '#a9bfa0'); g.addColorStop(1, '#6f8963');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 640);
      ctx.fillStyle = '#f6ecd0';
      ctx.beginPath(); ctx.arc(740, 150, 80, 0, Math.PI * 2); ctx.fill();
      for (let layer = 0; layer < 4; layer++) {
        ctx.fillStyle = `rgba(${70 - layer * 8},${110 - layer * 10},${70 - layer * 6},0.9)`;
        ctx.beginPath();
        ctx.moveTo(0, 640);
        for (let x = 0; x <= 960; x += 24) {
          ctx.lineTo(x, 300 + layer * 70 + Math.sin(x * 0.012 + layer) * (40 - layer * 6));
        }
        ctx.lineTo(960, 640); ctx.closePath(); ctx.fill();
      }
      const rnd = mulberry32(19);
      for (let i = 0; i < 300; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(247,231,190,0.7)' : 'rgba(214,120,90,0.5)';
        ctx.fillRect(rnd() * 960, 380 + rnd() * 250, 2 + rnd() * 3, 2 + rnd() * 3);
      }
    }),
  },
  {
    id: 'riso-blue', name: 'Riso Wash', tag: 'print',
    make: () => painted('riso-blue', 820, 1000, 23, (ctx) => {
      ctx.fillStyle = '#e9e6d8'; ctx.fillRect(0, 0, 820, 1000);
      blobs(ctx, 820, 1000, ['#2f6f86', '#4a8fa0', '#1f4e63'], 27, 7, 0.7);
      const rnd = mulberry32(29);
      ctx.fillStyle = 'rgba(28,52,68,0.25)';
      for (let y = 0; y < 1000; y += 6) {
        for (let x = 0; x < 820; x += 6) {
          if (rnd() > 0.62) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    }),
  },
  {
    id: 'linen-flat', name: 'Linen', tag: 'texture',
    make: () => painted('linen-flat', 800, 800, 31, (ctx) => {
      ctx.fillStyle = '#e3d6c1'; ctx.fillRect(0, 0, 800, 800);
      for (let y = 0; y < 800; y += 5) {
        ctx.strokeStyle = (y % 10 === 0) ? 'rgba(160,145,120,0.25)' : 'rgba(200,188,164,0.2)';
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(800, y); ctx.stroke();
      }
      for (let x = 0; x < 800; x += 5) {
        ctx.strokeStyle = (x % 10 === 0) ? 'rgba(160,145,120,0.18)' : 'rgba(210,198,176,0.14)';
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 800); ctx.stroke();
      }
    }),
  },
  {
    id: 'dusk-hill', name: 'Dusk Hill', tag: 'landscape',
    make: () => painted('dusk-hill', 900, 1000, 37, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 1000);
      g.addColorStop(0, '#3e3c58'); g.addColorStop(0.42, '#7a5e7a'); g.addColorStop(0.68, '#cf8a76'); g.addColorStop(1, '#1e1b24');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 1000);
      ctx.fillStyle = '#f3d9b0';
      ctx.beginPath(); ctx.arc(450, 600, 108, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#26222c';
      ctx.beginPath();
      ctx.moveTo(0, 1000); ctx.quadraticCurveTo(300, 700, 900, 1000); ctx.closePath(); ctx.fill();
      const rnd = mulberry32(41);
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = `rgba(247,236,210,${0.2 + rnd() * 0.5})`;
        ctx.fillRect(rnd() * 900, rnd() * 520, 1.6, 1.6);
      }
    }),
  },
  {
    id: 'stripes-arch', name: 'Striped Arch', tag: 'graphic',
    make: () => painted('stripes-arch', 760, 1000, 43, (ctx) => {
      ctx.fillStyle = '#f0e2c8'; ctx.fillRect(0, 0, 760, 1000);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(100, 1000); ctx.lineTo(100, 420);
      ctx.quadraticCurveTo(100, 160, 380, 160);
      ctx.quadraticCurveTo(660, 160, 660, 420);
      ctx.lineTo(660, 1000); ctx.closePath();
      ctx.clip();
      stripes(ctx, 760, 1000, ['#d9613c', '#e8a34a', '#2d5c5a', '#8f3f46'], 14);
      ctx.restore();
      ctx.strokeStyle = 'rgba(45,32,22,0.25)'; ctx.lineWidth = 3;
      ctx.strokeRect(100, 160, 560, 840);
    }),
  },
  {
    id: 'blue-hour', name: 'Blue Hour', tag: 'mood',
    make: () => painted('blue-hour', 780, 1000, 47, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 1000);
      g.addColorStop(0, '#1a2738'); g.addColorStop(0.55, '#2c4157'); g.addColorStop(1, '#10161f');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 780, 1000);
      const rnd = mulberry32(53);
      for (let i = 0; i < 8; i++) {
        const x = rnd() * 780, w = 40 + rnd() * 90, h = 200 + rnd() * 500;
        ctx.fillStyle = 'rgba(10,15,22,0.7)';
        ctx.fillRect(x, 1000 - h, w, h);
        ctx.fillStyle = 'rgba(247,210,150,0.5)';
        for (let wy = 1000 - h + 24; wy < 970; wy += 32) {
          for (let wx = x + 8; wx < x + w - 8; wx += 18) if (rnd() > 0.6) ctx.fillRect(wx, wy, 5, 8);
        }
      }
      ctx.fillStyle = 'rgba(243,217,176,0.9)';
      ctx.beginPath(); ctx.arc(600, 200, 54, 0, Math.PI * 2); ctx.fill();
    }),
  },
  {
    id: 'paste-quote', name: 'Paste Quote', tag: 'type',
    make: () => painted('paste-quote', 900, 620, 59, (ctx) => {
      ctx.fillStyle = '#201c17'; ctx.fillRect(0, 0, 900, 620);
      ctx.fillStyle = '#f4e9d2';
      ctx.font = 'italic 400 128px "Instrument Serif", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('make it', 450, 230);
      ctx.fillText('by hand', 450, 370);
      ctx.font = '400 34px "Space Mono", monospace';
      ctx.fillStyle = '#e09a5c';
      ctx.fillText('— studio no. 4', 450, 470);
    }),
  },
  {
    id: 'cork-board', name: 'Cork Board', tag: 'texture',
    make: () => painted('cork-board', 800, 800, 61, (ctx) => {
      ctx.fillStyle = '#d9bf98'; ctx.fillRect(0, 0, 800, 800);
      const rnd = mulberry32(67);
      for (let i = 0; i < 2400; i++) {
        ctx.fillStyle = `rgba(${140 + rnd() * 60},${110 + rnd() * 50},${70 + rnd() * 40},${0.15 + rnd() * 0.4})`;
        const s = 2 + rnd() * 6;
        ctx.beginPath(); ctx.ellipse(rnd() * 800, rnd() * 800, s, s * (0.3 + rnd()), rnd() * 3, 0, Math.PI * 2); ctx.fill();
      }
    }),
  },
];

export function builtinImage(id: string): { src: string; width: number; height: number } | null {
  const item = BUILTIN_IMAGES.find((b) => b.id === id);
  if (!item) return null;
  const src = item.make();
  const img = document.createElement('img');
  img.src = src;
  return { src, width: img.width || 800, height: img.height || 800 };
}
