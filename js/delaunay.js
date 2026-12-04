// delaunay.js — triangulação de Delaunay (Bowyer–Watson) com adjacência,
// relaxamento de Lloyd e geração de pontos para malha low poly.

function circumcircle(ax, ay, bx, by, cx, cy) {
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(d) < 1e-12) return null;
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
  const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
  return [ux, uy, (ax - ux) ** 2 + (ay - uy) ** 2];
}

/**
 * @param {Float64Array} px
 * @param {Float64Array} py
 * @param {number} n
 * @param {{maxEdge?:number}} opts
 * @returns {{tris:Int32Array, neighbors:Int32Array[][] }}
 */
export function triangulate(px, py, n, opts = {}) {
  const empty = { tris: new Int32Array(0), neighbors: [] };
  if (n < 3) return empty;
  const maxEdge = opts.maxEdge ?? Infinity;

  // espaço extra para o super-triângulo
  const X = new Float64Array(n + 3);
  const Y = new Float64Array(n + 3);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    X[i] = px[i]; Y[i] = py[i];
    if (px[i] < minX) minX = px[i];
    if (px[i] > maxX) maxX = px[i];
    if (py[i] < minY) minY = py[i];
    if (py[i] > maxY) maxY = py[i];
  }
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const dmax = Math.max(maxX - minX || 1, maxY - minY || 1);
  X[n] = midX - 20 * dmax; Y[n] = midY - dmax;
  X[n + 1] = midX; Y[n + 1] = midY + 20 * dmax;
  X[n + 2] = midX + 20 * dmax; Y[n + 2] = midY - dmax;

  let cap = Math.max(128, n * 3);
  let ta = new Int32Array(cap), tb = new Int32Array(cap), tc = new Int32Array(cap);
  let tcx = new Float64Array(cap), tcy = new Float64Array(cap), tr2 = new Float64Array(cap);
  let alive = new Uint8Array(cap);
  let tcount = 0;

  const grow = () => {
    cap *= 2;
    const g = (arr, T) => { const x = new T(cap); x.set(arr); return x; };
    ta = g(ta, Int32Array); tb = g(tb, Int32Array); tc = g(tc, Int32Array);
    tcx = g(tcx, Float64Array); tcy = g(tcy, Float64Array); tr2 = g(tr2, Float64Array);
    alive = g(alive, Uint8Array);
  };

  const edgeKey = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  const liveEdges = new Map();

  const linkEdges = (t) => {
    const a = ta[t], b = tb[t], c = tc[t];
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const k = edgeKey(u, v);
      let arr = liveEdges.get(k);
      if (!arr) liveEdges.set(k, (arr = []));
      arr.push(t);
    }
  };
  const unlinkEdges = (t) => {
    const a = ta[t], b = tb[t], c = tc[t];
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const k = edgeKey(u, v);
      const arr = liveEdges.get(k);
      if (!arr) continue;
      const i = arr.indexOf(t);
      if (i >= 0) arr.splice(i, 1);
      if (!arr.length) liveEdges.delete(k);
    }
  };

  const addTri = (a, b, c) => {
    const cc = circumcircle(X[a], Y[a], X[b], Y[b], X[c], Y[c]);
    if (!cc) return -1;
    if (tcount === cap) grow();
    ta[tcount] = a; tb[tcount] = b; tc[tcount] = c;
    tcx[tcount] = cc[0]; tcy[tcount] = cc[1]; tr2[tcount] = cc[2];
    alive[tcount] = 1;
    linkEdges(tcount);
    return tcount++;
  };

  const root = addTri(n, n + 1, n + 2);
  if (root < 0) return empty;
  let last = root;

  let visitStamp = 0;
  let visitMark = new Int32Array(cap);

  const cross = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

  /** caminha pela malha até o triângulo que contém (x,y); devolve -1 se falhar */
  const findContaining = (start, x, y) => {
    let cur = start;
    for (let step = 0; step < 3000; step++) {
      if (!alive[cur]) return -1;
      const a = ta[cur], b = tb[cur], c = tc[cur];
      let moved = false;
      for (const [u, v, w] of [[a, b, c], [b, c, a], [c, a, b]]) {
        const s1 = cross(X[u], Y[u], X[v], Y[v], X[w], Y[w]);
        const s2 = cross(X[u], Y[u], X[v], Y[v], x, y);
        if ((s1 > 0 && s2 < -1e-9) || (s1 < 0 && s2 > 1e-9)) {
          const arr = liveEdges.get(edgeKey(u, v));
          const nb = arr && arr.find((t) => t !== cur && alive[t]);
          if (nb !== undefined) { cur = nb; moved = true; break; }
          return -1;
        }
      }
      if (!moved) return cur;
    }
    return -1;
  };

  for (let p = 0; p < n; p++) {
    const x = X[p], y = Y[p];
    let seed = last < tcount && alive[last] ? last : -1;
    if (seed < 0) for (let i = 0; i < tcount; i++) if (alive[i]) { seed = i; break; }
    if (seed < 0) break;

    // localiza triângulo contendo p (necessário para o Bowyer–Watson)
    let containing = findContaining(seed, x, y);
    if (containing < 0) {
      // fallback: varredura
      containing = -1;
      for (let i = 0; i < tcount; i++) {
        if (!alive[i]) continue;
        const a = ta[i], b = tb[i], c = tc[i];
        const s1 = cross(X[a], Y[a], X[b], Y[b], X[c], Y[c]);
        const s2 = cross(X[a], Y[a], X[b], Y[b], x, y);
        const s3 = cross(X[b], Y[b], X[c], Y[c], x, y);
        const s4 = cross(X[c], Y[c], X[a], Y[a], x, y);
        const inside = (s1 > 0 && s2 >= 0 && s3 >= 0 && s4 >= 0) || (s1 < 0 && s2 <= 0 && s3 <= 0 && s4 <= 0);
        if (inside) { containing = i; break; }
      }
    }
    if (containing < 0) {
      // p está fora do casco convexo atual (não deve ocorrer com super-triângulo),
      // ou sobre aresta: usa o triângulo vivo cujo circumcírculo contém p
      for (let i = 0; i < tcount; i++) {
        if (!alive[i]) continue;
        const ddx = x - tcx[i], ddy = y - tcy[i];
        if (ddx * ddx + ddy * ddy <= tr2[i] + 1e-6) { containing = i; break; }
      }
    }
    if (containing < 0) continue;
    seed = containing;

    // flood fill nos vizinhos enquanto o circumcírculo contém p
    visitStamp++;
    if (visitMark.length < cap) visitMark = new Int32Array(cap);
    const bad = [];
    const stack = [seed];
    while (stack.length) {
      const t = stack.pop();
      if (visitMark[t] === visitStamp || !alive[t]) continue;
      visitMark[t] = visitStamp;
      const ddx = x - tcx[t], ddy = y - tcy[t];
      if (ddx * ddx + ddy * ddy > tr2[t] + 1e-6) continue;
      bad.push(t);
      const a = ta[t], b = tb[t], c = tc[t];
      for (const [u, v] of [[a, b], [b, c], [c, a]]) {
        const arr = liveEdges.get(edgeKey(u, v));
        if (arr) for (const nb of arr) if (nb !== t && visitMark[nb] !== visitStamp) stack.push(nb);
      }
    }
    if (!bad.length) continue;

    // arestas do buraco (aparecem só uma vez)
    const counts = new Map();
    for (const t of bad) {
      const a = ta[t], b = tb[t], c = tc[t];
      for (const [u, v] of [[a, b], [b, c], [c, a]]) {
        const k = edgeKey(u, v);
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
    for (const t of bad) { unlinkEdges(t); alive[t] = 0; }
    for (const [k, cnt] of counts) {
      if (cnt !== 1) continue;
      const u = Math.floor(k / 4194304);
      const v = k - u * 4194304;
      const idx = addTri(u, v, p);
      if (idx >= 0) last = idx;
    }

  }

  const tris = [];
  for (let i = 0; i < tcount; i++) {
    if (!alive[i]) continue;
    const a = ta[i], b = tb[i], c = tc[i];
    if (a >= n || b >= n || c >= n) continue;
    if (maxEdge < Infinity) {
      const e1 = Math.hypot(X[a] - X[b], Y[a] - Y[b]);
      const e2 = Math.hypot(X[b] - X[c], Y[b] - Y[c]);
      const e3 = Math.hypot(X[c] - X[a], Y[c] - Y[a]);
      if (Math.max(e1, e2, e3) > maxEdge) continue;
    }
    tris.push(a, b, c);
  }

  return { tris: new Int32Array(tris), neighbors: [] };
}

/** Adjacência (usada pelo relaxamento de Lloyd). */
function buildNeighbors(tris, n) {
  const sets = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i], b = tris[i + 1], c = tris[i + 2];
    sets[a].add(b); sets[a].add(c);
    sets[b].add(a); sets[b].add(c);
    sets[c].add(a); sets[c].add(b);
  }
  return sets;
}

/** Relaxamento de Lloyd aproximado (centroide da vizinhança de Delaunay). */
export function lloydRelax(px, py, n, w, h, iterations, clampInside = false, alphaFn = null) {
  for (let it = 0; it < iterations; it++) {
    const { tris } = triangulate(px, py, n);
    if (!tris.length) return;
    const nb = buildNeighbors(tris, n);
    const nx = new Float64Array(px);
    const ny = new Float64Array(py);
    for (let i = 0; i < n; i++) {
      const s = nb[i];
      if (!s.size) continue;
      let sx = 0, sy = 0;
      for (const j of s) { sx += px[j]; sy += py[j]; }
      const t = 0.55;
      nx[i] = px[i] + (sx / s.size - px[i]) * t;
      ny[i] = py[i] + (sy / s.size - py[i]) * t;
      if (clampInside) {
        if (alphaFn && !alphaFn(px[i], py[i])) { nx[i] = px[i]; ny[i] = py[i]; }
      }
      nx[i] = Math.min(w, Math.max(0, nx[i]));
      ny[i] = Math.min(h, Math.max(0, ny[i]));
    }
    px.set(nx); py.set(ny);
  }
}

/** Pontos para malha low poly: grade com jitter + extras aleatórios. */
export function lowPolyPoints(w, h, count, jitter, rnd, border) {
  const xs = [], ys = [];
  const aspect = w / h;
  const cols = Math.max(2, Math.round(Math.sqrt(count * aspect)));
  const rows = Math.max(2, Math.round(count / cols));
  const cw = w / cols, ch = h / rows;
  const j = Math.max(0.01, jitter / 100);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      xs.push(Math.min(w * 0.999, Math.max(w * 0.001, cw * (c + 0.5 + (rnd() - 0.5) * 0.95 * j))));
      ys.push(Math.min(h * 0.999, Math.max(h * 0.001, ch * (r + 0.5 + (rnd() - 0.5) * 0.95 * j))));
    }
  }
  if (jitter > 0) {
    const extra = Math.round(count * 0.15 * (jitter / 100));
    for (let i = 0; i < extra; i++) {
      xs.push(0.002 * w + rnd() * w * 0.996);
      ys.push(0.002 * h + rnd() * h * 0.996);
    }
  }
  if (border) {
    const stepX = w / Math.max(3, cols * 2 | 0);
    const stepY = h / Math.max(3, rows * 2 | 0);
    for (let x = 0; x <= w + 0.001; x += stepX) {
      xs.push(Math.min(w, x)); ys.push(0);
      xs.push(Math.min(w, x)); ys.push(h);
    }
    for (let y = stepY; y < h - 0.001; y += stepY) {
      xs.push(0); ys.push(y);
      xs.push(w); ys.push(y);
    }
  }
  return { xs: Float64Array.from(xs), ys: Float64Array.from(ys), n: xs.length };
}
