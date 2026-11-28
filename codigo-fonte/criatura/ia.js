/* ---------------------------------------------------------------
   CRIATURA · inteligência: percepção, memória, estados novos e perseguição
   Estende a máquina de estados original (patrol, investigate, hunt, search,
   chase, recoil) com: listen, observe, peek, stalk, withdraw, cross, cooldown.
   Ele só sabe o que viu, ouviu ou lembra — nunca a posição real do jogador.
   --------------------------------------------------------------- */
const IA = (() => {
  const CI = CRIATURA_CFG.ia, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const agora = () => performance.now() / 1000;

  /* ---------- memória ---------- */
  const MEM = {
    visto: null,                 // { pos, vel, t } — última vez que o viu
    sons: [],                    // { pos, t, raio, prio, tipo }
    esconderijos: new Map(),     // spot → { t, achou }
    visitas: new Map(),          // bloco 6x6 células → instante da última passagem (memória longa)
    encontros: 0, ultimoEncontro: -999, ultimoObservar: -999, ultimaPerseguicao: -999
  };
  let pAnt = V(), vJog = V();
  function lembrar(dt) {
    vJog.copy(P.pos).sub(pAnt).divideScalar(Math.max(dt, 1e-3)); pAnt.copy(P.pos);
    if (AI.canSee) MEM.visto = { pos: P.pos.clone(), vel: vJog.clone().setY(0), t: agora() };
    const [x, z] = cellOf(AI.pos); MEM.visitas.set(((x / 6) | 0) + ',' + ((z / 6) | 0), agora());
    const t = agora(); MEM.sons = MEM.sons.filter(s => t - s.t < 40);
  }
  const lembrarSom = (pos, raio, prio) => { MEM.sons.push({ pos: pos.clone(), t: agora(), raio, prio }); if (MEM.sons.length > 24) MEM.sons.shift(); };

  /* ---------- percepção ---------- */
  // fator que multiplica o ganho de suspeita: movimento, postura, periferia do campo de visão
  function fatorVisao(dot) {
    const vel = Math.hypot(vJog.x, vJog.z), mov = vel > 3.5 ? 1.5 : vel > 0.6 ? 1 : 0.5, postura = P.crouch ? 0.7 : 1;
    const periferia = 0.35 + 0.65 * Math.max(0, Math.min(1, (dot - Math.cos(CRIATURA_CFG.ia.fov || 1.1)) / (1 - Math.cos(1.1))));
    return mov * postura * periferia * (VARIANTE.nome === 'agressivo' ? 1.5 : 1);
  }
  // o jogador consegue ver este ponto? (cone da câmera + linha de visão até cabeça e tronco)
  function visivel(pos, margem = 0.15) {
    const cam = camera.position;
    for (const h of [1.2, 1.7]) {
      const p = V(pos.x, h, pos.z), ndc = p.clone().project(camera);
      if (ndc.z < 1 && Math.abs(ndc.x) < 1 + margem && Math.abs(ndc.y) < 1 + margem && wallsBetween(cam.x, cam.z, p.x, p.z, 1) === 0) return true;
    }
    return false;
  }
  const livre = c => { const [x, z] = cellOf(c); return inb(x, z) && !blocked[idx(x, z)] && regionOpen(regionAt(x, z)); };
  function celulaOculta(perto, rMin, rMax, filtro) {
    for (let k = 0; k < 60; k++) {
      const a = rand(0, Math.PI * 2), r = rand(rMin, rMax), c = center(...cellOf(V(perto.x + Math.cos(a) * r, 0, perto.z + Math.sin(a) * r)));
      if (!livre(c) || visivel(c, 0.3) || c.distanceTo(P.pos) < 7) continue;
      if (filtro && !filtro(c)) continue;
      return c;
    }
    return null;
  }
  // teletransporte só acontece quando nem a origem nem o destino estão à vista do jogador
  function teleportar(ai, c) { if (visivel(ai.pos, 0.3) || visivel(c, 0.3)) return false; ai.pos.copy(c); ai.path = []; return true; }

  /* ---------- variantes de comportamento ---------- */
  const VARIANTE = { nome: 'observador', territorio: null };
  function sortearVariante() {
    const tab = { ...CRIATURA_CFG.variantes[Math.min(4, Math.max(1, PROG.ch))] };
    if (OPT.hard) tab.agressivo += 0.3;
    let tot = 0; for (const k in tab) tot += tab[k]; let r = Math.random() * tot;
    for (const k in tab) { r -= tab[k]; if (r <= 0) { VARIANTE.nome = k; break; } }
    VARIANTE.territorio = VARIANTE.nome === 'territorial' ? regionAt(...cellOf(AI.pos)) : null;
    return VARIANTE.nome;
  }

  /* ---------- reação ao ver o jogador (substitui a transição direta para a perseguição) ---------- */
  function reagirVisao(ai, pd) {
    if (!ai.canSee || ['chase', 'recoil', 'observe', 'peek', 'withdraw', 'cross'].includes(ai.state)) return;
    if (ai.state === 'cooldown' && pd > 6) return;
    const v = VARIANTE.nome, limite = v === 'observador' ? 6 : v === 'agressivo' ? 9.5 : 7.5;
    const invadiu = v === 'territorial' && VARIANTE.territorio === P.region;
    if (ai.suspicion >= 100 || pd < limite || invadiu || (ai.suspicion >= 70 && ai.state !== 'patrol')) {
      const podeObservar = !ai.ignition && agora() - MEM.ultimoObservar > 28 && pd > limite && !invadiu;
      if (podeObservar && (v === 'observador' ? 0.7 : v === 'imprevisivel' || v === 'furtivo' ? 0.45 : 0.1) > Math.random()) { iniciarObservar(ai); return; }
      ai.setState('chase'); return;
    }
    if (ai.suspicion >= 30 && (ai.state === 'patrol' || ai.state === 'stalk')) { ai.setState('investigate'); ai.goTo(P.pos); }
  }

  /* ---------- estados ---------- */
  function iniciarEscutar(ai, pos) { ai.setState('listen'); ai.ouvir = pos.clone(); ai.olharPara = V(pos.x, 1.4, pos.z); ai.acao = 'escutar'; ai.durEstado = rand(...CI.escutar); }
  function iniciarObservar(ai, alvoParado) { ai.setState('observe'); ai.acao = null; ai.olharPara = null; ai.durEstado = rand(...CI.observar); ai.encarado = 0; MEM.ultimoObservar = agora(); if (alvoParado) ai.goTo(alvoParado); }
  function iniciarEsfriar(ai) { ai.setState('cooldown'); ai.durEstado = rand(...CI.esfriar); ai.awayUntil = agora() + ai.durEstado; ai.suspicion = 0; MEM.ultimaPerseguicao = agora(); }
  function iniciarRecuar(ai) { ai.setState('withdraw'); ai.acao = null; const alvo = celulaOculta(ai.pos, 4, 12, c => wallsBetween(c.x, c.z, P.pos.x, P.pos.z, 1) > 0); ai.goTo(alvo || fleeTarget(), false); ai.faceTarget = P.pos; ai.durEstado = 9; }

  const ESTADOS = {
    // parado, cabeça tombada na direção do som; depois investiga
    listen(dt, sp) {
      if (this.t > this.durEstado) { const p = this.ouvir; this.setState('investigate'); this.goTo(p); }
      return 0;
    },
    // aparição: parado, encarando; foge para o escuro se for encarado demais, iluminado ou se aproximarem
    observe(dt, sp) {
      if (this.path.length) { this.faceTarget = null; return sp.patrol * 0.8; }
      this.faceTarget = P.pos;
      const pd = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
      if (visivel(this.pos, 0)) this.encarado += dt; else this.encarado = Math.max(0, this.encarado - dt * 0.5);
      const iluminado = this.lightExp > 0.05 || fl.focus;
      if (pd < CI.aproximacaoMin || (iluminado && pd < 12)) {
        if (VARIANTE.nome !== 'observador' && TENSAO.v > 0.5 && Math.random() < 0.5) { this.setState('chase'); return 0; }
        iniciarRecuar(this); return 0;
      }
      if (this.encarado > CI.olharMax || this.t > this.durEstado) { iniciarRecuar(this); return 0; }
      return 0;
    },
    // só a cabeça e o ombro aparecem pela borda da parede
    peek(dt, sp) {
      this.faceTarget = P.pos; this.acao = 'espiar';
      if (visivel(this.pos, 0)) this.encarado += dt;
      const pd = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
      if (this.encarado > 1.4 || pd < CI.aproximacaoMin || this.t > this.durEstado || this.lightExp > 0.05) { this.acao = null; iniciarRecuar(this); }
      return 0;
    },
    // segue o jogador de longe, fora da linha de visão, em silêncio
    stalk(dt, sp) {
      this.pathT -= dt;
      if (this.pathT <= 0) {
        this.pathT = 1.2;
        const atras = P.pos.clone().addScaledVector(V(Math.sin(P.yaw), 0, Math.cos(P.yaw)), 10);
        const c = celulaOculta(atras, 0, 5) || celulaOculta(P.pos, 10, 16);
        if (c) this.goTo(c);
      }
      const pd = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
      if (visivel(this.pos, 0) && pd < 16) { iniciarObservar(this); return 0; }
      if (this.t > 35) { this.setState('patrol'); }
      return sp.investigate * 0.85;
    },
    // recua devagar de costas para a escuridão; fora de vista, some
    withdraw(dt, sp) {
      this.faceTarget = P.pos;
      if (!this.path.length || this.t > this.durEstado) {
        if (!visivel(this.pos, 0.2)) { const c = celulaOculta(P.pos, 22, 40); if (c && teleportar(this, c)) CRIATURA_AUDIO.silencio(); }
        this.faceTarget = null; iniciarEsfriar(this); return 0;
      }
      return 1.25;
    },
    // vulto atravessando uma passagem ao longe
    cross(dt, sp) {
      this.faceTarget = null;
      if (!this.path.length) { if (!visivel(this.pos, 0.2)) { const c = celulaOculta(P.pos, 24, 40); if (c) teleportar(this, c); } iniciarEsfriar(this); return 0; }
      return 4.6;
    },
    // calmaria depois de um encontro: anda longe, devagar, sem caçar
    cooldown(dt, sp) {
      if (!this.path.length) { if (this.pause > 0) { this.pause -= dt; return 0; } this.goTo(choosePatrol()); this.pause = rand(1, 3); }
      if (this.t > this.durEstado) { this.setState('patrol'); sortearVariante(); }
      return sp.patrol * 0.85;
    }
  };

  /* ---------- perseguição dinâmica ---------- */
  const PER = { v: 0, surto: 0, proxSurto: 4, t: 0 };
  function velocidadePerseguicao(ai, dt) {
    const c = CI.perseguicao;
    if (ai.t < dt * 1.5) { PER.v = Math.max(ai.speed, 1.5); PER.t = 0; PER.proxSurto = rand(...c.surtoIntervalo); MEM.encontros++; MEM.ultimoEncontro = agora(); }
    PER.t += dt; PER.proxSurto -= dt;
    if (PER.proxSurto <= 0) { PER.surto = c.surtoDur; PER.proxSurto = rand(...c.surtoIntervalo); }
    PER.surto = Math.max(0, PER.surto - dt);
    let alvo = c.base * (VARIANTE.nome === 'agressivo' ? 1.05 : 1);
    for (const [t, f] of c.cansaco) if (PER.t > t) alvo = c.base * f;
    if (PER.surto > 0) alvo *= c.surto;
    // freia nas curvas do caminho
    if (ai.path.length > 2) {
      const a = center(ai.path[0] % W, (ai.path[0] / W) | 0), b = center(ai.path[2] % W, (ai.path[2] / W) | 0);
      const d1 = a.clone().sub(ai.pos).setY(0).normalize(), d2 = b.clone().sub(a).setY(0).normalize();
      alvo *= 1 - c.curva * (1 - Math.max(0, d1.dot(d2))) * 0.5;
    }
    const pd = Math.hypot(P.pos.x - ai.pos.x, P.pos.z - ai.pos.z);
    if (pd < 2.6 && ai.canSee) alvo *= c.bote;
    PER.v += Math.sign(alvo - PER.v) * Math.min(Math.abs(alvo - PER.v), c.aceleracao * dt);
    return PER.v;
  }

  /* ---------- busca e patrulha com memória ---------- */
  function pontosBusca(v) {
    const pts = [], m = MEM.visto, base = v.clone();
    // onde ele provavelmente foi: última posição + direção em que corria
    if (m && agora() - m.t < 12 && m.vel.lengthSq() > 0.2) {
      for (const s of [1.5, 3.5]) { const c = m.pos.clone().addScaledVector(m.vel, s); const cc = center(...cellOf(c)); if (livre(cc)) pts.push(cc); }
    }
    for (let i = 0; i < 2 + ((Math.random() * 2) | 0); i++) { const c = randomCellNear(base, 9); if (c) pts.push(c); }
    pts.splice(1, 0, 'spot');
    // um ruído recente por perto também entra na busca
    const som = MEM.sons.filter(s => agora() - s.t < 15 && s.pos.distanceTo(base) < 14).pop(); if (som) pts.push(som.pos.clone());
    return pts;
  }
  function pesoPatrulha(c, rg) {
    let s = 0;
    const [x, z] = cellOf(c), t = MEM.visitas.get(((x / 6) | 0) + ',' + ((z / 6) | 0));
    s += t ? Math.min(1.2, (agora() - t) / 90) : 1.2;                                     // prefere lugares onde não esteve
    for (const so of MEM.sons) if (so.pos.distanceTo(c) < 10) s += 0.4 * Math.max(0, 1 - (agora() - so.t) / 40);
    if (VARIANTE.nome === 'territorial' && VARIANTE.territorio) s += rg === VARIANTE.territorio ? 2.5 : -2;
    if (VARIANTE.nome === 'furtivo') s += (1 - lightGrid[idx(x, z)]) * 1.5;
    return s;
  }

  /* ---------- detecção de travamento ---------- */
  const TRAVA = { ref: V(), t: 0 };
  function antiTravamento(ai, dt) {
    if (!ai.path.length || ai.speed < 0.3) { TRAVA.t = 0; TRAVA.ref.copy(ai.pos); return; }
    TRAVA.t += dt;
    if (TRAVA.t > CI.travado) {
      if (ai.pos.distanceTo(TRAVA.ref) < 0.25) {
        const alvo = ai.target ? ai.target.clone() : choosePatrol();
        const [cx, cz] = cellOf(ai.pos);
        if (blocked[idx(cx, cz)]) { const n = nearestFree(cx, cz); if (n) ai.pos.copy(center(...n)); }
        ai.goTo(alvo, false); if (!ai.path.length) ai.goTo(choosePatrol());
        IA.travamentos++;
      }
      TRAVA.t = 0; TRAVA.ref.copy(ai.pos);
    }
  }

  return { MEM, VARIANTE, ESTADOS, PER, lembrar, lembrarSom, fatorVisao, visivel, celulaOculta, teleportar, sortearVariante, reagirVisao, iniciarEscutar, iniciarObservar, iniciarEsfriar, iniciarRecuar, velocidadePerseguicao, pontosBusca, pesoPatrulha, antiTravamento, travamentos: 0, agora };
})();
