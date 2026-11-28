// criatura: audição, aparições (fim de corredor, espiar, cruzar), saída das aparições, perseguição dinâmica,
// jumpscare 3D, vários encontros seguidos, ferramentas de dev e as 4 qualidades gráficas
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
const URL = require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1000, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  const ev = (f, a) => p.evaluate(f, a), log = (...a) => console.log(...a);
  await p.goto(URL + '?dev'); await p.waitForTimeout(1500);
  await ev(() => localStorage.setItem('formol_save', JSON.stringify({ v: 2, ch: 1, ids: [1, 2, 3, 4], met: true })));
  await p.reload(); await p.waitForTimeout(1500); await p.click('#splash'); await p.waitForTimeout(400); await p.click('#contItem'); await p.waitForTimeout(2600);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); });
  await p.waitForTimeout(1200);
  const reset = (st = 'patrol') => ev(st => { const F = window.__FORMOL; F.AI.grace = 0; F.AI.ignition = false; F.AI.suspicion = 0; F.AI.canSee = false; F.AI.path = []; F.AI.acao = null; F.AI.state = 'x'; F.AI.setState(st); F.P.dead = false; F.P.hidden = null; }, st);

  // 1. audição → escutar → investigar
  await reset();
  log('1 audição:', JSON.stringify(await ev(() => { const F = window.__FORMOL; F.AI.pos.set(30 * 2 + 1, 0, 13 * 2 + 1); F.P.pos.set(20 * 2 + 1, 0, 20 * 2 + 1); F.AI.hear(new F.camera.position.constructor(34 * 2, 0, 13 * 2 + 1), 30, 1); const a = F.AI.state, ac = F.AI.acao; F.sim(3.2); return [a, ac, F.AI.state, F.IA.MEM.sons.length]; })));

  // 2. aparições: jogador no corredor central olhando para leste
  const posJog = () => ev(() => { const F = window.__FORMOL; F.P.pos.set(6 * 2 + 1, 0, 13 * 2 + 1.2); F.P.yaw = -Math.PI / 2; F.P.pitch = 0; F.fl.on = true; F.fl.battery = 100; F.AI.pos.set(60, 0, 100); F.sim(0.2); });
  for (const nome of ['fimCorredor', 'espiar', 'cruzar', 'espreitar']) {
    await reset(); await posJog();
    const r = await ev(n => { const F = window.__FORMOL; const antes = F.AI.pos.clone(); const ok = F.TENSAO.APARICOES[n](); const vis = F.IA.visivel(F.AI.pos, 0); return { ok, estado: F.AI.state, visivelAoSurgir: vis, dist: F.AI.pos.distanceTo(F.P.pos).toFixed(1) }; }, nome);
    await ev(() => window.__FORMOL.sim(nome => 0) || window.__FORMOL.sim(2.2));
    const r2 = await ev(() => { const F = window.__FORMOL; return { estado: F.AI.state, visivel: F.IA.visivel(F.AI.pos, 0), acao: F.ANIM.S.acao, dist: F.AI.pos.distanceTo(F.P.pos).toFixed(1) }; });
    log('2 aparição', nome.padEnd(12), JSON.stringify(r), '→ 2s:', JSON.stringify(r2));
    await p.waitForTimeout(250); await p.screenshot({ path: S + '/ia_' + nome + '.png' });
  }
  // 3. observando: o jogador se aproxima → recua para o escuro e some
  await reset(); await posJog();
  const r3 = await ev(() => { const F = window.__FORMOL; F.TENSAO.APARICOES.fimCorredor(); F.sim(4); const e = []; e.push(F.AI.state); const alvo = F.AI.pos.clone(); for (let k = 0; k < 40 && F.AI.state === 'observe'; k++) { F.P.pos.lerp(alvo, 0.08); F.sim(0.2); } e.push(F.AI.state); F.sim(8); e.push(F.AI.state, F.AI.pos.distanceTo(F.P.pos).toFixed(0)); return e; });
  log('3 aproximar de uma aparição:', r3.join(' → '));

  // 4. perseguição: aceleração, surtos e cansaço (jogador fora de alcance, numa ilha sem saída)
  await reset();
  const r4 = await ev(() => { const F = window.__FORMOL, out = []; F.AI.pos.set(5 * 2 + 1, 0, 13 * 2 + 1); F.P.pos.set(40 * 2 + 1, 0, 13 * 2 + 1); F.AI.grace = 0; F.AI.setState('chase');
    for (let t = 0; t < 30; t += 0.5) { F.AI.lastSeenT = 0; F.AI.lastKnown = F.P.pos.clone(); F.sim(0.5); if (F.AI.pos.distanceTo(F.P.pos) < 6) F.AI.pos.set(5 * 2 + 1, 0, 13 * 2 + 1); if (t % 3 === 0) out.push(t + 's:' + F.IA.PER.v.toFixed(2) + (F.IA.PER.surto > 0 ? '*' : '')); }
    return out; });
  log('4 velocidade na perseguição:', r4.join(' '));

  // 5. jumpscare em quadros
  await reset();
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(21 * 2, 0, 22 * 2); F.P.yaw = 0; F.P.pitch = 0; F.AI.pos.set(21 * 2 + 0.6, 0, 21 * 2 + 0.6); F.sim(0.05); window.__FORMOL_kill = () => { F.AI.state = 'chase'; F.AI.grace = 0; }; });
  await ev(() => { const F = window.__FORMOL; const k = F.killPlayer || null; });
  await p.keyboard.down('AltLeft'); await p.keyboard.press('Digit7'); await p.keyboard.up('AltLeft');
  for (const [ms, nome] of [[120, 'a'], [200, 'b'], [250, 'c']]) { await p.waitForTimeout(ms); await p.screenshot({ path: S + '/susto_' + nome + '.png' }); }
  await p.waitForTimeout(1600);
  log('5 jumpscare: tela de morte', await ev(() => getComputedStyle(document.getElementById('dead')).display), '| fov', await ev(() => window.__FORMOL.camera.fov.toFixed(0)));
  await ev(() => { const F = window.__FORMOL; F.respawn(); document.getElementById('dead').style.display = 'none'; });
  log('  depois de renascer: fov', await ev(() => window.__FORMOL.camera.fov.toFixed(0)), '| estado', await ev(() => window.__FORMOL.AI.state), '| variante', await ev(() => window.__FORMOL.IA.VARIANTE.nome));

  // 6. vários minutos de jogo simulado: jogador andando entre salas, a IA livre
  const r6 = await ev(() => { const F = window.__FORMOL, est = {}, pts = [[21, 21], [21, 14], [8, 13], [30, 13], [22, 6], [9, 20], [33, 20]]; let mortes = 0;
    F.AI.grace = 0;
    for (let i = 0; i < 360; i++) { const [x, z] = pts[(i / 20 | 0) % pts.length]; F.P.pos.lerp(new F.camera.position.constructor(x * 2 + 1, 0, z * 2 + 1), 0.05); F.sim(0.5); est[F.AI.state] = (est[F.AI.state] || 0) + 1; if (F.P.dead) { mortes++; F.respawn(); document.getElementById('dead').style.display = 'none'; F.AI.grace = 0; } }
    return { est, mortes, eventos: F.TENSAO.T.eventos.map(e => e[1]).join(','), travou: F.IA.travamentos }; });
  log('6 três minutos simulados:', JSON.stringify(r6));

  // 7. painel de dev e qualidades gráficas
  log('7 painel dev:', (await ev(() => document.body.innerText.includes('variante'))) ? 'visível' : 'ausente');
  for (const q of [0, 1, 2, 3]) {
    await ev(q => { const F = window.__FORMOL; F.OPT.gfx = q; document.getElementById('o_gfx').click(); F.OPT.gfx = q; F.P.pos.set(21 * 2, 0, 22 * 2); F.P.yaw = 0; F.AI.pos.set(21 * 2, 0, 19.5 * 2); F.AI.yaw = 0; F.AI.state = 'patrol'; F.AI.grace = 1e9; F.sim(0.1); }, q);
    await p.waitForTimeout(400);
    const fps = await ev(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else res(Math.round(n / 1.5)); }; requestAnimationFrame(f); }));
    log('  qualidade', ['BAIXA', 'MÉDIA', 'ALTA', 'ULTRA'][q], 'fps', fps, '| malha', await ev(() => window.__FORMOL.C.pele.visible ? 'alta' : 'LOD'));
  }
  console.log(errs.slice(0, 8).join('\n') || 'sem erros'); await b.close();
})();
