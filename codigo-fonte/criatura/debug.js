/* ---------------------------------------------------------------
   CRIATURA · ferramentas de desenvolvimento (só com ?dev na URL ou localStorage formol_dev=1)
   F9 painel · F7 traz a criatura 6 m à frente · Alt+1 fim de corredor · Alt+2 espiar · Alt+3 cruzar
   Alt+4 espreitar · Alt+5 perseguir · Alt+6 fugir · Alt+7 jumpscare · Alt+8 congelar · Alt+9 variante · Alt+0 pausa a IA
   --------------------------------------------------------------- */
const CRIATURA_DEBUG = (() => {
  let ativo = false; try { ativo = /[?&]dev\b/.test(location.search) || localStorage.getItem('formol_dev') === '1'; } catch (e) { }
  if (!ativo) return { ativo: false, atualizar() { } };
  const D = { visivel: true, fps: 60, msIA: 0, pausaIA: false };
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;right:8px;top:8px;z-index:40;background:rgba(0,0,0,.78);color:#cfe;font:11px monospace;padding:6px;pointer-events:none;white-space:pre';
  const cv = document.createElement('canvas'); cv.width = cv.height = 300; box.appendChild(cv); const txt = document.createElement('div'); box.appendChild(txt); document.body.appendChild(box);
  const g = cv.getContext('2d');
  const orig = AI.update;
  AI.update = function (dt) { if (D.pausaIA) { this.speed = 0; return; } const t0 = performance.now(); orig.call(this, dt); D.msIA += (performance.now() - t0 - D.msIA) * 0.1; };
  renderer.info.autoReset = false;
  addEventListener('keydown', e => {
    if (e.code === 'F9') { e.preventDefault(); D.visivel = !D.visivel; box.style.display = D.visivel ? 'block' : 'none'; }
    if (e.code === 'F7') { e.preventDefault(); const f = new THREE.Vector3(Math.sin(P.yaw) * -1, 0, Math.cos(P.yaw) * -1); const c = center(...cellOf(P.pos.clone().addScaledVector(f, 6))); if (!blocked[idx(...cellOf(c))]) { AI.pos.copy(c); AI.path = []; AI.setState('patrol'); AI.grace = 0; } }
    if (!e.altKey) return;
    const a = { Digit1: () => TENSAO.APARICOES.fimCorredor(), Digit2: () => TENSAO.APARICOES.espiar(), Digit3: () => TENSAO.APARICOES.cruzar(), Digit4: () => TENSAO.APARICOES.espreitar(),
      Digit5: () => { AI.grace = 0; AI.lastKnown = P.pos.clone(); AI.lastSeenT = 0; AI.setState('chase'); }, Digit6: () => AI.flee(CFG.creature.fleeTime, true), Digit7: () => killPlayer('grab'),
      Digit8: () => { ANIM.S.congelado = 5; }, Digit9: () => IA.sortearVariante(), Digit0: () => { D.pausaIA = !D.pausaIA; } }[e.code];
    if (a) { e.preventDefault(); const r = a(); msg('[dev] ' + e.code.slice(5) + (r === false ? ' — sem lugar válido' : ''), 1.5); }
  });
  const ESC = 6;
  function desenhar() {
    g.fillStyle = '#050807'; g.fillRect(0, 0, 300, 300);
    const [cx, cz] = cellOf(AI.pos), x0 = cx - 25, z0 = cz - 25, px = (x, z) => [(x / CS - x0) * ESC, (z / CS - z0) * ESC];
    for (let z = 0; z < 50; z++) for (let x = 0; x < 50; x++) {
      const gx = x0 + x, gz = z0 + z; if (!inb(gx, gz)) continue;
      const v = grid[idx(gx, gz)], l = lightGrid[idx(gx, gz)];
      g.fillStyle = v === '#' ? '#2b3230' : v === 'X' ? '#8a6a1a' : `rgb(${10 + l * 70 | 0},${12 + l * 70 | 0},${10 + l * 50 | 0})`; g.fillRect(x * ESC, z * ESC, ESC, ESC);
    }
    const [ax, az] = px(AI.pos.x, AI.pos.z), fov = 1.1, alc = 25 / CS * ESC;
    g.fillStyle = AI.canSee ? 'rgba(255,60,40,.25)' : 'rgba(255,200,60,.12)'; g.beginPath(); g.moveTo(ax, az); g.arc(ax, az, alc, Math.PI / 2 - AI.yaw - fov, Math.PI / 2 - AI.yaw + fov); g.fill();
    g.strokeStyle = 'rgba(120,180,255,.35)'; g.setLineDash([3, 3]); g.beginPath(); g.arc(ax, az, 14 / CS * ESC, 0, 7); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#ffd040'; g.beginPath(); g.moveTo(ax, az); for (const i of AI.path) { const c = center(i % W, (i / W) | 0); g.lineTo(...px(c.x, c.z)); } g.stroke();
    for (const s of IA.MEM.sons) { const [sx, sz] = px(s.pos.x, s.pos.z); g.fillStyle = `rgba(255,140,40,${Math.max(0.1, 1 - (IA.agora() - s.t) / 40)})`; g.fillRect(sx - 2, sz - 2, 4, 4); }
    if (AI.lastKnown) { const [lx, lz] = px(AI.lastKnown.x, AI.lastKnown.z); g.strokeStyle = '#4ff'; g.beginPath(); g.moveTo(lx - 4, lz - 4); g.lineTo(lx + 4, lz + 4); g.moveTo(lx + 4, lz - 4); g.lineTo(lx - 4, lz + 4); g.stroke(); }
    const [jx, jz] = px(P.pos.x, P.pos.z); g.fillStyle = '#fff'; g.beginPath(); g.arc(jx, jz, 3, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(jx, jz); g.lineTo(jx - Math.sin(P.yaw) * 10, jz - Math.cos(P.yaw) * 10); g.stroke();
    g.fillStyle = '#f33'; g.beginPath(); g.arc(ax, az, 4, 0, 7); g.fill();
  }
  function atualizar(dt) {
    D.fps += (1 / Math.max(dt, 1e-3) - D.fps) * 0.05;
    if (!D.visivel) { renderer.info.reset(); return; }
    desenhar();
    const ri = renderer.info.render, S = ANIM.S, T = TENSAO.T;
    txt.textContent = [
      `estado ${AI.state}${D.pausaIA ? ' (IA PAUSADA)' : ''}  variante ${IA.VARIANTE.nome}${IA.VARIANTE.territorio ? ' [' + IA.VARIANTE.territorio + ']' : ''}`,
      `tensão ${T.v.toFixed(2)} ${T.fase}  próx. evento ${T.proxEvento.toFixed(0)}s  último ${T.ultimo || '-'}`,
      `vel ${AI.speed.toFixed(2)}  persegue ${IA.PER.v.toFixed(2)}${IA.PER.surto > 0 ? ' SURTO' : ''}  suspeita ${AI.suspicion.toFixed(0)}  vê ${AI.canSee ? 'SIM' : 'não'}`,
      `dist ${AI.pos.distanceTo(P.pos).toFixed(1)}m  pos ${AI.pos.x.toFixed(1)},${AI.pos.z.toFixed(1)}  luz ${lightAt(AI.pos).toFixed(2)}  travou ${IA.travamentos}x`,
      `marcha ${S.marcha}  ação ${S.acao || '-'} (${S.acaoK.toFixed(2)})  congelado ${S.congelado > 0 ? S.congelado.toFixed(1) : '-'}  agito ${S.agito.toFixed(2)}`,
      `malha ${C.pele.visible ? 'ALTA' : 'LOD'} (${C.tris.join('/')} tris)  ossos ${C.esqueleto.bones.length}  gerada em ${C.msGeracao.toFixed(0)}ms`,
      `fps ${D.fps.toFixed(0)}  chamadas ${ri.calls}  triângulos ${ri.triangles}  IA ${D.msIA.toFixed(2)}ms`
    ].join('\n');
    renderer.info.reset();
  }
  return { ativo: true, D, atualizar };
})();
