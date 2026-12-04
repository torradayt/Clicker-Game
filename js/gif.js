// gif.js — encoder GIF89a próprio (paleta global + LZW)
// Sem dependências. Bom para pôsteres com poucas cores (posterizado).

class ByteBuffer {
  constructor() { this.bytes = []; }
  byte(b) { this.bytes.push(b & 255); }
  bytesPush(arr) { for (let i = 0; i < arr.length; i++) this.bytes.push(arr[i] & 255); }
  u16(v) { this.byte(v); this.byte(v >> 8); }
  str(s) { for (let i = 0; i < s.length; i++) this.byte(s.charCodeAt(i)); }
  out() { return new Uint8Array(this.bytes); }
}

/* ---------------- paleta: histograma ponderado + median cut ---------------- */

function buildPalette(frames, maxColors) {
  const hist = new Map();
  const stride = Math.max(1, Math.floor(frames.length / 16));
  for (let f = 0; f < frames.length; f += stride) {
    const d = frames[f].data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const key = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
      const e = hist.get(key);
      if (e) { e[0] += d[i]; e[1] += d[i + 1]; e[2] += d[i + 2]; e[3]++; }
      else hist.set(key, [d[i], d[i + 1], d[i + 2], 1]);
    }
  }
  let colors = [];
  for (const e of hist.values()) {
    colors.push({ r: e[0] / e[3], g: e[1] / e[3], b: e[2] / e[3], n: e[3] });
  }

  if (colors.length > maxColors) colors = medianCut(colors, maxColors);

  const out = colors.map((c) => [Math.round(c.r), Math.round(c.g), Math.round(c.b)]);
  // remove cores repetidas
  const seen = new Set();
  const uniq = [];
  for (const c of out) {
    const k = (c[0] << 16) | (c[1] << 8) | c[2];
    if (seen.has(k)) continue;
    seen.add(k);
    uniq.push(c);
  }
  if (!uniq.length) uniq.push([255, 255, 255]);
  return uniq;
}

function medianCut(colors, maxColors) {
  let boxes = [colors];
  while (boxes.length < maxColors) {
    let bi = -1, bestScore = -1;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.length < 2) continue;
      let rmin = 255, rmax = 0, gmin = 255, gmax = 0, bmin = 255, bmax = 0, pop = 0;
      for (const c of b) {
        if (c.r < rmin) rmin = c.r; if (c.r > rmax) rmax = c.r;
        if (c.g < gmin) gmin = c.g; if (c.g > gmax) gmax = c.g;
        if (c.b < bmin) bmin = c.b; if (c.b > bmax) bmax = c.b;
        pop += c.n;
      }
      const range = Math.max(rmax - rmin, gmax - gmin, bmax - bmin);
      const score = range * Math.sqrt(pop);
      if (score > bestScore) { bestScore = score; bi = i; }
    }
    if (bi < 0) break; // nada mais para dividir
    const box = boxes[bi];
    let rmin = 255, rmax = 0, gmin = 255, gmax = 0, bmin = 255, bmax = 0;
    for (const c of box) {
      if (c.r < rmin) rmin = c.r; if (c.r > rmax) rmax = c.r;
      if (c.g < gmin) gmin = c.g; if (c.g > gmax) gmax = c.g;
      if (c.b < bmin) bmin = c.b; if (c.b > bmax) bmax = c.b;
    }
    const dr = rmax - rmin, dg = gmax - gmin, db = bmax - bmin;
    const ch = dr >= dg && dr >= db ? 'r' : dg >= db ? 'g' : 'b';
    box.sort((a, b) => a[ch] - b[ch]);
    let total = 0;
    for (const c of box) total += c.n;
    let acc = 0, cut = 1;
    for (let i = 0; i < box.length - 1; i++) {
      acc += box[i].n;
      if (acc >= total / 2) { cut = i + 1; break; }
    }
    if (cut <= 0 || cut >= box.length) cut = Math.max(1, Math.floor(box.length / 2));
    boxes.splice(bi, 1, box.slice(0, cut), box.slice(cut));
  }
  return boxes.map((b) => {
    let r = 0, g = 0, bl = 0, n = 0;
    for (const c of b) { r += c.r * c.n; g += c.g * c.n; bl += c.b * c.n; n += c.n; }
    return { r: r / n, g: g / n, b: bl / n, n };
  });
}

/* ---------------- LZW ---------------- */

function lzwEncode(indices, minCodeSize, out) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map();

  let cur = 0;
  let bitBuf = 0;
  let bitCount = 0;
  const chunk = [];
  const flushChunk = () => {
    if (!chunk.length) return;
    out.byte(chunk.length);
    out.bytesPush(chunk);
    chunk.length = 0;
  };
  const writeCode = (code) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      chunk.push(bitBuf & 255);
      bitBuf >>= 8;
      bitCount -= 8;
      if (chunk.length === 255) flushChunk();
    }
  };

  out.byte(minCodeSize);
  writeCode(clearCode);

  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = prefix * 4096 + k; // prefix < 4096, k < 256 na prática
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
      continue;
    }
    writeCode(prefix);
    if (nextCode === 4096) {
      writeCode(clearCode);
      dict = new Map();
      codeSize = minCodeSize + 1;
      nextCode = eoiCode + 1;
    } else {
      dict.set(key, nextCode++);
      if (nextCode > 1 << codeSize && codeSize < 12) codeSize++;
    }
    prefix = k;
  }
  writeCode(prefix);
  writeCode(eoiCode);
  if (bitCount > 0) {
    chunk.push(bitBuf & 255);
    if (chunk.length === 255) flushChunk();
  }
  flushChunk();
  out.byte(0); // block terminator
}

/* ---------------- encoder ---------------- */

export class GifEncoder {
  constructor(width, height, { loop = 0 } = {}) {
    this.w = width;
    this.h = height;
    this.loop = loop;
    this.frames = [];
    this.palette = null;
    this.frameDelay = 8;
  }

  /** frame: ImageData (composite sobre branco antes de chamar) */
  addFrame(imageData, delayCs = 8) {
    this.frames.push(imageData);
    this.frameDelay = delayCs;
    if (delayCs !== undefined) this.delays = (this.delays || []).concat(delayCs);
  }

  build() {
    if (!this.frames.length) throw new Error('Nenhum frame');
    let pal = buildPalette(this.frames, 255);
    while (pal.length < 2) pal.push([255, 255, 255]);
    let bits = 1;
    while ((1 << bits) < pal.length) bits++;
    const tableSize = 1 << bits;
    while (pal.length < tableSize) pal.push([0, 0, 0]);
    this.palette = pal;

    const lookup = new Map();

    const out = new ByteBuffer();
    out.str('GIF89a');
    out.u16(this.w);
    out.u16(this.h);
    out.byte(0x80 | (bits - 1)); // tabela global
    out.byte(0); // background
    out.byte(0); // aspecto
    for (const c of pal) { out.byte(c[0]); out.byte(c[1]); out.byte(c[2]); }

    // loop (NETSCAPE)
    out.byte(0x21); out.byte(0xff); out.byte(0x0b);
    out.str('NETSCAPE2.0');
    out.byte(3); out.byte(1); out.u16(this.loop); out.byte(0);

    const ind = new Uint8Array(this.w * this.h);
    for (let f = 0; f < this.frames.length; f++) {
      const data = this.frames[f].data;
      // mapeia cores (com cache por cor quantizada)
      for (let i = 0, p = 0; i < ind.length; i++, p += 4) {
        const r = data[p], g = data[p + 1], b = data[p + 2], a = data[p + 3];
        if (a < 128) { ind[i] = 0; continue; }
        const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
        let idx = lookup.get(key);
        if (idx === undefined) {
          let best = 0, bestD = Infinity;
          for (let k = 0; k < tableSize; k++) {
            const c = pal[k];
            const d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
            if (d < bestD) { bestD = d; best = k; }
          }
          idx = best;
          lookup.set(key, idx);
        }
        ind[i] = idx;
      }

      const delay = (this.delays && this.delays[f]) ?? this.frameDelay;
      out.byte(0x21); out.byte(0xf9); out.byte(4);
      out.byte(0); // sem transparência
      out.u16(delay);
      out.byte(0);
      out.byte(0);

      out.byte(0x2c);
      out.u16(0); out.u16(0);
      out.u16(this.w); out.u16(this.h);
      out.byte(0);
      const minCode = Math.max(2, bits);
      lzwEncode(ind, minCode, out);
    }
    out.byte(0x3b);
    return new Blob([out.out()], { type: 'image/gif' });
  }
}


