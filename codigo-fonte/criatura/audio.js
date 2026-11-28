/* ---------------------------------------------------------------
   CRIATURA · som espacial
   Passos de carne descalça no ponto exato do pé, respiração irregular (gravada),
   estalos de articulação nos espasmos, unhas raspando a parede, sussurros raros.
   Abafamento por paredes, variação de tom/volume e silêncio absoluto nas aparições.
   --------------------------------------------------------------- */
const CRIATURA_AUDIO = (() => {
  const SILENCIOSO = ['observe', 'peek', 'stalk', 'withdraw', 'cross'];
  const E = { silencioAte: 0, raspar: 0 };
  const ok = () => A.ctx && CFG.monster && C.root.visible && !P.dead;
  const paredes = p => wallsBetween(camera.position.x, camera.position.z, p.x, p.z, 3);
  const quieto = () => SILENCIOSO.includes(AI.state) || ANIM.S.congelado > 0 || IA.agora() < E.silencioAte;
  function tocar(buf, pos, gain, rate, verb = 0.35) {
    const w = paredes(pos), g = gain * Math.pow(0.42, w);
    if (g < 0.01) return; playBuf(buf, { pos, gain: g, rate, verb, ref: 2.2, dark: w ? 900 / w : undefined });
  }
  function passo(marcha, pos, tipo) {
    if (!ok() || !A.steps || !A.steps.flesh) return;
    const furtivo = marcha === 'espreitar' || IA.VARIANTE.nome === 'furtivo' && AI.state !== 'chase';
    const g = (marcha === 'galope' || marcha === 'correr' ? 0.85 : marcha === 'rastejar' ? 0.35 : furtivo ? 0.08 : 0.32) * (tipo === 'mao' ? 0.7 : 1) * rand(0.8, 1.1);
    tocar(pick(A.steps.flesh), V3(pos.x, 0.1, pos.z), g, rand(0.78, 0.95) * (tipo === 'mao' ? 1.15 : 1));
    if (marcha === 'galope' && tipo === 'mao' && Math.random() < 0.5) spatialOneShot(V3(pos.x, 0.1, pos.z), p => burst({ f: rand(2500, 4000), q: 8, peak: 0.12, d: 0.04, dest: p }));   // garras no piso
  }
  const passoEm = (pos, g) => { if (A.ctx && A.steps && A.steps.flesh) tocar(pick(A.steps.flesh), V3(pos.x, 0.1, pos.z), g * rand(0.8, 1.1), rand(0.8, 0.92), 0.6); };
  function estalo(pos) {
    if (!ok() || pos.distanceTo(camera.position) > 14) return;
    const n = 2 + (Math.random() * 3 | 0);
    spatialOneShot(pos, p => { for (let i = 0; i < n; i++) setTimeout(() => burst({ f: rand(1800, 3800), q: rand(5, 10), peak: rand(0.08, 0.2), a: 0.001, d: rand(0.015, 0.04), dest: p }), i * rand(25, 70)); });
  }
  function respiracao(inspira, agito) {
    if (!ok() || quieto()) return;
    const buf = inspira ? A.sfx_inspira : A.sfx_expira;
    if (!buf || Math.random() < (agito > 0.6 ? 0.15 : 0.45)) return;   // pula respirações: o ritmo fica irregular
    tocar(buf, C.head.getWorldPosition(V3()), (0.16 + agito * 0.35) * rand(0.7, 1.1), rand(0.78, 0.92) * (1 + agito * 0.12), 0.5);
  }
  const voz = (pos, nome, g) => { if (A.ctx && A[nome]) tocar(A[nome], V3(pos.x, 1.6, pos.z), g, rand(0.88, 1), 0.7); };
  function silencio() { E.silencioAte = IA.agora() + 3; if (A.ctx) { A.growlG.gain.cancelScheduledValues(A.ctx.currentTime); A.growlG.gain.setValueAtTime(0, A.ctx.currentTime); A.dragG.gain.setValueAtTime(0, A.ctx.currentTime); } }
  // multiplica o rosnado contínuo e controla o raspar das unhas na parede
  function atualizar(dt) {
    if (!A.ctx) return;
    const raspa = Math.max(ANIM.S.paredeK[0], ANIM.S.paredeK[1]) * Math.min(1, ANIM.S.v / 1.5);
    E.raspar += (raspa - E.raspar) * Math.min(1, dt * 6);
    const d = AI.pos.distanceTo(camera.position);
    A.dragG.gain.setTargetAtTime(quieto() ? 0 : E.raspar * 0.32 * Math.max(0, 1 - d / 16) * Math.pow(0.45, paredes(AI.pos)), A.ctx.currentTime, 0.08);
  }
  const fatorRosnado = () => quieto() ? 0 : 1;
  return { passo, passoEm, estalo, respiracao, voz, silencio, atualizar, fatorRosnado, E };
})();
