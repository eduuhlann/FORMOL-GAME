/* ---------------------------------------------------------------
   CRIATURA · jumpscare em tempo real (modelo 3D, não imagem)
   Continua do ponto onde ele te alcançou: a câmera é puxada para o rosto dele,
   o campo de visão fecha, ele avança com a mandíbula escancarada e as mãos
   entram pelos lados; tremor, estrobo da lanterna, grito distorcido e corte seco.
   Intensidade ajustável (SUAVE / NORMAL / INTENSA) nas opções.
   --------------------------------------------------------------- */
const SUSTO = (() => {
  const CS = CRIATURA_CFG.susto;
  const S = { ativo: false, t: 0, fov0: 70, k: 0.7, cortou: false };
  const intensidade = () => CS.intensidade[typeof OPT !== 'undefined' && OPT.scare !== undefined ? OPT.scare : 1];
  function distorcido(buf, g) {
    if (!A.ctx || !buf) return;
    const ctx = A.ctx, src = ctx.createBufferSource(), ws = ctx.createWaveShaper(), gn = ctx.createGain(), n = 1024, curva = new Float32Array(n), kk = 30;
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curva[i] = (1 + kk) * x / (1 + kk * Math.abs(x)); }
    ws.curve = curva; src.buffer = buf; src.playbackRate.value = 0.82; gn.gain.value = 0.5 * g;
    src.connect(ws).connect(gn).connect(A.master); src.start();
  }
  function iniciar() {
    S.ativo = true; S.t = 0; S.cortou = false; S.fov0 = camera.fov; S.k = intensidade();
    AI.acao = 'bote'; AI.olharPara = camera.position; AI.speed = 0; AI.path = [];
    distorcido(A.sfx_grito, 1.2 * S.k);
    if (A.ctx && A.sfx_rosnado) playBuf(A.sfx_rosnado, { gain: 0.9 * S.k, rate: 0.75 });
  }
  const _h = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), UPV = new THREE.Vector3(0, 1, 0);
  function atualizar(dt, time) {
    P.deathT += dt; S.t += dt; const t = S.t, k = S.k, cp = camera.position;
    // avança de verdade até o rosto (a partir de onde estava)
    const dir = _h.set(AI.pos.x - cp.x, 0, AI.pos.z - cp.z), d = dir.length() || 1; dir.divideScalar(d);
    const nd = lerp(d, t < 0.1 ? 0.95 : 0.36, 1 - Math.exp(-dt * (t < 0.1 ? 5 : 16)));
    AI.pos.set(cp.x + dir.x * nd, 0, cp.z + dir.z * nd); AI.yaw = Math.atan2(cp.x - AI.pos.x, cp.z - AI.pos.z);
    animateCreature(dt, time);
    // câmera arrancada para encarar a cabeça dele
    const hp = C.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.05, 0));
    _q.setFromRotationMatrix(_m.lookAt(cp, hp, UPV)); camera.quaternion.slerp(_q, Math.min(1, dt * (t < 0.15 ? 9 : 22)));
    camera.fov = lerp(camera.fov, CS.fov + (1 - k) * 12, Math.min(1, dt * 7)); camera.updateProjectionMatrix();
    if (!S.cortou) {
      const tre = 0.045 * k * (t < 0.62 ? 1 : 0.3);
      cp.x += (Math.random() - 0.5) * tre; cp.y += (Math.random() - 0.5) * tre;
      if (t > 0.42 && t < 0.62) cp.y -= dt * 0.9 * k;                                   // puxão para baixo
      CAM.trauma = k; DANGER = 1;
      if (k >= 0.7 && t > 0.08 && t < 0.6) flash.intensity = Math.random() < 0.45 ? 0 : CRIATURA_CFG.susto.estrobo || 160;
    }
    // corte seco para o preto, com silêncio súbito
    if (t >= CS.duracao && !S.cortou) {
      S.cortou = true; $('fade').style.transition = 'none'; $('fade').style.opacity = 1; flash.intensity = 0;
      if (A.ctx) { const g = A.master.gain, n = A.ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(0.0001, n); g.setTargetAtTime(OPT.vol / 100 * 0.9, n + 0.9, 0.4); }
    }
    if (P.deathT > 1.6 && $('dead').style.display !== 'flex') { $('dead').style.display = 'flex'; document.exitPointerLock(); }
  }
  function terminar() {
    if (!S.ativo) return; S.ativo = false; camera.fov = S.fov0; camera.updateProjectionMatrix(); AI.acao = null; AI.olharPara = null;
  }
  return { S, iniciar, atualizar, terminar };
})();
