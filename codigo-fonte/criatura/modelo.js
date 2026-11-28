/* ---------------------------------------------------------------
   CRIATURA · anatomia, esqueleto e malhas
   Pose de ligação em metros: +z = frente, +x = lado esquerdo dele (E), -x = direito (D).
   A anatomia é uma lista de partes (osso + material + forma). O corpo, a cabeça,
   as mãos e os pés são extraídos em resoluções diferentes; as costuras ficam
   sob a coleira, as algemas de couro e as ataduras dos tornozelos.
   --------------------------------------------------------------- */
const C = { root: new THREE.Group(), ossos: {}, malhas: [], pronto: false };
{
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => mul(a, 1 / (len(a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const { capsula, elipsoide, esfera, fbm, ruido, ss } = SDF;
  const G = (x, s) => Math.exp(-(x * x) / (s * s));

  /* ---------- pontos de referência ---------- */
  const OMBRO = { D: [-0.205, 1.705, -0.005], E: [0.218, 1.655, 0.034] };      // ombro esquerdo deslocado: mais baixo e à frente
  const lado = s => s < 0 ? 'D' : 'E';
  const braco = s => {
    const L = lado(s), sh = OMBRO[L], d = nrm([s * 0.574, -0.819, 0.035]), el = add(sh, mul(d, 0.41)), wr = add(el, mul(d, 0.43));
    const w = [0, 0, 1], v = mul(nrm(cross(w, d)), s < 0 ? 1 : -1);
    return { L, sh, d, el, wr, w, v };
  };
  const BR = { D: braco(-1), E: braco(1) };
  const perna = s => ({ L: lado(s), hp: [s * 0.092, 1.035, 0], kn: [s * 0.104, 0.548, 0.022], an: [s * 0.112, 0.088, -0.028], bola: [s * 0.118, 0.028, 0.122], ponta: [s * 0.121, 0.016, 0.19] });
  const PE = { D: perna(-1), E: perna(1) };
  const OLHO = { E: [0.031, 2.117, 0.066], D: [-0.033, 2.11, 0.069] }, RAIO_OLHO = { E: 0.0142, D: 0.0152 };
  const DEDOS = [['i', 0.027, 0.11, 0.155], ['m', 0.009, 0.03, 0.176], ['a', -0.01, -0.05, 0.165], ['p', -0.028, -0.13, 0.125]];

  /* ---------- esqueleto (posições de ligação) ---------- */
  const OSSOS = [
    ['raiz', null, [0, 0, 0]], ['quadril', 'raiz', [0, 1.06, 0]], ['coluna1', 'quadril', [0, 1.19, -0.012]], ['coluna2', 'coluna1', [0, 1.36, -0.03]],
    ['peito', 'coluna2', [0, 1.52, -0.02]], ['pescoco1', 'peito', [0, 1.74, 0.004]], ['pescoco2', 'pescoco1', [0, 1.86, 0.018]], ['cabeca', 'pescoco2', [0, 1.975, 0.024]],
    ['mandibula', 'cabeca', [0, 2.08, -0.004]], ['olhoE', 'cabeca', OLHO.E], ['olhoD', 'cabeca', OLHO.D]
  ];
  const PONTAS = {};   // ponta de cada osso (para IK e direção de repouso)
  for (const s of [-1, 1]) {
    const b = BR[lado(s)], L = b.L;
    OSSOS.push(['clavicula' + L, 'peito', [s * 0.025, 1.69, 0.035]], ['ombro' + L, 'clavicula' + L, b.sh], ['cotovelo' + L, 'ombro' + L, b.el], ['mao' + L, 'cotovelo' + L, b.wr]);
    PONTAS['clavicula' + L] = b.sh; PONTAS['ombro' + L] = b.el; PONTAS['cotovelo' + L] = b.wr; PONTAS['mao' + L] = add(b.wr, mul(b.d, 0.1));
    b.dedos = DEDOS.map(([n, off, abre, comp]) => {
      const base = add(add(b.wr, mul(b.d, 0.1)), mul(b.w, off)), fd = nrm(add(add(b.d, mul(b.w, abre)), mul(b.v, 0.08)));
      const j1 = add(base, mul(fd, comp * 0.45)), j2 = add(j1, mul(fd, comp * 0.32)), j3 = add(j2, mul(fd, comp * 0.23));
      OSSOS.push(['dedo' + L + n + '1', 'mao' + L, base], ['dedo' + L + n + '2', 'dedo' + L + n + '1', j1], ['dedo' + L + n + '3', 'dedo' + L + n + '2', j2]);
      PONTAS['dedo' + L + n + '1'] = j1; PONTAS['dedo' + L + n + '2'] = j2; PONTAS['dedo' + L + n + '3'] = j3;
      return { n, base, fd, j1, j2, j3, comp };
    });
    const tb = add(add(add(b.wr, mul(b.d, 0.028)), mul(b.w, 0.03)), mul(b.v, 0.012)), td = nrm(add(add(mul(b.d, 0.55), mul(b.w, 0.8)), mul(b.v, 0.25)));
    b.polegar = { base: tb, fd: td, j1: add(tb, mul(td, 0.045)), j2: add(tb, mul(td, 0.08)), j3: add(tb, mul(td, 0.108)) };
    OSSOS.push(['polegar' + L + '1', 'mao' + L, tb], ['polegar' + L + '2', 'polegar' + L + '1', b.polegar.j1], ['polegar' + L + '3', 'polegar' + L + '2', b.polegar.j2]);
    PONTAS['polegar' + L + '1'] = b.polegar.j1; PONTAS['polegar' + L + '2'] = b.polegar.j2; PONTAS['polegar' + L + '3'] = b.polegar.j3;
    const p = PE[L];
    OSSOS.push(['coxa' + L, 'quadril', p.hp], ['joelho' + L, 'coxa' + L, p.kn], ['pe' + L, 'joelho' + L, p.an], ['artelhos' + L, 'pe' + L, p.bola]);
    PONTAS['coxa' + L] = p.kn; PONTAS['joelho' + L] = p.an; PONTAS['pe' + L] = p.bola; PONTAS['artelhos' + L] = p.ponta;
  }
  Object.assign(PONTAS, { quadril: [0, 1.19, -0.012], coluna1: [0, 1.36, -0.03], coluna2: [0, 1.52, -0.02], peito: [0, 1.74, 0.004], pescoco1: [0, 1.86, 0.018], pescoco2: [0, 1.975, 0.024], cabeca: [0, 2.2, 0.02], mandibula: [0, 2.03, 0.08] });
  const BIND = {}, IDX = {}, bones = [];
  OSSOS.forEach(([n, pai, p], i) => {
    const b = new THREE.Bone(); b.name = n; IDX[n] = i; BIND[n] = p; bones.push(b); C.ossos[n] = b;
    if (pai) { const pp = BIND[pai]; b.position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]); C.ossos[pai].add(b); } else b.position.set(p[0], p[1], p[2]);
  });
  C.root.add(C.ossos.raiz); scene.add(C.root);
  C.root.updateMatrixWorld(true);
  C.esqueleto = new THREE.Skeleton(bones);
  C.bind = BIND; C.pontas = PONTAS; C.braco = BR; C.perna = PE; C.olhoPos = OLHO;
  Object.assign(C, { hips: C.ossos.quadril, spine: C.ossos.coluna1, neck: C.ossos.pescoco1, head: C.ossos.cabeca, jaw: C.ossos.mandibula });

  /* ---------- anatomia ---------- */
  // mat: 0 pele, 1 unha, 2 boca; tags: fino (translúcido), pulso (veia pulsando), roupa (base da camisola)
  const PARTES = [], CAV = [];
  const P = (osso, f, c, r, k, extra) => PARTES.push({ osso, f, c, r, k, mat: 0, ...extra });
  const cap = (osso, a, b, ra, rb, k, extra) => P(osso, capsula(a, b, ra, rb), mul(add(a, b), 0.5), len(sub(a, b)) / 2 + Math.max(ra, rb), k, extra);
  const eli = (osso, c, r, k, extra, eixos) => P(osso, elipsoide(c, r, eixos), c, Math.max(...r), k, extra);
  const esf = (osso, c, r, k, extra) => P(osso, esfera(c, r), c, r, k, extra);
  const furo = (c, r, k, f) => CAV.push({ f: f || esfera(c, r), c, r: Array.isArray(r) ? Math.max(...r) : r, k });
  const furoEli = (c, r, k) => CAV.push({ f: elipsoide(c, r), c, r: Math.max(...r), k });

  // tronco emaciado: pelve, cintura afundada, costelas, esterno, clavículas, escápulas, coluna aparente
  eli('quadril', [0, 1.04, 0], [0.145, 0.1, 0.1], 0.03, { roupa: 1 });
  for (const s of [-1, 1]) esf('quadril', [s * 0.118, 1.105, 0.035], 0.028, 0.03, { roupa: 1 });
  cap('coluna1', [0, 1.08, 0], [0, 1.33, -0.012], 0.084, 0.09, 0.05, { roupa: 1 });
  eli('coluna2', [0, 1.37, 0], [0.132, 0.1, 0.098], 0.04, { roupa: 1 });
  eli('peito', [0, 1.51, -0.005], [0.153, 0.198, 0.112], 0.04, { roupa: 1 });
  cap('peito', [0, 1.4, 0.098], [0, 1.64, 0.104], 0.008, 0.009, 0.02, { roupa: 1 });
  for (const s of [-1, 1]) {
    const L = lado(s), b = BR[L];
    cap('clavicula' + L, [s * 0.02, 1.7, 0.085], add(b.sh, [0, 0.004, 0.02]), 0.011, 0.012, 0.022, { roupa: 1 });
    cap('clavicula' + L, [s * 0.03, 1.775, -0.028], add(b.sh, [-s * 0.035, 0.0, -0.02]), 0.021, 0.015, 0.035, { roupa: 1 });
    eli('peito', [s * 0.088, 1.585, s > 0 ? -0.118 : -0.104], [0.058, 0.074, 0.018], 0.03, { roupa: 1 });
  }
  for (let y = 1.1, i = 0; y < 1.76; y += 0.043, i++) {
    const osso = y < 1.3 ? 'coluna1' : y < 1.46 ? 'coluna2' : 'peito', z = -0.09 - 0.022 * Math.sin((y - 1.1) / 0.66 * Math.PI);
    esf(osso, [Math.sin(i * 1.3) * 0.003, y, z], 0.0115, 0.018, { roupa: 1 });
  }
  furo([0, 1.27, 0.135], 0.058, 0.035);                                         // abdômen afundado sob as costelas
  furo([0, 1.21, 0.125], 0.05, 0.03);

  // pescoço comprido com tendões e cartilagem
  cap('pescoco1', [0, 1.73, 0.0], [0, 1.865, 0.012], 0.04, 0.034, 0.035, { pulso: 0.6 });
  cap('pescoco2', [0, 1.86, 0.012], [0, 1.995, 0.018], 0.034, 0.033, 0.03, { pulso: 0.6 });
  for (const s of [-1, 1]) cap('pescoco2', [s * 0.052, 2.06, -0.008], [s * 0.017, 1.755, 0.05], 0.0095, 0.011, 0.016, { pulso: 1 });
  esf('pescoco1', [0, 1.86, 0.045], 0.013, 0.015);

  // crânio alongado, testa, maçãs, arcada, maxila e mandíbula deslocada
  eli('cabeca', [0, 2.14, -0.016], [0.079, 0.086, 0.094], 0.03);
  eli('cabeca', [0.004, 2.152, 0.036], [0.066, 0.052, 0.056], 0.03);
  cap('cabeca', [-0.057, 2.146, 0.086], [0.057, 2.149, 0.083], 0.0125, 0.012, 0.016);
  cap('cabeca', [-0.03, 2.153, 0.095], [0.026, 2.155, 0.093], 0.008, 0.008, 0.012);
  for (const s of [-1, 1]) cap('cabeca', [s * 0.072, 2.104, 0.028], [s * 0.048, 2.098, 0.074], 0.0115, 0.01, 0.02);
  eli('cabeca', [0, 2.072, 0.056], [0.046, 0.032, 0.036], 0.025);
  cap('cabeca', [0, 2.137, 0.094], [0, 2.099, 0.1], 0.0085, 0.0075, 0.012, { fino: 1 });
  for (const s of [-1, 1]) eli('cabeca', [s * 0.085, 2.112, -0.006], [0.009, 0.021, 0.015], 0.012, { fino: 1 });
  eli('cabeca', [0.031, 2.127, 0.074], [0.02, 0.009, 0.016], 0.006, { palpebra: 1 });   // pálpebra superior esquerda caída (a direita queimou)
  eli('cabeca', [0.03, 2.1, 0.075], [0.018, 0.006, 0.012], 0.006);
  eli('cabeca', [-0.033, 2.096, 0.077], [0.016, 0.005, 0.01], 0.006);                       // bolsa sob o olho esquerdo
  for (const s of [-1, 1]) cap('mandibula', [s * 0.064, 2.088, -0.006], [s * 0.046, 2.016, 0.042], 0.0115, 0.0105, 0.016);
  cap('mandibula', [-0.04, 2.014, 0.048], [0.04, 2.014, 0.048], 0.0145, 0.0145, 0.02);
  esf('mandibula', [0.004, 1.997, 0.066], 0.0145, 0.016);
  eli('mandibula', [0, 2.036, 0.066], [0.039, 0.012, 0.024], 0.012);
  // órbitas fundas e desiguais, nariz queimado, boca rasgada até a bochecha direita, cavidade oral, têmporas fundas
  furo(add(OLHO.E, [0, 0.003, 0.016]), 0.0235, 0.007); furo(add(OLHO.D, [-0.001, 0.001, 0.017]), 0.0255, 0.006);
  for (const s of [-1, 1]) furoEli([s * 0.058, 2.072, 0.078], [0.022, 0.026, 0.02], 0.022);
  CAV.push({ f: capsula([0, 2.104, 0.104], [0, 2.084, 0.1], 0.004, 0.0105), c: [0, 2.094, 0.102], r: 0.022, k: 0.005 });
  furoEli([-0.016, 2.0505, 0.088], [0.034, 0.0062, 0.03], 0.004);
  CAV.push({ f: capsula([-0.03, 2.051, 0.083], [-0.066, 2.068, 0.044], 0.0062, 0.0038), c: [-0.048, 2.06, 0.064], r: 0.03, k: 0.003 });
  eli('cabeca', [0.034, 2.051, 0.083], [0.016, 0.006, 0.006], 0.008);   // cicatriz grossa fechando o canto esquerdo da boca
  furoEli([0, 2.054, 0.05], [0.036, 0.021, 0.036], 0.012);
  for (const s of [-1, 1]) furo([s * 0.092, 2.142, 0.042], 0.026, 0.02);

  // braços longos: deltoide ossudo, úmero fino, cotovelo saliente, antebraço, punho
  for (const s of [-1, 1]) {
    const L = lado(s), b = BR[L];
    esf('ombro' + L, add(b.sh, [s * 0.004, 0.008, 0]), 0.033, 0.03);
    cap('ombro' + L, b.sh, b.el, 0.029, 0.022, 0.026);
    cap('ombro' + L, add(b.sh, mul(b.d, 0.06)), add(b.sh, mul(b.d, 0.22)), 0.012, 0.004, 0.02);
    esf('cotovelo' + L, add(b.el, mul(b.v, -0.006)), 0.026, 0.02);
    cap('cotovelo' + L, b.el, b.wr, 0.024, 0.018, 0.022);
    cap('cotovelo' + L, add(b.el, mul(b.d, 0.03)), add(b.el, mul(b.d, 0.2)), 0.012, 0.004, 0.02);   // ventre muscular seco
    for (const sw of [-1, 1]) esf('cotovelo' + L, add(b.wr, mul(b.w, sw * 0.016)), 0.0125, 0.012);
    // mão: palma magra, metacarpos marcados no dorso, falanges nodosas, garras escuras
    eli('mao' + L, add(b.wr, mul(b.d, 0.055)), [0.056, 0.041, 0.0118], 0.014, {}, [b.d, b.w, b.v]);
    for (const f of b.dedos) cap('mao' + L, add(add(b.wr, mul(b.d, 0.02)), mul(b.v, -0.006)), add(f.base, mul(b.v, -0.004)), 0.0058, 0.0068, 0.008);
    for (const f of b.dedos) {
      const n = 'dedo' + L + f.n;
      cap(n + '1', f.base, f.j1, 0.0082, 0.0071, 0.006, { fino: 1 }); esf(n + '2', f.j1, 0.0087, 0.004, { fino: 1 });
      cap(n + '2', f.j1, f.j2, 0.0071, 0.0062, 0.005, { fino: 1 }); esf(n + '3', f.j2, 0.0074, 0.004, { fino: 1 });
      cap(n + '3', f.j2, f.j3, 0.0061, 0.0046, 0.004, { fino: 1 });
      P(n + '3', capsula(sub(f.j3, mul(f.fd, 0.007)), add(add(f.j3, mul(f.fd, 0.021)), mul(b.v, 0.0065)), 0.0047, 0.0009), f.j3, 0.03, 0.002, { mat: 1 });
    }
    const t = b.polegar, n = 'polegar' + L;
    cap(n + '1', t.base, t.j1, 0.0105, 0.0085, 0.01, { fino: 1 }); cap(n + '2', t.j1, t.j2, 0.0082, 0.007, 0.005, { fino: 1 }); esf(n + '3', t.j2, 0.0076, 0.004, { fino: 1 });
    cap(n + '3', t.j2, t.j3, 0.0068, 0.0052, 0.004, { fino: 1 });
    P(n + '3', capsula(sub(t.j3, mul(t.fd, 0.006)), add(add(t.j3, mul(t.fd, 0.018)), mul(b.v, 0.006)), 0.005, 0.001), t.j3, 0.03, 0.002, { mat: 1 });
  }
  // pernas: coxa seca, joelho saliente, canela, tornozelo ossudo, pé comprido
  for (const s of [-1, 1]) {
    const L = lado(s), p = PE[L];
    cap('coxa' + L, p.hp, p.kn, 0.058, 0.039, 0.04, { roupa: 0.5 });
    esf('joelho' + L, p.kn, 0.041, 0.025); eli('joelho' + L, add(p.kn, [0, 0.004, 0.034]), [0.022, 0.026, 0.012], 0.01);
    cap('joelho' + L, p.kn, p.an, 0.039, 0.026, 0.03);
    eli('joelho' + L, add(p.kn, [s * 0.006, -0.12, -0.03]), [0.03, 0.09, 0.026], 0.03);
    for (const sw of [-1, 1]) esf('pe' + L, add(p.an, [sw * 0.022, 0.004, 0]), 0.0135, 0.012);
    esf('pe' + L, add(p.an, [0, -0.044, -0.03]), 0.03, 0.02);
    cap('pe' + L, add(p.an, [0, -0.02, 0]), p.bola, 0.031, 0.022, 0.022);
    for (let k = 0; k < 4; k++) { const ox = s * (-0.016 + k * 0.011); cap('artelhos' + L, add(p.bola, [ox, 0, -0.01]), add(p.ponta, [ox * 1.3, -0.004, -k * 0.012]), 0.0095 - k * 0.001, 0.0062, 0.008); }
  }

  /* ---------- relevo anatômico (costelas, tendões, pele) e máscaras ---------- */
  const QUEIMA = [[0.05, 2.066, 0.07, 0.062], [0.036, 1.9, 0.045, 0.058], [0.09, 1.745, 0.06, 0.07], [0.15, 1.63, 0.07, 0.08], [-0.012, 2.168, 0.088, 0.045], [0.034, 2.112, 0.09, 0.032], [0.27, 1.44, 0.03, 0.05]];
  const queima = (x, y, z) => {
    let q = 0; for (const [a, b, c, r] of QUEIMA) q += G(Math.hypot(x - a, y - b, z - c), r);
    return ss(0.3, 0.75, q * (0.65 + 0.7 * fbm(x * 22, y * 22, z * 22)));
  };
  const detalhe = (x, y, z) => {
    let d = fbm(x * 70, y * 70, z * 70) * 0.0011;
    if (y > 1.3 && y < 1.68 && z > -0.07 && Math.abs(x) > 0.025) {     // costelas descendo para a frente
      const ry = y + 0.07 * Math.max(0, z) / 0.11;
      d -= 0.0042 * Math.pow(Math.abs(Math.sin(ry / 0.036 * Math.PI)), 5) * ss(0.025, 0.06, Math.abs(x)) * ss(1.3, 1.36, y);
    }
    const q = y > 1.4 ? queima(x, y, z) : 0;
    if (q > 0.01) d -= q * (0.0018 + 0.0022 * fbm(x * 140, y * 140, z * 140));   // cicatriz queloide
    return d;
  };
  const base = SDF.campo(PARTES, CAV, detalhe);

  /* ---------- regiões e costuras ---------- */
  const REG = {
    cabeca: { dentro: (x, y, z) => Math.max(1.905 - y, Math.abs(x) - 0.16, Math.abs(z - 0.02) - 0.17), ext: (x, y, z) => Math.max(1.873 - y, Math.abs(x) - 0.17, Math.abs(z - 0.02) - 0.18), min: [-0.125, 1.862, -0.135], max: [0.125, 2.245, 0.145] }
  };
  for (const s of [-1, 1]) {
    const L = lado(s), b = BR[L], c = add(b.wr, mul(b.d, 0.1));
    const pts = [sub(b.wr, mul(b.d, 0.042)), add(b.wr, mul(b.d, 0.3))], lo = [1, 1, 1], hi = [-1, -1, -1];
    for (const p of pts) for (const a of [-0.075, 0.075]) for (const e of [-0.042, 0.042]) { const q = add(add(p, mul(b.w, a)), mul(b.v, e)); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i]); hi[i] = Math.max(hi[i], q[i]); } }
    REG['mao' + L] = { dentro: (x, y, z) => Math.max(-((x - b.wr[0]) * b.d[0] + (y - b.wr[1]) * b.d[1] + (z - b.wr[2]) * b.d[2]), Math.hypot(x - c[0], y - c[1], z - c[2]) - 0.25),
      ext: (x, y, z) => Math.max(-((x - b.wr[0]) * b.d[0] + (y - b.wr[1]) * b.d[1] + (z - b.wr[2]) * b.d[2]) - 0.032, Math.hypot(x - c[0], y - c[1], z - c[2]) - 0.27), min: lo, max: hi };
    const p = PE[L];
    REG['pe' + L] = { dentro: (x, y, z) => Math.max(y - 0.175, Math.abs(x - s * 0.115) - 0.12, Math.abs(z - 0.06) - 0.2), ext: (x, y, z) => Math.max(y - 0.207, Math.abs(x - s * 0.115) - 0.13, Math.abs(z - 0.06) - 0.21), min: [s * 0.115 - 0.075, -0.012, -0.1], max: [s * 0.115 + 0.075, 0.222, 0.225] };
  }
  const NREG = Object.keys(REG);
  const corpo = (x, y, z) => { let d = base(x, y, z); for (const k of NREG) d = Math.max(d, -REG[k].dentro(x, y, z)); return d; };
  const regiao = k => (x, y, z) => Math.max(base(x, y, z) - 0.0016, REG[k].ext(x, y, z));

  /* ---------- atributos por vértice: pesos, cor, superfície ---------- */
  const NB = bones.length;
  function atributos(m, sigmaMin) {
    const n = m.pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), cor = new Float32Array(n * 3), sup = new Float32Array(n * 4), pul = new Float32Array(n);
    const acc = new Float32Array(NB);
    for (let v = 0; v < n; v++) {
      const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2], nx = m.nrm[v * 3], ny = m.nrm[v * 3 + 1], nz = m.nrm[v * 3 + 2];
      let dmin = 1e9, perto = null;
      const ds = [];
      for (const p of base.vizinhas(x, y, z)) {
        const lb = Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.r; if (lb > dmin + 0.06) continue;
        const d = p.f(x, y, z); ds.push([p, d]); if (d < dmin) { dmin = d; perto = p; }
      }
      acc.fill(0); let fino = 0, pulso = 0;
      for (const [p, d] of ds) {
        const s = Math.max(p.k * 0.6, sigmaMin), w = Math.exp(-(d - dmin) / s); acc[IDX[p.osso]] += w;
        if (p.fino) fino = Math.max(fino, p.fino * w); if (p.pulso) pulso = Math.max(pulso, p.pulso * w);
      }
      const top = [];
      for (let b = 0; b < NB; b++) if (acc[b] > 1e-4) top.push([acc[b], b]);
      top.sort((a, b) => b[0] - a[0]); top.length = Math.min(4, top.length);
      const tot = top.reduce((a, t) => a + t[0], 0) || 1;
      top.forEach(([w, b], k) => { si[v * 4 + k] = b; sw[v * 4 + k] = w / tot; });
      // cavidades escuras pela própria distância (oclusão ambiente amostrada no campo)
      const a1 = base(x + nx * 0.008, y + ny * 0.008, z + nz * 0.008) / 0.008, a2 = base(x + nx * 0.03, y + ny * 0.03, z + nz * 0.03) / 0.03;
      const ao = Math.min(1, Math.max(0, 0.3 + 0.35 * a1 + 0.35 * a2));
      const q = queima(x, y, z), mot = fbm(x * 9 + 3, y * 9, z * 9), liv = ss(0.55, 0.05, y) * 0.8 + (perto && perto.osso.startsWith('dedo') ? 0.35 : 0);
      let r = 0.37 + 0.05 * mot, g = 0.36 + 0.05 * mot, bl = 0.32 + 0.02 * mot;                   // cinza-esverdeado cadavérico
      r = r * (1 - 0.18 * liv) + 0.48 * 0.18 * liv; g = g * (1 - 0.26 * liv) + 0.36 * 0.26 * liv; bl = bl * (1 - 0.1 * liv) + 0.5 * 0.1 * liv;   // livores
      for (const k of ['E', 'D']) { const o = OLHO[k], dd = Math.hypot(x - o[0], y - o[1], z - o[2]); const t = G(dd - 0.022, 0.012) * 0.7; r = r * (1 - t) + 0.5 * t; g = g * (1 - t) + 0.27 * t; bl = bl * (1 - t) + 0.27 * t; }   // olheiras feridas
      let rough = CRIATURA_CFG.pele.rugosidade, wet = y > 1.95 ? 0.45 : 0.22;
      const boca = Math.hypot((x + 0.01) / 0.06, (y - 2.052) / 0.02, (z - 0.07) / 0.05) < 1.15 && ao < 0.62;
      if (q > 0) { const ch = ss(0.65, 0.95, q * fbm(x * 60, y * 60, z * 60) + 0.4 * q); r = r * (1 - q) + (0.6 - 0.4 * ch) * q; g = g * (1 - q) + (0.42 - 0.3 * ch) * q; bl = bl * (1 - q) + (0.4 - 0.28 * ch) * q; rough = rough * (1 - q) + 0.36 * q; wet = Math.max(wet, 0.55 * q); }
      if (boca) { r = 0.22; g = 0.05; bl = 0.05; rough = 0.22; wet = 0.95; }
      if (perto && perto.mat === 1) { r = 0.17; g = 0.14; bl = 0.095; rough = 0.3; wet = 0.35; }
      const k = 0.35 + 0.65 * ao;
      cor[v * 3] = r * k; cor[v * 3 + 1] = g * k; cor[v * 3 + 2] = bl * k;
      sup[v * 4] = rough; sup[v * 4 + 1] = wet; sup[v * 4 + 2] = Math.min(1, 0.18 + fino * 0.75); sup[v * 4 + 3] = q;
      pul[v] = pulso;
    }
    return { si, sw, cor, sup, pul };
  }

  // alvos de forma do rosto: pálpebra esquerda fechando, lábio direito repuxando, espasmo na bochecha
  function morfos(m) {
    const n = m.pos.length / 3, lid = new Float32Array(n * 3), rosn = new Float32Array(n * 3), tiq = new Float32Array(n * 3), o = OLHO.E;
    for (let v = 0; v < n; v++) {
      const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2];
      const dx = x - o[0], dy = y - o[1], dz = z - o[2], de = Math.hypot(dx, dy, dz);
      if (dy > -0.002 && dz > -0.006 && de < 0.034) {
        const f = G(Math.max(0, de - 0.02), 0.008) * ss(-0.002, 0.008, dy), a = -0.95 * f, c = Math.cos(a), s = Math.sin(a);
        lid[v * 3 + 1] = (dy * c - dz * s) - dy; lid[v * 3 + 2] = (dy * s + dz * c) - dz;
      }
      const dm = Math.hypot((x + 0.045) / 0.035, (y - 2.062) / 0.02, (z - 0.075) / 0.04);
      if (dm < 1.6 && y > 2.052) { const f = G(dm, 0.9); rosn[v * 3] = -0.003 * f; rosn[v * 3 + 1] = 0.006 * f; rosn[v * 3 + 2] = -0.004 * f; }
      const dt = Math.hypot(x - 0.045, y - 2.092, z - 0.072);
      if (dt < 0.03) { const f = G(dt, 0.014) * 0.0045; tiq[v * 3] = m.nrm[v * 3] * f; tiq[v * 3 + 1] = m.nrm[v * 3 + 1] * f + 0.001 * f / 0.0045; tiq[v * 3 + 2] = m.nrm[v * 3 + 2] * f; }
    }
    return [lid, rosn, tiq];
  }

  /* ---------- montagem das geometrias ---------- */
  function juntar(partes, comMorfos) {
    let nv = 0, ni = 0; for (const p of partes) { nv += p.pos.length / 3; ni += p.idx.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), cor = new Float32Array(nv * 3), sup = new Float32Array(nv * 4), pul = new Float32Array(nv), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), ind = new Uint32Array(ni);
    const mf = comMorfos ? [0, 1, 2].map(() => new Float32Array(nv * 3)) : null;
    let ov = 0, oi = 0;
    for (const p of partes) {
      const n = p.pos.length / 3;
      pos.set(p.pos, ov * 3); nor.set(p.nrm, ov * 3); cor.set(p.a.cor, ov * 3); sup.set(p.a.sup, ov * 4); pul.set(p.a.pul, ov); si.set(p.a.si, ov * 4); sw.set(p.a.sw, ov * 4);
      for (let i = 0; i < p.idx.length; i++) ind[oi + i] = p.idx[i] + ov;
      if (mf && p.morfos) p.morfos.forEach((m, k) => mf[k].set(m, ov * 3));
      ov += n; oi += p.idx.length;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    g.setAttribute('aSup', new THREE.BufferAttribute(sup, 4)); g.setAttribute('aPulso', new THREE.BufferAttribute(pul, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(ind, 1));
    if (mf) { g.morphAttributes.position = mf.map(a => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = true; }
    return g;
  }
  function pele(nivel) {
    const M = CRIATURA_CFG.malha, partes = [];
    const t0 = performance.now();
    const mc = SDF.superficie(corpo, [-0.76, 0.12, -0.2], [0.76, 1.86, 0.23], M.corpo[nivel]); mc.a = atributos(mc, 0.009); mc.nome = 'corpo'; partes.push(mc);
    for (const k of NREG) {
      const r = REG[k], h = k === 'cabeca' ? M.cabeca[nivel] : k.startsWith('mao') ? M.maos[nivel] : M.pes[nivel];
      const m = SDF.superficie(regiao(k), r.min, r.max, h); m.a = atributos(m, k === 'cabeca' ? 0.004 : 0.003);
      if (k === 'cabeca' && nivel === 0) m.morfos = morfos(m);
      m.nome = k;
      partes.push(m);
    }
    const g = juntar(partes, nivel === 0);
    g.userData.ms = performance.now() - t0; g.userData.regioes = partes.map(p => p.nome + ':' + p.idx.length / 3).join(' '); return g;
  }

  /* ---------- camisola hospitalar (casca deslocada do tronco + saia que se abre) ---------- */
  const ROUPA = PARTES.filter(p => p.roupa === 1);
  const tronco = SDF.campo(ROUPA, [], null);
  const camisolaCampo = (x, y, z) => {
    let d = tronco(x, y, z) - 0.012;
    if (y < 1.1) { const t = Math.max(0, 1.08 - y), rx = 0.168 + t * 0.15, rz = 0.13 + t * 0.12, e = Math.hypot(x / rx, z / rz); d = SDF.smin(d, (e - 1) * Math.min(rx, rz), 0.05); }
    return d;
  };
  function camisola(nivel) {
    const m = SDF.superficie(camisolaCampo, [-0.32, 0.6, -0.28], [0.32, 1.74, 0.28], CRIATURA_CFG.malha.camisola[nivel]);
    const n = m.pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), cor = new Float32Array(n * 3), pend = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2];
      // pesos: tronco pelo osso mais próximo; abaixo do quadril, a saia acompanha um pouco a coxa do mesmo lado
      let dmin = 1e9, osso = 'quadril'; for (const p of ROUPA) { const d = p.f(x, y, z); if (d < dmin) { dmin = d; osso = p.osso; } }
      const coxa = Math.min(0.55, Math.max(0, (1.0 - y) / 0.32) * 0.55) * ss(0.0, 0.08, Math.abs(x));
      si[v * 4] = IDX[osso]; sw[v * 4] = 1 - coxa; si[v * 4 + 1] = IDX[x < 0 ? 'coxaD' : 'coxaE']; sw[v * 4 + 1] = coxa;
      pend[v] = Math.min(1, Math.max(0, (1.02 - y) / 0.36));
      const s1 = fbm(x * 7, y * 7, z * 7), s2 = fbm(x * 18 + 4, y * 18, z * 18), suj = ss(1.0, 0.65, y) * 0.5 + (z < 0 ? 0.15 : 0);
      let r = 0.4 + 0.05 * s1, g = 0.4 + 0.04 * s1, b = 0.34 + 0.03 * s1;
      const am = ss(0.55, 0.75, s2) * 0.7; r = r * (1 - am) + 0.62 * am; g = g * (1 - am) + 0.52 * am; b = b * (1 - am) + 0.25 * am;        // manchas de formol
      const sg = ss(0.6, 0.8, fbm(x * 11 + 9, y * 11, z * 11)) * (0.4 + suj); r = r * (1 - sg) + 0.25 * sg; g = g * (1 - sg) + 0.06 * sg; b = b * (1 - sg) + 0.04 * sg;   // sangue seco
      const k = 1 - suj * 0.45; cor[v * 3] = r * k; cor[v * 3 + 1] = g * k; cor[v * 3 + 2] = b * k;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    g.setAttribute('aPend', new THREE.BufferAttribute(pend, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    return g;
  }

  /* ---------- acessórios rígidos: coleira, algemas, ataduras, olhos e dentes ---------- */
  function rigido(geo, osso, cor) {
    const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { si[i * 4] = IDX[osso]; sw[i * 4] = 1; c[i * 3] = cor[0]; c[i * 3 + 1] = cor[1]; c[i * 3 + 2] = cor[2]; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return geo;
  }
  const alinhar = (geo, c, eixo) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...nrm(eixo))); geo.applyQuaternion(q); geo.translate(c[0], c[1], c[2]); return geo; };
  // raio do membro em torno de um eixo, medido no próprio campo
  const raioEm = (c, eixo) => { const e = nrm(eixo), t = nrm(cross(e, Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); let soma = 0; for (let a = 0; a < 8; a++) { const ang = a / 8 * Math.PI * 2, dir = add(mul(t, Math.cos(ang)), mul(cross(e, t), Math.sin(ang))); let r = 0.005; while (r < 0.12 && base(...add(c, mul(dir, r))) < 0) r += 0.001; soma += r; } return soma / 8; };
  function anel(c, eixo, larg, folga, osso, seg = 28) {
    const r = raioEm(c, eixo) + folga, g = new THREE.CylinderGeometry(r, r * 1.02, larg, seg, 2, false), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + (ruido(p.getX(i) * 60, p.getY(i) * 60, p.getZ(i) * 60) * 0.04); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals(); return rigido(alinhar(g, c, eixo), osso, [1, 1, 1]);
  }
  function acessorios() {
    const couro = [], metal = [], gaze = [];
    couro.push(anel([0, 1.885, 0.019], [0, 1, 0.08], 0.042, 0.0065, 'pescoco2', 36));
    metal.push(rigido(alinhar(new THREE.TorusGeometry(0.012, 0.0028, 6, 14), [0.0, 1.885, 0.068], [0, 0, 1]), 'pescoco2', [1, 1, 1]));
    for (const s of [-1, 1]) {
      const L = lado(s), b = BR[L], c = sub(b.wr, mul(b.d, 0.018));
      couro.push(anel(c, b.d, 0.046, 0.0065, 'cotovelo' + L));
      metal.push(rigido(alinhar(new THREE.TorusGeometry(0.011, 0.0026, 6, 14), add(c, mul(b.v, -0.034)), b.v), 'cotovelo' + L, [1, 1, 1]));
      const p = PE[L];
      for (let k = 0; k < 3; k++) {
        const c2 = [p.an[0] + s * 0.002, 0.15 + k * 0.024, p.an[2] + 0.003], g = anel(c2, [rand(-.12, .12), 1, rand(-.15, .15)], 0.026, 0.004 + k * 0.0015, 'joelho' + L, 24);
        const cc = g.attributes.color; for (let i = 0; i < cc.count; i++) { const sj = 0.55 + 0.35 * Math.random() * 0.3 + (fbm(i * 0.3, k, s) * 0.2); cc.setXYZ(i, 0.78 * sj, 0.74 * sj, 0.62 * sj); }
        gaze.push(g);
      }
    }
    const juntaG = arr => { const g = mergeGeos(arr); return g; };
    return { couro: juntaG(couro), metal: juntaG(metal), gaze: juntaG(gaze) };
  }
  function mergeGeos(arr) {
    const attrs = ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight'], out = new THREE.BufferGeometry();
    const geos = arr.map(g => g.index ? g.toNonIndexed() : g);
    for (const a of attrs) {
      if (!geos.every(g => g.attributes[a])) continue;
      const it = geos[0].attributes[a].itemSize, T = geos[0].attributes[a].array.constructor, tot = geos.reduce((s, g) => s + g.attributes[a].array.length, 0), arrOut = new T(tot);
      let o = 0; for (const g of geos) { arrOut.set(g.attributes[a].array, o); o += g.attributes[a].array.length; }
      out.setAttribute(a, new THREE.BufferAttribute(arrOut, it));
    }
    return out;
  }
  function olhosEDentes() {
    const olhos = [];
    for (const k of ['E', 'D']) { const g = new THREE.SphereGeometry(RAIO_OLHO[k], 26, 18); g.translate(...OLHO[k]); olhos.push(rigido(g, 'olho' + k, [1, 1, 1])); }
    const dentes = [];
    const fileira = (y, osso, alt, falta, sinal) => {
      for (let i = 0; i < 14; i++) {
        if (falta.includes(i)) continue;
        const x = -0.036 + i * 0.0054 + rand(-0.0006, 0.0006), z = 0.081 - (x * x) * 18 - 0.002, h = alt * rand(0.7, 1.15) * (i === 4 || i === 9 ? 1.25 : 1);
        const g = new THREE.BoxGeometry(0.0046, h, 0.0042, 1, 2, 1), p = g.attributes.position;
        for (let j = 0; j < p.count; j++) { const ty = p.getY(j) * sinal; if (ty < 0) { p.setX(j, p.getX(j) * 0.62); p.setZ(j, p.getZ(j) * 0.7); } }
        g.rotateZ(rand(-0.25, 0.25)); g.rotateX(rand(-0.15, 0.2)); g.rotateY(Math.atan2(x, 0.05));
        g.translate(x, y - sinal * h * 0.45, z); g.computeVertexNormals();
        const tom = rand(0.32, 0.6), podre = Math.random() < 0.35 ? 0.4 : 1;
        dentes.push(rigido(g, osso, [0.82 * tom * podre, 0.74 * tom * podre, 0.52 * tom * podre]));
      }
    };
    fileira(2.0565, 'cabeca', 0.0095, [1, 6, 11, 12, 13], 1);
    fileira(2.0445, 'mandibula', 0.008, [0, 3, 7, 12, 13], -1);
    const go = mergeGeos(olhos), gd = mergeGeos(dentes);
    return { go, gd };
  }

  /* ---------- criação das malhas ---------- */
  const MAT = { pele: CRIATURA_MAT.pele(), camisola: CRIATURA_MAT.camisola(), couro: CRIATURA_MAT.couro(), metal: CRIATURA_MAT.metal(), gaze: CRIATURA_MAT.gaze(), olho: CRIATURA_MAT.olho(), dentes: CRIATURA_MAT.dentes() };
  CRIATURA_MAT.U.uOmbroD.value.set(...BR.D.sh); CRIATURA_MAT.U.uOmbroE.value.set(...BR.E.sh);
  C.mat = MAT;
  const skinned = (geo, mat, sombra = true) => {
    const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false;
    C.root.add(m); m.bind(C.esqueleto, new THREE.Matrix4()); C.malhas.push(m); return m;
  };
  C.gerar = () => {
    if (C.pronto) return;
    const t0 = performance.now();
    const g0 = pele(0), g1 = pele(1);
    C.pele = skinned(g0, MAT.pele); C.peleLod = skinned(g1, MAT.pele); C.peleLod.visible = false;
    C.pele.morphTargetInfluences = [0, 0, 0];
    const gc = camisola(0); C.camisola = skinned(gc, MAT.camisola.m); C.camisola.customDepthMaterial = MAT.camisola.prof;
    const ac = acessorios(); skinned(ac.couro, MAT.couro); skinned(ac.metal, MAT.metal, false); skinned(ac.gaze, MAT.gaze);
    const od = olhosEDentes(); C.olhos = skinned(od.go, MAT.olho, false); skinned(od.gd, MAT.dentes, false);
    C.tris = [g0, g1].map(g => g.index.count / 3); C.regioes = g0.userData.regioes;
    C.msGeracao = performance.now() - t0; C.pronto = true;
  };
  // brilho refletido dos olhos (enxerga no escuro) — fraco, só quando a lanterna bate no rosto
  C.eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: 0xdfffe8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  C.eyeGlow.scale.set(0.06, 0.022, 1); C.eyeGlow.position.set(0, OLHO.E[1] - BIND.cabeca[1], OLHO.E[2] - BIND.cabeca[2] + 0.02); C.head.add(C.eyeGlow);
  C.luzNosOlhos = (k, dt) => { CRIATURA_MAT.U.uPupila.value = lerp(CRIATURA_MAT.U.uPupila.value, k > 0 ? 0.35 : 1.15, Math.min(1, dt * 6)); C.eyeGlow.material.opacity = k * 0.22; };
}
