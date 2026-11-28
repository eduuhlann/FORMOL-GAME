/* ---------------------------------------------------------------
   CRIATURA · campos de distância (SDF) e extração de superfície
   Malhas orgânicas reais: a anatomia é descrita como um campo contínuo
   (união suave de ossos, músculos e cavidades) e convertida em triângulos
   por "surface nets" com avaliação esparsa (grade grossa → fina só perto da pele).
   --------------------------------------------------------------- */
const SDF = (() => {
  const hash = (i, j, k) => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n & 0xffff) / 0xffff; };
  function ruido(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const a = hash(i, j, k), b = hash(i + 1, j, k), c = hash(i, j + 1, k), d = hash(i + 1, j + 1, k);
    const e = hash(i, j, k + 1), f = hash(i + 1, j, k + 1), g = hash(i, j + 1, k + 1), h = hash(i + 1, j + 1, k + 1);
    const l1 = a + (b - a) * u, l2 = c + (d - c) * u, l3 = e + (f - e) * u, l4 = g + (h - g) * u;
    const m1 = l1 + (l2 - l1) * v, m2 = l3 + (l4 - l3) * v;
    return (m1 + (m2 - m1) * w) * 2 - 1;
  }
  const fbm = (x, y, z) => ruido(x, y, z) * 0.55 + ruido(x * 2.03 + 7.1, y * 2.03, z * 2.03) * 0.3 + ruido(x * 4.1, y * 4.1 + 3.3, z * 4.1) * 0.15;
  const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // cone arredondado de a até b (raio ra → rb)
  function capsula(a, b, ra, rb) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], bb = bx * bx + by * by + bz * bz;
    return (x, y, z) => {
      const px = x - a[0], py = y - a[1], pz = z - a[2];
      const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / bb));
      const dx = px - bx * h, dy = py - by * h, dz = pz - bz * h;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
    };
  }
  // elipsoide com eixos opcionais (u, v, w ortonormais)
  function elipsoide(c, r, eixos) {
    const [u, v, w] = eixos || [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    return (x, y, z) => {
      const px = x - c[0], py = y - c[1], pz = z - c[2];
      const qx = (px * u[0] + py * u[1] + pz * u[2]), qy = (px * v[0] + py * v[1] + pz * v[2]), qz = (px * w[0] + py * w[1] + pz * w[2]);
      const k0 = Math.sqrt((qx / r[0]) ** 2 + (qy / r[1]) ** 2 + (qz / r[2]) ** 2);
      const k1 = Math.sqrt((qx / (r[0] * r[0])) ** 2 + (qy / (r[1] * r[1])) ** 2 + (qz / (r[2] * r[2])) ** 2);
      return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(r[0], r[1], r[2]);
    };
  }
  const esfera = (c, r) => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;

  /* Campo composto: partes positivas (união suave, cada uma com seu osso e material),
     cavidades (subtração suave) e um termo de detalhe aplicado perto da superfície.
     Cada parte tem uma esfera envolvente para descartar avaliações inúteis. */
  function campo(partes, cavidades, detalhe, recorte) {
    const P = partes.map(p => ({ ...p, cx: p.c[0], cy: p.c[1], cz: p.c[2] }));
    const S = (cavidades || []).map(p => ({ ...p, cx: p.c[0], cy: p.c[1], cz: p.c[2] }));
    // grade de aceleração: cada célula guarda só as partes que podem influir nela
    const BIN = 0.05, MARGEM = 0.15, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of P) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.c[i] - p.r - MARGEM); hi[i] = Math.max(hi[i], p.c[i] + p.r + MARGEM); }
    const n = [0, 1, 2].map(i => Math.max(1, Math.ceil((hi[i] - lo[i]) / BIN))), meia = BIN * 0.87;
    const binsP = new Array(n[0] * n[1] * n[2]), binsS = new Array(binsP.length);
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
      const x = lo[0] + (i + 0.5) * BIN, y = lo[1] + (j + 0.5) * BIN, z = lo[2] + (k + 0.5) * BIN, q = (k * n[1] + j) * n[0] + i;
      binsP[q] = P.filter(p => Math.hypot(x - p.cx, y - p.cy, z - p.cz) - p.r - meia <= MARGEM + p.k);
      binsS[q] = S.filter(p => Math.hypot(x - p.cx, y - p.cy, z - p.cz) - p.r - meia <= p.k + 0.02);
    }
    const bin = (x, y, z) => {
      const i = Math.floor((x - lo[0]) / BIN), j = Math.floor((y - lo[1]) / BIN), k = Math.floor((z - lo[2]) / BIN);
      return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : (k * n[1] + j) * n[0] + i;
    };
    const f = (x, y, z) => {
      const q = bin(x, y, z);
      let d = MARGEM;
      if (q >= 0) {
        const L = binsP[q];
        for (let i = 0; i < L.length; i++) {
          const p = L[i], lb = Math.sqrt((x - p.cx) ** 2 + (y - p.cy) ** 2 + (z - p.cz) ** 2) - p.r;
          if (lb > d + p.k) continue;
          d = smin(d, p.f(x, y, z), p.k);
        }
        const C = binsS[q];
        for (let i = 0; i < C.length; i++) {
          const s = C[i], lb = Math.sqrt((x - s.cx) ** 2 + (y - s.cy) ** 2 + (z - s.cz) ** 2) - s.r;
          if (lb > s.k - d) continue;
          d = smax(d, -s.f(x, y, z), s.k);
        }
        if (detalhe && d < 0.02 && d > -0.02) d += detalhe(x, y, z, d);
      }
      if (recorte) d = Math.max(d, recorte(x, y, z));
      return d;
    };
    f.partes = P;
    f.vizinhas = (x, y, z) => { const q = bin(x, y, z); return q >= 0 ? binsP[q] : P; };
    return f;
  }

  /* Surface nets: um vértice por célula cruzada pela superfície, quads entre células vizinhas.
     Depois cada vértice é projetado na superfície (passo de Newton) e a normal vem do gradiente. */
  function superficie(f, min, max, h) {
    const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
    const N = nx * ny * nz, val = new Float32Array(N), feito = new Uint8Array(N), id = (i, j, k) => (k * ny + j) * nx + i;
    const B = 4, bx = Math.ceil((nx - 1) / B), by = Math.ceil((ny - 1) / B), bz = Math.ceil((nz - 1) / B);
    const cv = new Float32Array((bx + 1) * (by + 1) * (bz + 1)), cid = (i, j, k) => (k * (by + 1) + j) * (bx + 1) + i;
    for (let k = 0; k <= bz; k++) for (let j = 0; j <= by; j++) for (let i = 0; i <= bx; i++)
      cv[cid(i, j, k)] = f(min[0] + Math.min(i * B, nx - 1) * h, min[1] + Math.min(j * B, ny - 1) * h, min[2] + Math.min(k * B, nz - 1) * h);
    const diag = B * h * 1.75;
    let avaliados = 0;
    for (let kb = 0; kb < bz; kb++) for (let jb = 0; jb < by; jb++) for (let ib = 0; ib < bx; ib++) {
      let mn = 1e9, mx = -1e9;
      for (let c = 0; c < 8; c++) { const v = cv[cid(ib + (c & 1), jb + ((c >> 1) & 1), kb + ((c >> 2) & 1))]; mn = Math.min(mn, v); mx = Math.max(mx, v); }
      const ativo = mn < diag && mx > -diag;
      const i0 = ib * B, j0 = jb * B, k0 = kb * B, i1 = Math.min(nx - 1, i0 + B), j1 = Math.min(ny - 1, j0 + B), k1 = Math.min(nz - 1, k0 + B);
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const q = id(i, j, k);
        if (feito[q]) continue;
        if (ativo) { val[q] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h); avaliados++; feito[q] = 1; }
        else val[q] = mn > 0 ? mn : mx;
      }
    }
    const cel = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cidx = (i, j, k) => (k * (ny - 1) + j) * (nx - 1) + i;
    const pos = [];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const cx = [0, 1, 0, 1, 0, 1, 0, 1], cy = [0, 0, 1, 1, 0, 0, 1, 1], cz = [0, 0, 0, 0, 1, 1, 1, 1], g = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0;
      for (let c = 0; c < 8; c++) { g[c] = val[id(i + cx[c], j + cy[c], k + cz[c])]; if (g[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, n = 0;
      for (const [a, b] of E) {
        if ((g[a] < 0) === (g[b] < 0)) continue;
        const t = g[a] / (g[a] - g[b]);
        sx += cx[a] + (cx[b] - cx[a]) * t; sy += cy[a] + (cy[b] - cy[a]) * t; sz += cz[a] + (cz[b] - cz[a]) * t; n++;
      }
      cel[cidx(i, j, k)] = pos.length / 3;
      pos.push(min[0] + (i + sx / n) * h, min[1] + (j + sy / n) * h, min[2] + (k + sz / n) * h);
    }
    const ind = [];
    const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) ind.push(a, b, c, a, c, d); else ind.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = val[id(i, j, k)] < 0, b = val[id(i + 1, j, k)] < 0; if (a === b) continue;
      quad(cel[cidx(i, j - 1, k - 1)], cel[cidx(i, j, k - 1)], cel[cidx(i, j, k)], cel[cidx(i, j - 1, k)], a);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = val[id(i, j, k)] < 0, b = val[id(i, j + 1, k)] < 0; if (a === b) continue;
      quad(cel[cidx(i - 1, j, k - 1)], cel[cidx(i - 1, j, k)], cel[cidx(i, j, k)], cel[cidx(i, j, k - 1)], a);
    }
    for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = val[id(i, j, k)] < 0, b = val[id(i, j, k + 1)] < 0; if (a === b) continue;
      quad(cel[cidx(i - 1, j - 1, k)], cel[cidx(i, j - 1, k)], cel[cidx(i, j, k)], cel[cidx(i - 1, j, k)], a);
    }
    const P = new Float32Array(pos), Nn = new Float32Array(P.length), e = h * 0.5;
    for (let v = 0; v < P.length; v += 3) {
      let x = P[v], y = P[v + 1], z = P[v + 2];
      {
        const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d4 = f(x + e, y + e, z + e);
        const gx = a - b - c + d4, gy = -a - b + c + d4, gz = -a + b - c + d4, gl = Math.hypot(gx, gy, gz) || 1, d = (a + b + c + d4) * 0.25;
        const step = Math.max(-h, Math.min(h, d));
        x -= gx / gl * step; y -= gy / gl * step; z -= gz / gl * step;
        Nn[v] = gx / gl; Nn[v + 1] = gy / gl; Nn[v + 2] = gz / gl;
      }
      P[v] = x; P[v + 1] = y; P[v + 2] = z;
    }
    return { pos: P, nrm: Nn, idx: new Uint32Array(ind), avaliados, grade: N };
  }

  return { ruido, fbm, smin, smax, ss, capsula, elipsoide, esfera, campo, superficie };
})();
