/* ============================================================
   Generated demo collages. Abstract editorial "photos" drawn
   with canvas so the starter board needs zero network assets.
   ============================================================ */

import { mulberry32 } from '../lib/rng';

function mk(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount = 0.08, seed = 5) {
  const img = ctx.getImageData(0, 0, w, h);
  const rnd = mulberry32(seed);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 255 * amount;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

/** Sun-bleached coastline with a paper sun and layered hills. */
export function artCoast(): string {
  const w = 900, h = 1120;
  const { c, ctx } = mk(w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#f2c9a4');
  sky.addColorStop(0.55, '#ebac8e');
  sky.addColorStop(1, '#e6baa3');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // sun
  ctx.fillStyle = '#f7e3bb';
  ctx.beginPath(); ctx.arc(w * 0.62, h * 0.3, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(247,227,187,0.4)';
  ctx.beginPath(); ctx.arc(w * 0.62, h * 0.3, 180, 0, Math.PI * 2); ctx.fill();
  // sea
  const sea = ctx.createLinearGradient(0, h * 0.55, 0, h);
  sea.addColorStop(0, '#43807c');
  sea.addColorStop(1, '#1f4a49');
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.58, w, h * 0.42);
  // wave highlights
  const rnd = mulberry32(9);
  for (let i = 0; i < 220; i++) {
    const y = h * 0.6 + rnd() * h * 0.4;
    const len = 10 + rnd() * 70;
    ctx.fillStyle = `rgba(224,238,226,${0.05 + rnd() * 0.16})`;
    ctx.fillRect(rnd() * w, y, len, 1.4 + rnd() * 1.6);
  }
  // cliffs
  ctx.fillStyle = '#5c4a36';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.7);
  ctx.lineTo(w * 0.2, h * 0.63);
  ctx.lineTo(w * 0.34, h * 0.7);
  ctx.lineTo(w * 0.3, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a6247';
  ctx.beginPath();
  ctx.moveTo(w, h * 0.74);
  ctx.lineTo(w * 0.78, h * 0.66);
  ctx.lineTo(w * 0.63, h * 0.74);
  ctx.lineTo(w * 0.7, h);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  // foam line
  ctx.strokeStyle = 'rgba(247,241,226,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 12) {
    ctx.lineTo(x, h * 0.72 + Math.sin(x * 0.03) * 8);
  }
  ctx.stroke();
  grain(ctx, w, h, 0.1, 11);
  return c.toDataURL('image/jpeg', 0.85);
}

/** Dusk skyline with halftone sun and tower silhouettes. */
export function artCity(): string {
  const w = 820, h = 1040;
  const { c, ctx } = mk(w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#3a4d72');
  sky.addColorStop(0.45, '#9c7f9e');
  sky.addColorStop(0.75, '#e3957c');
  sky.addColorStop(1, '#f0c39c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // sun disc with cut lines
  ctx.fillStyle = '#f6d9a8';
  ctx.beginPath(); ctx.arc(w * 0.5, h * 0.58, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a4d72';
  for (let i = 0; i < 7; i++) ctx.fillRect(w * 0.5 - 160, h * 0.58 + i * 24, 320, 6 + i);
  // buildings
  const rnd = mulberry32(21);
  ctx.fillStyle = '#221e26';
  let x = 0;
  while (x < w) {
    const bw = 40 + rnd() * 90;
    const bh = 100 + rnd() * 320;
    ctx.fillRect(x, h - bh, bw, bh);
    // windows
    ctx.fillStyle = 'rgba(247,217,168,0.55)';
    for (let wy = h - bh + 16; wy < h - 20; wy += 26) {
      for (let wx = x + 8; wx < x + bw - 8; wx += 18) {
        if (rnd() > 0.55) ctx.fillRect(wx, wy, 5, 7);
      }
    }
    ctx.fillStyle = '#221e26';
    x += bw + 3;
  }
  grain(ctx, w, h, 0.09, 22);
  return c.toDataURL('image/jpeg', 0.85);
}

/** Botanical silhouette plate. */
export function artBotanical(): string {
  const w = 760, h = 980;
  const { c, ctx } = mk(w, h);
  ctx.fillStyle = '#efe6d2';
  ctx.fillRect(0, 0, w, h);
  const rnd = mulberry32(33);
  ctx.strokeStyle = '#2f4a3a';
  ctx.fillStyle = '#43634c';
  const cx = w / 2, base = h * 0.92;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, base);
  ctx.quadraticCurveTo(cx - 20, h * 0.55, cx + 6, h * 0.16);
  ctx.stroke();
  for (let i = 0; i < 22; i++) {
    const t = i / 22;
    const y = base - t * h * 0.76;
    const side = i % 2 === 0 ? 1 : -1;
    const len = (1 - t) * 120 + 34;
    ctx.save();
    ctx.translate(cx + side * 4, y);
    ctx.rotate(side * (0.5 + rnd() * 0.4));
    ctx.beginPath();
    ctx.ellipse(side * len * 0.5, 0, len * 0.5, 16 + rnd() * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // flowers
  ctx.fillStyle = '#c46a4a';
  for (let i = 0; i < 6; i++) {
    const fx = cx + (rnd() - 0.5) * 300, fy = h * 0.16 + rnd() * 150;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 14, fy + Math.sin(a) * 14, 11, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8c56a';
    ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c46a4a';
  }
  grain(ctx, w, h, 0.07, 31);
  return c.toDataURL('image/jpeg', 0.85);
}

/** Portrait-ish abstract: drapery folds. */
export function artDrape(): string {
  const w = 780, h = 1000;
  const { c, ctx } = mk(w, h);
  ctx.fillStyle = '#7a3a35';
  ctx.fillRect(0, 0, w, h);
  const rnd = mulberry32(44);
  for (let i = 0; i < 26; i++) {
    const x = (i / 26) * w;
    const g = ctx.createLinearGradient(x, 0, x + w * 0.12, h);
    const tone = ['#93463c', '#6a2f2c', '#a8584a', '#5a2626'][i % 4];
    g.addColorStop(0, tone);
    g.addColorStop(0.5, i % 2 ? '#7d3833' : '#8f4139');
    g.addColorStop(1, tone);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 40, 0);
    ctx.quadraticCurveTo(x + Math.sin(i) * 60 + 20, h * 0.5, x - 10 + rnd() * 30, h);
    ctx.lineTo(x + w * 0.11 + rnd() * 20, h);
    ctx.quadraticCurveTo(x + w * 0.13 + Math.cos(i) * 50, h * 0.5, x + w * 0.1, 0);
    ctx.closePath();
    ctx.fill();
  }
  // soft light
  const light = ctx.createRadialGradient(w * 0.35, h * 0.28, 20, w * 0.35, h * 0.28, w * 0.8);
  light.addColorStop(0, 'rgba(255,235,200,0.5)');
  light.addColorStop(1, 'rgba(255,235,200,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 0.12, 41);
  return c.toDataURL('image/jpeg', 0.85);
}

/** Vinyl / record texture circle. */
export function artVinyl(): string {
  const s = 720;
  const { c, ctx } = mk(s, s);
  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = '#1a1714';
  ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2 - 6, 0, Math.PI * 2); ctx.fill();
  for (let r = 40; r < s / 2 - 8; r += 4) {
    ctx.strokeStyle = `rgba(255,255,255,${0.02 + (r % 12 === 0 ? 0.06 : 0.015)})`;
    ctx.beginPath(); ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#d9663f';
  ctx.beginPath(); ctx.arc(s / 2, s / 2, 112, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f1e3c8';
  ctx.beginPath(); ctx.arc(s / 2, s / 2, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a1714';
  ctx.beginPath(); ctx.arc(s / 2, s / 2, 7, 0, Math.PI * 2); ctx.fill();
  return c.toDataURL('image/png');
}

/** Torn ticket artwork. */
export function artTicket(): string {
  const w = 860, h = 440;
  const { c, ctx } = mk(w, h);
  ctx.fillStyle = '#efe1c4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#c9542f';
  ctx.fillRect(0, 0, w, 78);
  ctx.fillStyle = '#efe1c4';
  ctx.font = '700 42px "Space Mono", monospace';
  ctx.fillText('ADMIT ONE  ·  NO. 0216', 40, 54);
  ctx.fillStyle = '#2d2a22';
  ctx.font = '400 34px "Instrument Serif", Georgia, serif';
  ctx.fillText('A story in four frames', 40, 160);
  ctx.font = '400 22px "Space Mono", monospace';
  ctx.fillStyle = '#6b6353';
  ctx.fillText('BOARDIFY  ·  MOTION COLLAGE', 40, 200);
  // perforation
  ctx.setLineDash([10, 9]);
  ctx.strokeStyle = '#b9a98a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(40, 300); ctx.lineTo(w - 40, 300); ctx.stroke();
  ctx.setLineDash([]);
  // barcode
  const rnd = mulberry32(55);
  ctx.fillStyle = '#2d2a22';
  let x = 40;
  while (x < 420) {
    const bw = 2 + rnd() * 7;
    if (rnd() > 0.35) ctx.fillRect(x, 330, bw, 66);
    x += bw + 2 + rnd() * 5;
  }
  ctx.font = '400 20px "Space Mono", monospace';
  ctx.fillText('004 — 27', 620, 380);
  grain(ctx, w, h, 0.08, 51);
  return c.toDataURL('image/jpeg', 0.88);
}
