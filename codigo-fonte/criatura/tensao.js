/* ---------------------------------------------------------------
   CRIATURA · diretor de tensão
   Ritmo: calma → construção (sinais e aparições) → pico (caçada/perseguição) → alívio.
   As aparições usam a geometria real do mapa: ele surge de um ponto fora da vista,
   fica parado no fim do corredor, espia pela borda de uma parede ou cruza uma passagem.
   --------------------------------------------------------------- */
const TENSAO = (() => {
  const CT = CRIATURA_CFG.tensao, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const T = { v: 0, fase: 'calma', t: 0, proxEvento: CT.primeiro, ultimo: '', eventos: [], ciclo: 0 };
  const ENGAJADO = ['chase', 'hunt', 'search', 'recoil'];
  const registrar = nome => { T.ultimo = nome; T.eventos.push([Math.round(IA.agora()), nome]); if (T.eventos.length > 12) T.eventos.shift(); };

  const frenteCam = () => { const f = V(0, 0, -1).applyQuaternion(camera.quaternion); f.y = 0; return f.normalize(); };
  const olhoVe = c => wallsBetween(camera.position.x, camera.position.z, c.x, c.z, 1) === 0;
  const livre = c => { const [x, z] = cellOf(c); return inb(x, z) && !blocked[idx(x, z)] && regionOpen(regionAt(x, z)) && regionAt(x, z) !== 'rua'; };

  // ponto à frente do jogador, no fim do que ele está olhando
  function pontoNaVista(dMin, dMax) {
    const f = frenteCam();
    for (let k = 0; k < 40; k++) {
      const a = rand(-0.4, 0.4), d = rand(dMin, dMax), dir = f.clone().applyAxisAngle(V(0, 1, 0), a);
      const c = center(...cellOf(P.pos.clone().addScaledVector(dir, d)));
      if (livre(c) && olhoVe(c) && c.distanceTo(P.pos) > dMin * 0.9) return c;
    }
    return null;
  }
  const caminhoCurto = (a, b, max) => { const p = astar(...cellOf(a), ...cellOf(b), false); return p && p.length && p.length <= max ? p : null; };

  const APARICOES = {
    // parado no fim do corredor: sai de trás de algo e fica encarando
    fimCorredor() {
      const alvo = pontoNaVista(9, 16); if (!alvo) return false;
      const origem = IA.celulaOculta(alvo, 2, 7, c => !!caminhoCurto(c, alvo, 9)); if (!origem) return false;
      if (!IA.teleportar(AI, origem)) return false;
      IA.iniciarObservar(AI, alvo); return true;
    },
    // a cabeça aparece pela borda de uma parede ou porta
    espiar() {
      const f = frenteCam();
      for (let k = 0; k < 70; k++) {
        const d = rand(6, 13), a = rand(-0.5, 0.5), c = center(...cellOf(P.pos.clone().addScaledVector(f.clone().applyAxisAngle(V(0, 1, 0), a), d)));
        if (!livre(c) || olhoVe(c) || IA.visivel(c, 0.3)) continue;
        const para = c.clone().sub(P.pos).setY(0).normalize(), lat = V(-para.z, 0, para.x);
        for (const s of [1, -1]) {
          const cab = c.clone().addScaledVector(lat, s * 0.6);
          if (wallsBetween(camera.position.x, camera.position.z, cab.x, cab.z, 1) !== 0) continue;
          if (!IA.teleportar(AI, c)) return false;
          AI.setState('peek'); AI.durEstado = rand(4, 8); AI.encarado = 0;
          const yaw = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); AI.yaw = yaw;
          AI.lado = Math.sign(lat.x * s * Math.cos(yaw) - lat.z * s * Math.sin(yaw)) || 1;
          AI.borda = c.clone().addScaledVector(lat, s * 0.42).setY(1.45);
          return true;
        }
      }
      return false;
    },
    // vulto que cruza uma passagem ao longe e some
    cruzar() {
      const meio = pontoNaVista(12, 22); if (!meio) return false;
      const f = frenteCam(), lat = V(-f.z, 0, f.x);
      for (let k = 0; k < 8; k++) {
        const s = Math.random() < 0.5 ? 1 : -1, a = center(...cellOf(meio.clone().addScaledVector(lat, s * rand(3, 6)))), b = center(...cellOf(meio.clone().addScaledVector(lat, -s * rand(3, 6))));
        if (!livre(a) || !livre(b) || IA.visivel(a, 0.25) || IA.visivel(b, 0.25)) continue;
        const cam = caminhoCurto(a, b, 14); if (!cam || !cam.some(i => Math.abs(i % W - cellOf(meio)[0]) + Math.abs(((i / W) | 0) - cellOf(meio)[1]) <= 1)) continue;
        if (!IA.teleportar(AI, a)) return false;
        AI.setState('cross'); AI.path = cam; AI.target = b.clone(); return true;
      }
      return false;
    },
    // segue de longe, sem ser visto
    espreitar() { if (AI.pos.distanceTo(P.pos) > 40) { const c = IA.celulaOculta(P.pos, 16, 24); if (!c || !IA.teleportar(AI, c)) return false; } AI.setState('stalk'); AI.pathT = 0; return true; }
  };
  // sinais sem aparição: passos, sussurro, unhas na parede — sempre de um ponto real fora da vista
  const SINAIS = {
    passos() { const c = IA.celulaOculta(P.pos, 8, 15); if (!c) return false; let n = 3 + (Math.random() * 3 | 0); const iv = setInterval(() => { CRIATURA_AUDIO.passoEm(c, 0.45); if (--n <= 0) clearInterval(iv); }, rand(420, 650)); return true; },
    sussurro() { const c = IA.celulaOculta(P.pos, 6, 12); if (!c) return false; CRIATURA_AUDIO.voz(c, pick(['voz_mae', 'voz_vendo', 'voz_apaga', 'voz_noite']), 0.35); return true; },
    unhas() { const c = IA.celulaOculta(P.pos, 5, 11); if (!c) return false; CRIATURA_AUDIO.voz(c, 'sfx_unhas', 0.5); return true; }
  };

  function evento() {
    const v = IA.VARIANTE.nome, pesos = [
      ['passos', 1.2], ['sussurro', 0.6], ['unhas', 0.6],
      ['fimCorredor', v === 'observador' ? 1.6 : 0.9], ['espiar', v === 'furtivo' || v === 'imprevisivel' ? 1.4 : 0.8],
      ['cruzar', 0.7], ['espreitar', v === 'furtivo' ? 1.3 : T.v > 0.4 ? 0.7 : 0.25]
    ];
    let tot = 0; for (const [, w] of pesos) tot += w;
    for (let tent = 0; tent < 4; tent++) {
      let r = Math.random() * tot, nome = pesos[0][0];
      for (const [n, w] of pesos) { r -= w; if (r <= 0) { nome = n; break; } }
      const ok = APARICOES[nome] ? APARICOES[nome]() : SINAIS[nome]();
      if (ok) { registrar(nome); return true; }
    }
    return false;
  }

  function atualizar(dt) {
    if (!CFG.monster || ['dead', 'dying', 'sunwalk'].includes(AI.state) || P.dead) return;
    const st = AI.state, pd = AI.pos.distanceTo(P.pos);
    let alvo = CT.base[Math.min(4, PROG.ch)] || 0.2;
    if (st === 'chase') alvo = 1; else if (st === 'hunt' || st === 'search') alvo = 0.75; else if (['observe', 'peek', 'stalk', 'withdraw', 'cross', 'listen'].includes(st)) alvo = 0.6;
    alvo = Math.min(1, alvo + Math.max(0, 1 - pd / 25) * 0.25);
    T.v += (alvo - T.v) * Math.min(1, dt * (alvo > T.v ? 0.9 : 0.04));
    T.t += dt;
    // fases
    if (ENGAJADO.includes(st) && st !== 'recoil') { if (T.fase !== 'pico') { T.fase = 'pico'; T.t = 0; } }
    else if (T.fase === 'pico') { T.fase = 'alivio'; T.t = 0; if (st === 'patrol' && !AI.ignition) IA.iniciarEsfriar(AI); }
    else if (T.fase === 'alivio' && st !== 'cooldown' && T.t > 8) { T.fase = 'calma'; T.t = 0; T.proxEvento = rand(...CT.eventoIntervalo); }
    else if (T.fase === 'calma' && T.t > rand(20, 40)) { T.fase = 'construcao'; T.t = 0; T.ciclo++; }
    // eventos só quando ele está livre, longe e fora da vista
    if (T.fase === 'construcao' || T.fase === 'calma') {
      T.proxEvento -= dt * (T.fase === 'construcao' ? 1 : 0.5);
      if (T.proxEvento <= 0) {
        T.proxEvento = rand(...CT.eventoIntervalo) * (1.2 - T.v * 0.5);
        if (AI.grace <= 0 && !AI.ignition && (st === 'patrol' || st === 'cooldown') && pd > 14 && !IA.visivel(AI.pos, 0.3) && DAWN.phase !== 'run') evento();
      }
    }
  }
  function reiniciar() { T.v = 0; T.fase = 'calma'; T.t = 0; T.proxEvento = CT.primeiro; }
  return { T, atualizar, reiniciar, APARICOES, SINAIS, evento, get v() { return T.v; } };
})();
