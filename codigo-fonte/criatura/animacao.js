/* ---------------------------------------------------------------
   CRIATURA · animação esquelética procedural em camadas
   1. marcha: ciclo de passos com pés (e mãos, no galope) travados no chão por IK
   2. corpo: tronco curvado, assimetria de ombros, respiração irregular, inércia dos braços
   3. cabeça e olhos: rastreamento independente, sacadas, estrabismo, cabeça tombada
   4. rosto: mandíbula deslocada, pálpebra caída que não pisca direito, rosnado, tiques
   5. espasmos e imobilidade total; ações (escutar, espiar, recuar, bote, gritar)
   --------------------------------------------------------------- */
const ANIM = (() => {
  const O = C.ossos, B = C.bind, PT = C.pontas, MARCHAS = CRIATURA_CFG.marcha, CA = CRIATURA_CFG.anim, U = CRIATURA_MAT.U;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), vb = n => V(...B[n]);
  const REST = {}; for (const n in O) { const a = B[n], b = PT[n] || [a[0], a[1] + 0.1, a[2]]; REST[n] = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); }
  const COMP = n => V(...(PT[n])).distanceTo(vb(n));
  const UP = V(0, 1, 0), FRENTE = V(0, 0, 1);
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qw = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
  const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
  const ruido1 = (t, s) => SDF.ruido(t, s * 7.31, s * 1.7);

  // estado
  const S = {
    pos: V(), vel: V(), velS: V(), v: 0, yaw: 0, fase: 0, marcha: 'parado', P: { ...MARCHAS.parado, manca: 0 }, bracoApoio: 0,
    respira: 0, respFreq: 0.25, respAmp: 1, congelado: 0, parado: 0, espasmos: [], proxEspasmo: 3, acaoK: 0, acao: null,
    olhar: V(), olharK: 0, cab: { yaw: 0, pitch: 0, roll: 0 }, rigidezCab: 4, olhos: { E: V(), D: V(), alvo: V(), prox: 0 },
    palpebra: 0.3, piscar: 0, proxPiscar: 6, mand: 0.12, agito: 0, paredeK: [0, 0], parede: [V(), V()], init: false
  };
  const membros = [];
  for (const L of ['E', 'D']) {
    const s = L === 'E' ? 1 : -1;
    membros.push({ L, s, tipo: 'perna', o1: 'coxa' + L, o2: 'joelho' + L, o3: 'pe' + L, plant: V(), lift: V(), pouso: V(), atual: V(), apoio: true });
    membros.push({ L, s, tipo: 'mao', o1: 'ombro' + L, o2: 'cotovelo' + L, o3: 'mao' + L, plant: V(), lift: V(), pouso: V(), atual: V(), apoio: true, mola: V(), molaV: V() });
  }
  const OFS = { biped: { pernaE: 0, pernaD: 0.5, maoE: 0.5, maoD: 0 }, galope: { pernaE: 0, pernaD: 0.1, maoE: 0.5, maoD: 0.62 }, rastejar: { pernaE: 0, maoD: 0.08, pernaD: 0.5, maoE: 0.58 } };

  /* ---------- utilidades de pose ---------- */
  const lado = yaw => V(Math.cos(yaw), 0, -Math.sin(yaw)), frente = yaw => V(Math.sin(yaw), 0, Math.cos(yaw));
  function base(dir, side, out) {   // base ortonormal (dir, side, dir×side)
    const d = t4.copy(dir).normalize(), s2 = t5.copy(side).addScaledVector(d, -side.dot(d)).normalize(), w = V().crossVectors(d, s2);
    return out.makeBasis(d, s2, w);
  }
  // gira o osso para que sua direção de repouso aponte para "dir" (com rolagem definida por "side"); devolve o quaternion de mundo
  function mirar(osso, dir, side, restSide, paiQ) {
    base(REST[osso], restSide, m1); base(dir, side, m2);
    qw.setFromRotationMatrix(m2.multiply(m1.transpose()));
    O[osso].quaternion.copy(q1.copy(paiQ).invert().multiply(qw));
    return qw.clone();
  }
  const qMundo = osso => O[osso].getWorldQuaternion(new THREE.Quaternion());
  const pMundo = (osso, out = V()) => O[osso].getWorldPosition(out);
  // IK de dois ossos: raiz em o1, joelho/cotovelo em o2, ponta em alvo; "polo" define para onde a articulação dobra
  function ik(o1, o2, alvo, polo, restPolo) {
    const A = pMundo(o1), a = COMP(o1), b = COMP(o2);
    const AT = t1.copy(alvo).sub(A); let d = AT.length(); const dir = AT.normalize().clone();
    d = Math.min(Math.max(d, Math.abs(a - b) + 0.01), a + b - 0.002);
    const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const dobra = t2.copy(polo).addScaledVector(dir, -polo.dot(dir)); if (dobra.lengthSq() < 1e-6) dobra.set(0, 0, 1); dobra.normalize();
    const J = A.clone().addScaledVector(dir, a * cosA).addScaledVector(dobra, a * sinA), T = A.clone().addScaledVector(dir, d);
    const side = V().crossVectors(dir, dobra).normalize();
    const restSide1 = V().crossVectors(REST[o1], restPolo).normalize(), restSide2 = V().crossVectors(REST[o2], restPolo).normalize();
    const paiQ = qMundo(o1).multiply(q2.copy(O[o1].quaternion).invert());
    const w1 = mirar(o1, J.clone().sub(A), side, restSide1, paiQ);
    mirar(o2, T.clone().sub(J), side, restSide2, w1);
    O[o1].updateMatrixWorld(true);
    return { J, T };
  }
  const suav = (osso, alvo, k, dt) => O[osso].quaternion.slerp(alvo, 1 - Math.exp(-k * dt));
  const qEuler = (p, y, r) => new THREE.Quaternion().setFromEuler(eu.set(p, y, r, 'YXZ'));

  /* ---------- marcha ---------- */
  function escolherMarcha(st, dist) {
    const rg = regionAt(...cellOf(AI.pos));
    const rasteja = UNDER.has(rg) && rg !== 'patio' && st !== 'sunwalk' && st !== 'dying';
    if (st === 'dying' || st === 'dead') return 'parado';
    if (rasteja) return 'rastejar';
    if ((st === 'chase' || st === 'recoil') && S.v > 3.2) return st === 'chase' && dist > 3.2 ? 'galope' : 'correr';
    if (['stalk', 'observe', 'peek', 'withdraw', 'listen'].includes(st) || (st === 'hunt' && S.v < 2.5) || AI.ambush) return 'espreitar';
    return S.v > 0.15 ? 'andar' : 'parado';
  }
  const ofsDe = m => m === 'galope' ? OFS.galope : m === 'rastejar' ? OFS.rastejar : OFS.biped;
  const usaMaos = m => m === 'galope' || m === 'rastejar';
  function homeDe(mb, yaw, at) {
    const P = S.P, f = frente(yaw), l = lado(yaw), o = at.clone();
    if (mb.tipo === 'perna') { const zf = S.marcha === 'galope' ? -0.14 : S.marcha === 'rastejar' ? -0.28 : 0; o.addScaledVector(l, mb.s * P.largura).addScaledVector(f, zf + 0.04); }
    else o.addScaledVector(l, mb.s * 0.25).addScaledVector(f, S.marcha === 'rastejar' ? 0.5 : 0.66);
    o.y = 0; return o;
  }
  function passos(dt) {
    const P = S.P, ofs = ofsDe(S.marcha), maos = usaMaos(S.marcha), ciclo = P.passada / Math.max(S.v, 0.35);
    const precisaAjuste = membros.some(mb => (mb.tipo === 'perna' || maos) && (!mb.apoio || mb.plant.distanceTo(homeDe(mb, S.yaw, S.pos)) > 0.24));
    if (S.v > 0.08) S.fase += S.v * dt / P.passada;
    else if (precisaAjuste) S.fase += dt * 1.1;
    for (const mb of membros) {
      if (mb.tipo === 'mao' && !maos) { mb.apoio = true; mb.plant.copy(homeDe(mb, S.yaw, S.pos)); continue; }
      const phi = ((S.fase + ofs[mb.tipo + mb.L]) % 1 + 1) % 1, duty = P.apoio * (mb.tipo === 'perna' && mb.L === 'D' ? 1 + (P.manca || 0) * 0.12 : 1);
      const emApoio = phi < duty;
      if (emApoio && !mb.apoio) { mb.apoio = true; mb.plant.copy(mb.pouso); CRIATURA_AUDIO.passo(S.marcha, mb.plant, mb.tipo); }
      if (!emApoio && mb.apoio) { mb.apoio = false; mb.lift.copy(mb.plant); }
      if (mb.apoio) { mb.atual.copy(mb.plant); continue; }
      const t = (phi - duty) / (1 - duty), resto = (1 - t) * (1 - duty) * ciclo;
      const prev = S.pos.clone().addScaledVector(S.velS, resto + duty * ciclo * 0.5);
      mb.pouso.copy(homeDe(mb, S.yaw, prev));
      const e = t * t * (3 - 2 * t), arrasta = mb.tipo === 'perna' && mb.L === 'D' ? (P.manca || 0) : 0;
      mb.atual.lerpVectors(mb.lift, mb.pouso, e); mb.atual.y = Math.sin(Math.PI * t) * P.passo * (1 - arrasta * 0.75);
    }
  }

  /* ---------- espasmos ---------- */
  const ESP = [
    () => ({ osso: 'cabeca', eixo: V(0, 0, 1), amp: rand(0.25, 0.45) * (Math.random() < 0.5 ? -1 : 1), dur: rand(0.4, 0.8) }),
    () => ({ osso: 'pescoco2', eixo: V(1, 0, 0), amp: rand(-0.3, -0.15), dur: rand(0.3, 0.6) }),
    () => ({ osso: 'claviculaE', eixo: V(1, 0.4, 0).normalize(), amp: rand(0.2, 0.35), dur: rand(0.35, 0.7) }),
    () => ({ osso: 'claviculaD', eixo: V(0, 0, 1), amp: rand(-0.25, -0.12), dur: rand(0.3, 0.6) }),
    () => ({ osso: 'coluna2', eixo: V(0, 1, 0), amp: rand(-0.18, 0.18), dur: rand(0.25, 0.5) }),
    () => ({ dedos: rand(-0.55, -0.3), dur: rand(0.3, 0.6), osso: 'maoE', eixo: V(1, 0, 0), amp: 0 })
  ];
  function espasmos(dt) {
    S.proxEspasmo -= dt * (1 + S.agito * 1.5);
    if (S.proxEspasmo <= 0 && S.congelado <= 0) {
      S.proxEspasmo = rand(...CA.espasmoIntervalo); const e = pick(ESP)(); e.t = 0; S.espasmos.push(e);
      CRIATURA_AUDIO.estalo(pMundo(e.osso)); if (C.pele && C.pele.morphTargetInfluences && Math.random() < 0.6) S.tique = 1;
    }
    for (const e of S.espasmos) e.t += dt;
    S.espasmos = S.espasmos.filter(e => e.t < e.dur);
  }
  const envelope = e => Math.min(1, e.t / 0.045) * Math.exp(-Math.max(0, e.t - 0.045) / (e.dur * 0.35));

  /* ---------- quadro ---------- */
  const _a = V(), _b = V();
  function atualizar(dt, time) {
    const st = AI.state;
    if (!C.pronto) return;
    dt = Math.min(dt, 0.05);
    // raiz e velocidade estimada pela posição real (funciona também quando outros sistemas movem a criatura)
    if (!S.init) { S.pos.copy(AI.pos); S.yaw = AI.yaw; for (const mb of membros) { mb.plant.copy(homeDe(mb, S.yaw, S.pos)); mb.atual.copy(mb.plant); if (mb.mola) mb.mola.copy(pMundo(mb.o3)); } S.init = true; }
    const novo = t3.set(AI.pos.x, 0, AI.pos.z);
    if (novo.distanceTo(S.pos) > 2.5) { S.pos.copy(novo); for (const mb of membros) { mb.plant.copy(homeDe(mb, AI.yaw, S.pos)); mb.atual.copy(mb.plant); mb.apoio = true; if (mb.mola) mb.mola.set(0, 0, 0); } S.velS.set(0, 0, 0); }
    S.vel.copy(novo).sub(S.pos).divideScalar(Math.max(dt, 1e-3)); S.pos.copy(novo);
    S.velS.lerp(S.vel, 1 - Math.exp(-dt * 8)); S.v = S.velS.length();
    S.yaw = AI.yaw;
    const morrendo = st === 'dying';
    C.root.position.x = S.pos.x; C.root.position.z = S.pos.z; if (!morrendo) C.root.position.y = C.ajusteY || 0;
    C.root.rotation.y = S.yaw;

    // marcha alvo e mistura dos parâmetros
    const dist = AI.pos.distanceTo(P.pos), alvoM = escolherMarcha(st, dist);
    if (alvoM !== S.marcha) { const antes = usaMaos(S.marcha), depois = usaMaos(alvoM); S.marcha = alvoM; if (antes !== depois) for (const mb of membros) if (mb.tipo === 'mao') mb.apoio = true; }
    const alvoP = MARCHAS[S.marcha], km = 1 - Math.exp(-dt * 3.2);
    for (const k of ['quadril', 'tronco', 'passada', 'apoio', 'passo', 'largura']) S.P[k] += (alvoP[k] - S.P[k]) * km;
    S.P.manca += ((alvoP.manca || 0) - S.P.manca) * km;
    S.bracoApoio += ((usaMaos(S.marcha) ? 1 : 0) - S.bracoApoio) * (1 - Math.exp(-dt * 4));
    passos(dt);

    // estados de humor: agitação, imobilidade, respiração
    const agitado = st === 'chase' || st === 'recoil' || AI.ignition ? 1 : st === 'hunt' || st === 'search' ? 0.5 : 0.15;
    S.agito += (agitado - S.agito) * (1 - Math.exp(-dt * 2));
    if (S.v < 0.1 && !morrendo) S.parado += dt; else { S.parado = 0; S.congelado = 0; }
    if (S.parado > 0.6 && S.parado - dt <= 0.6 && Math.random() < CA.congelarChance * (st === 'observe' || st === 'patrol' ? 1.5 : 0.6)) S.congelado = rand(2.5, 6);
    if (S.congelado > 0) S.congelado -= dt;
    const vivo = S.congelado > 0 ? 0 : 1;
    S.respFreq += ((0.22 + S.agito * 0.95) - S.respFreq) * dt;
    const antesR = Math.sin(S.respira);
    S.respira += dt * Math.PI * 2 * S.respFreq * (0.75 + 0.5 * ruido1(time * 0.4, 3) * 0.5 + 0.25) * vivo;
    const resp = Math.sin(S.respira) * (0.6 + 0.4 * ruido1(time * 0.3, 9)) * vivo;
    if (antesR < 0 && Math.sin(S.respira) >= 0) CRIATURA_AUDIO.respiracao(true, S.agito); if (antesR > 0 && Math.sin(S.respira) <= 0) CRIATURA_AUDIO.respiracao(false, S.agito);
    espasmos(dt);

    // ação (camada por cima da locomoção)
    if (AI.acao !== S.acao && S.acaoK < 0.05) S.acao = AI.acao;
    S.acaoK += ((AI.acao && AI.acao === S.acao ? 1 : 0) - S.acaoK) * (1 - Math.exp(-dt * (S.acao === 'bote' ? 14 : 5)));
    const A = S.acaoK, ac = S.acao;

    /* --- tronco --- */
    const P2 = S.P, ph = S.fase * Math.PI * 2, mov = Math.min(1, S.v / 1.5) * vivo, n = (f, s) => ruido1(time * f, s) * vivo;
    let tronco = P2.tronco + n(0.23, 1) * 0.06, rolar = Math.sin(ph) * 0.05 * mov, torcer = Math.sin(ph) * 0.08 * mov;
    let quadrilY = P2.quadril - Math.abs(Math.sin(ph * 2)) * 0.03 * mov;
    if (P2.manca > 0.1) { const mD = membros.find(m => m.tipo === 'perna' && m.L === 'D'); if (mD.apoio) { quadrilY -= 0.035 * P2.manca * mov; rolar += 0.06 * P2.manca * mov; } }
    let deslocX = 0;
    if (ac === 'recuo') { tronco -= 0.55 * A; }
    if (ac === 'espiar') { rolar += -(AI.lado || 1) * 0.12 * A; deslocX = (AI.lado || 1) * 0.1 * A; }
    if (ac === 'bote') tronco += 0.35 * A;
    if (morrendo) { quadrilY = lerp(quadrilY, 0.55, Math.min(1, AI.t * 0.4)); tronco += Math.min(0.6, AI.t * 0.2); }
    O.quadril.position.set(deslocX, quadrilY, 0);
    const kT = 6, alvoQuadril = qEuler(tronco * 0.22, torcer, rolar);
    suav('quadril', alvoQuadril, kT, dt);
    suav('coluna1', qEuler(tronco * 0.22 + n(0.31, 2) * 0.05 - resp * 0.01, -torcer * 0.5, -rolar * 0.6 + n(0.17, 3) * 0.04), kT, dt);
    suav('coluna2', qEuler(tronco * 0.26 + n(0.27, 4) * 0.05 + resp * 0.02, -torcer * 0.4, 0.04 - rolar * 0.4 + (ac === 'espiar' ? -(AI.lado || 1) * 0.3 * A : 0)), kT, dt);
    suav('peito', qEuler(tronco * 0.3 + resp * 0.03 + n(0.19, 5) * 0.04, -torcer * 0.3, 0.05 + (ac === 'espiar' ? -(AI.lado || 1) * 0.3 * A : 0)), kT, dt);
    suav('claviculaD', qEuler(0.05, 0.04, -0.14 - resp * 0.03 + n(0.4, 6) * 0.04), 7, dt);       // ombro direito alto
    suav('claviculaE', qEuler(0.18, -0.1, -0.08 + resp * 0.02 + n(0.36, 7) * 0.04), 7, dt);       // esquerdo caído e à frente

    /* --- olhar: para onde a cabeça aponta --- */
    const alvoOlhar = AI.olharPara || (AI.canSee || st === 'chase' || st === 'observe' || st === 'peek' || st === 'stalk' ? camera.position : null);
    if (alvoOlhar) { if (S.olhar.distanceTo(alvoOlhar) > 1.5 && S.olharK > 0.5) S.rigidezCab = 18; S.olhar.lerp(alvoOlhar, 1 - Math.exp(-dt * 10)); S.olharK = Math.min(1, S.olharK + dt * 2); }
    else { S.olharK = Math.max(0, S.olharK - dt * 0.8); if (Math.random() < dt * 0.3) S.olhar.copy(S.pos).addScaledVector(frente(S.yaw + rand(-1.2, 1.2)), 6).setY(rand(0.6, 1.8)); }
    S.rigidezCab += (3.5 - S.rigidezCab) * dt * 2.5;
    C.root.updateMatrixWorld(true);
    const cabP = pMundo('pescoco2'), rel = t3.copy(S.olhar).sub(cabP);
    const fy = frente(S.yaw), ly = lado(S.yaw);
    const yawRel = Math.max(-CA.giroCabecaMax, Math.min(CA.giroCabecaMax, Math.atan2(rel.dot(ly), rel.dot(fy)))), pitchRel = Math.atan2(rel.y, Math.hypot(rel.dot(fy), rel.dot(ly)));
    const fazOlhar = S.olharK * (ac === 'recuo' ? 0.2 : 1);
    let hy = yawRel * fazOlhar + n(0.21, 11) * 0.12 * (1 - fazOlhar), hp = pitchRel * fazOlhar, hr = CA.inclinacaoCabeca + n(0.13, 12) * 0.1;
    if (ac === 'escutar') { hr += 0.45 * A * Math.sign(yawRel || 1); hp -= 0.1 * A; }
    if (ac === 'recuo') { hy += 0.9 * A; hp -= 0.4 * A; hr += 0.2 * A * Math.sin(time * 40); }
    if (ac === 'gritar') { hp += 0.35 * A; }
    if (ac === 'espiar') hr += (AI.lado || 1) * 0.25 * A;
    // o pescoço compensa a curvatura do tronco e projeta a cabeça para a frente (feito urubu)
    const comp = -tronco * 0.95, proj = 0.25 + S.agito * 0.2;
    // eixo +y local da coluna gira o corpo; a cabeça usa yaw positivo para o lado +x dele
    suav('pescoco1', qEuler(proj + comp * 0.3 - hp * 0.25, hy * 0.25, hr * 0.15), S.rigidezCab, dt);
    suav('pescoco2', qEuler(comp * 0.35 - hp * 0.3 - proj * 0.4, hy * 0.3, hr * 0.25), S.rigidezCab, dt);
    suav('cabeca', qEuler(comp * 0.35 - hp * 0.45 - proj * 0.6, hy * 0.45, hr * 0.6), S.rigidezCab * 1.3, dt);
    // espasmos por cima
    for (const e of S.espasmos) if (e.amp && O[e.osso]) O[e.osso].quaternion.multiply(q1.setFromAxisAngle(e.eixo, e.amp * envelope(e)));

    /* --- pernas: IK até os pés travados --- */
    C.root.updateMatrixWorld(true);
    let excesso = 0;
    for (const mb of membros) if (mb.tipo === 'perna') { const al = t1.copy(mb.atual).setY(mb.atual.y + 0.085); excesso = Math.max(excesso, pMundo(mb.o1).distanceTo(al) - (COMP(mb.o1) + COMP(mb.o2)) * 0.985); }
    if (excesso > 0) { O.quadril.position.y -= excesso; C.root.updateMatrixWorld(true); }
    for (const mb of membros) {
      if (mb.tipo !== 'perna') continue;
      const alvo = mb.atual.clone().setY(mb.atual.y + 0.085), polo = frente(S.yaw).addScaledVector(lado(S.yaw), mb.s * 0.35).add(V(0, 0.1, 0));
      if (S.marcha === 'rastejar') polo.add(V(0, -0.6, 0));
      ik(mb.o1, mb.o2, alvo, polo, FRENTE);
      const qJ = qMundo(mb.o2), pe = frente(S.yaw + mb.s * 0.14); pe.y = mb.apoio ? -0.18 : -0.45 - (S.marcha === 'galope' ? 0.4 : 0);
      mirar(mb.o3, pe.normalize(), lado(S.yaw + mb.s * 0.14), V(1, 0, 0), qJ);
    }

    /* --- braços: pêndulo com mola, balanço, apoio no chão, parede, ações --- */
    C.root.updateMatrixWorld(true);
    const fw = frente(S.yaw), lw = lado(S.yaw);
    for (const mb of membros) {
      if (mb.tipo !== 'mao') continue;
      const ombro = pMundo(mb.o1), compB = COMP(mb.o1) + COMP(mb.o2);
      // âncora do pêndulo: pende do ombro, um pouco para fora e à frente
      const anc = ombro.clone().addScaledVector(V(0, -1, 0), compB * 0.9).addScaledVector(fw, 0.06 + S.P.tronco * 0.1).addScaledVector(lw, mb.s * 0.07);
      if (S.marcha === 'correr') anc.addScaledVector(fw, Math.sin(ph + (mb.s > 0 ? Math.PI : 0)) * 0.38).add(V(0, 0.12, 0));
      if (S.marcha === 'espreitar') anc.copy(ombro).addScaledVector(fw, 0.38).add(V(0, -0.5, 0)).addScaledVector(lw, mb.s * 0.12);
      if (S.marcha === 'andar') anc.addScaledVector(fw, Math.sin(ph + (mb.s > 0 ? Math.PI : 0)) * 0.12 * mov);
      const k = 55, c = 8.5, acc = t2.copy(anc).sub(mb.mola).multiplyScalar(k).addScaledVector(mb.molaV, -c);
      if (mb.mola.lengthSq() === 0) mb.mola.copy(anc);
      mb.molaV.addScaledVector(acc, dt); mb.mola.addScaledVector(mb.molaV, dt);
      let alvo = mb.mola.clone();
      // mão no chão (galope / rastejar)
      if (S.bracoApoio > 0.02) alvo.lerp(mb.atual.clone().setY(mb.atual.y + 0.06), S.bracoApoio);
      // mão raspando a parede ao andar devagar
      const ip = mb.s > 0 ? 0 : 1, querParede = (S.marcha === 'andar' || S.marcha === 'espreitar') && S.v > 0.25 && S.v < 3 && !ac;
      let tocando = false;
      if (querParede) {
        const ini = S.pos.clone().setY(1.1);
        for (let r = 0.3; r <= 1.05; r += 0.07) { const pp = ini.clone().addScaledVector(lw, mb.s * r); if (isWall(...cellOf(pp))) { S.parede[ip].copy(pp).addScaledVector(lw, -mb.s * 0.035).addScaledVector(fw, 0.22); tocando = true; break; } }
      }
      S.paredeK[ip] += ((tocando ? 1 : 0) - S.paredeK[ip]) * (1 - Math.exp(-dt * 3));
      if (S.paredeK[ip] > 0.01) alvo.lerp(S.parede[ip], S.paredeK[ip]);
      // ações
      if (ac === 'recuo') alvo.lerp(pMundo('cabeca').addScaledVector(fw, 0.16).addScaledVector(lw, mb.s * 0.05).add(V(0, 0.08, 0)), A);
      if (ac === 'bote') alvo.lerp(camera.position.clone().addScaledVector(lw, mb.s * 0.32).add(V(0, -0.05, 0)), A);
      if (ac === 'espiar' && mb.s === (AI.lado || 1) && AI.borda) alvo.lerp(AI.borda, A);
      if (ac === 'gritar') alvo.lerp(ombro.clone().addScaledVector(lw, mb.s * 0.55).add(V(0, -0.35, 0)), A * 0.7);
      const polo = fw.clone().multiplyScalar(-0.7).addScaledVector(lw, mb.s * 0.9).add(V(0, S.bracoApoio * 0.5, 0));
      ik(mb.o1, mb.o2, alvo, polo, V(0, 0, -1));
      // mão: segue o antebraço; no chão, palma para baixo e garras para a frente
      const qA = qMundo(mb.o2), dirM = t3.copy(REST[mb.o2]).applyQuaternion(qA);
      if (S.bracoApoio > 0.3) dirM.lerp(fw.clone().add(V(0, -0.6, 0)).normalize(), S.bracoApoio).normalize();
      if (tocando) dirM.lerp(fw.clone().add(V(0, -0.3, 0)), 0.6).normalize();
      const ladoM = V(...C.braco[mb.L].w).applyQuaternion(qA);
      mirar(mb.o3, dirM.clone(), ladoM.clone(), V(...C.braco[mb.L].w), qA);
      // dedos: curvatura própria de cada dedo, tensão por estado, garras no chão
      const tenso = ac === 'bote' || st === 'chase' ? 1 : 0, br = C.braco[mb.L];
      for (const f of ['i', 'm', 'a', 'p']) {
        const sd = f.charCodeAt(0) + (mb.s > 0 ? 0 : 50), eixo = V().crossVectors(REST['dedo' + mb.L + f + '1'], V(...br.v)).normalize();
        let cv = 0.28 + n(0.35 + sd * 0.003, sd) * 0.22 - tenso * 0.2 + S.bracoApoio * -0.1 + (tocando ? -0.15 : 0);
        for (const e of S.espasmos) if (e.dedos) cv += e.dedos * envelope(e);
        if (ac === 'recuo') cv += 0.5 * A;
        for (let j = 1; j <= 3; j++) suav('dedo' + mb.L + f + j, q1.setFromAxisAngle(eixo, cv * (j === 1 ? 0.8 : 1.15) + (j === 3 && S.bracoApoio > 0.5 ? 0.35 : 0)).clone(), 9, dt);
      }
      const eixoP = V().crossVectors(REST['polegar' + mb.L + '1'], V(...br.v)).normalize();
      for (let j = 1; j <= 3; j++) suav('polegar' + mb.L + j, q1.setFromAxisAngle(eixoP, 0.2 + n(0.3, mb.s * 9) * 0.15).clone(), 8, dt);
    }

    /* --- rosto: mandíbula, olhos, pálpebra, rosnado, tique --- */
    let mand = 0.1 + n(0.5, 20) * 0.03 + S.agito * 0.3 + (AI.stalking ? 0.3 : 0);
    if (ac === 'gritar' || ac === 'bote') mand = lerp(mand, 1.22, A);
    if (ac === 'recuo') mand = lerp(mand, 0.75, A);
    if (ac === 'escutar') mand = lerp(mand, 0.28, A);
    mand += resp * 0.04 + (S.agito > 0.6 ? Math.sin(time * 31) * 0.02 : 0);
    S.mand += (mand - S.mand) * (1 - Math.exp(-dt * (ac === 'bote' ? 20 : 8)));
    O.mandibula.quaternion.setFromEuler(eu.set(S.mand, 0.07 + n(0.2, 21) * 0.02, -0.05, 'YXZ'));
    // olhos: sacadas rápidas, o direito atrasa e diverge (estrabismo)
    S.olhos.prox -= dt;
    if (S.olhos.prox <= 0) { S.olhos.prox = rand(...CA.sacadaIntervalo) * (S.olharK > 0.5 ? 1.6 : 1); S.olhos.alvo.copy(S.olharK > 0.4 ? S.olhar : t1.copy(pMundo('cabeca')).addScaledVector(frente(S.yaw + rand(-0.9, 0.9)), 4).add(V(0, rand(-1, 0.5), 0))); if (S.olharK > 0.4) S.olhos.alvo.add(V(rand(-.05, .05), rand(-.05, .05), rand(-.05, .05))); }
    S.olhos.E.lerp(S.olhos.alvo, 1 - Math.exp(-dt * 30)); S.olhos.D.lerp(S.olhos.alvo, 1 - Math.exp(-dt * 9));
    for (const k of ['E', 'D']) {
      const o = O['olho' + k], loc = O.cabeca.worldToLocal(S.olhos[k].clone()).sub(o.position);
      const y = Math.max(-0.6, Math.min(0.6, Math.atan2(loc.x, loc.z) + (k === 'D' ? 0.07 : 0))), p = Math.max(-0.45, Math.min(0.45, -Math.atan2(loc.y, Math.hypot(loc.x, loc.z))));
      o.quaternion.setFromEuler(eu.set(p, y, 0, 'YXZ'));
    }
    if (C.pele && C.pele.morphTargetInfluences) {
      S.proxPiscar -= dt;
      if (S.proxPiscar <= 0 && S.piscar <= 0) { S.piscar = 1; S.proxPiscar = rand(5, 14); }
      let lid = 0.32 + n(0.15, 30) * 0.08;
      if (S.piscar > 0) { S.piscar -= dt / 1.6; const t = 1 - S.piscar; lid = lerp(lid, 0.98, t < 0.55 ? t / 0.55 : Math.max(0, 1 - (t - 0.55) / 0.45) * (Math.sin(t * 40) > 0 ? 1 : 0.7)); }
      if (ac === 'recuo') lid = lerp(lid, 0.9, A);
      S.tique = Math.max(0, (S.tique || 0) - dt * 2.5);
      const mi = C.pele.morphTargetInfluences; mi[0] = lid; mi[1] = Math.min(1, 0.2 + S.agito * 0.7 + (ac === 'bote' ? A : 0)); mi[2] = S.tique * Math.abs(Math.sin(time * 38));
    }

    /* --- materiais, LOD e tiras de couro --- */
    U.uTempo.value = time; U.uAgito.value = S.agito;
    U.uLuz.value = Math.min(1, lightAt(AI.pos) + (fl.on && fl.battery > 0 && dist < 14 ? 0.5 : 0));
    const vl = t2.set(S.velS.dot(lw), 0, S.velS.dot(fw));
    U.uBalanco.value.set(-vl.x * 0.03, Math.min(0.06, S.v * 0.008), -Math.min(0.2, vl.z * 0.045));
    const gfx = typeof OPT !== 'undefined' ? OPT.gfx : 2, dCam = camera.position.distanceTo(C.root.position), perto = dCam < CRIATURA_CFG.malha.lodDist[Math.min(3, gfx)] * (S.lodFator || 1);
    C.pele.visible = perto; C.peleLod.visible = !perto; C.olhos.visible = perto;
    TIRAS.atualizar(dt, dCam);
  }

  /* ---------- tiras de couro soltas (física de corda, verlet) ---------- */
  const TIRAS = (() => {
    const lista = [];
    const mat = new THREE.MeshStandardMaterial({ color: 0x2e2219, roughness: 0.6, side: THREE.DoubleSide });
    const criar = (osso, local, n, seg, larg) => {
      const pts = [], ant = [];
      for (let i = 0; i <= n; i++) { pts.push(V()); ant.push(V()); }
      const pos = new Float32Array((n + 1) * 2 * 3), g = new THREE.BufferGeometry(), idx = [];
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = true; scene.add(m);
      lista.push({ osso, local: V(...local), pts, ant, seg, larg, m, pos, ok: false });
    };
    const bD = C.braco.D, bE = C.braco.E;
    criar('cotoveloD', [bD.wr[0] - bD.d[0] * 0.018 - bD.v[0] * 0.034 - B.cotoveloD[0], bD.wr[1] - bD.d[1] * 0.018 - bD.v[1] * 0.034 - B.cotoveloD[1], bD.wr[2] - bD.d[2] * 0.018 - bD.v[2] * 0.034 - B.cotoveloD[2]], 10, 0.05, 0.02);
    criar('ombroE', [bE.d[0] * 0.12 + 0.02, bE.d[1] * 0.12, 0.03], 8, 0.055, 0.024);
    const g = V(0, -9.8, 0);
    function atualizar(dt, dCam) {
      for (const t of lista) {
        t.m.visible = C.root.visible && dCam < 22; if (!t.m.visible) { t.ok = false; continue; }
        const raiz = O[t.osso].localToWorld(t.local.clone());
        if (!t.ok) { t.pts.forEach((p, i) => { p.copy(raiz).add(V(0, -i * t.seg, 0)); t.ant[i].copy(p); }); t.ok = true; }
        t.pts[0].copy(raiz); t.ant[0].copy(raiz);
        for (let i = 1; i < t.pts.length; i++) { const p = t.pts[i], a = t.ant[i], vx = (p.x - a.x) * 0.985, vy = (p.y - a.y) * 0.985, vz = (p.z - a.z) * 0.985; a.copy(p); p.x += vx; p.y += vy + g.y * dt * dt; p.z += vz; }
        for (let it = 0; it < 4; it++) for (let i = 1; i < t.pts.length; i++) {
          const a = t.pts[i - 1], b = t.pts[i], d = t1.copy(b).sub(a), l = d.length() || 1e-4, k = (l - t.seg) / l;
          if (i === 1) b.addScaledVector(d, -k); else { a.addScaledVector(d, k * 0.5); b.addScaledVector(d, -k * 0.5); }
          if (b.y < 0.01) b.y = 0.01;
        }
        for (let i = 0; i < t.pts.length; i++) {
          const p = t.pts[i], dir = t2.copy(t.pts[Math.min(i + 1, t.pts.length - 1)]).sub(t.pts[Math.max(i - 1, 0)]).normalize(), s = t3.crossVectors(dir, t4.copy(camera.position).sub(p)).normalize().multiplyScalar(t.larg * 0.5);
          t.pos[i * 6] = p.x - s.x; t.pos[i * 6 + 1] = p.y - s.y; t.pos[i * 6 + 2] = p.z - s.z; t.pos[i * 6 + 3] = p.x + s.x; t.pos[i * 6 + 4] = p.y + s.y; t.pos[i * 6 + 5] = p.z + s.z;
        }
        t.m.geometry.attributes.position.needsUpdate = true; t.m.geometry.computeVertexNormals();
      }
    }
    return { atualizar, lista };
  })();

  return { S, atualizar, membros };
})();
function animateCreature(dt, time) { ANIM.atualizar(dt, time); }
