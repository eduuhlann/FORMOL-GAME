// história 2.0: páginas do diário (posições e regiões), os dois finais, a visão da capa amarela
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
  p.setDefaultTimeout(120000);
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(400); await p.evaluate(() => window.__FORMOL.quickStart()); await p.waitForTimeout(2500);
  const ev = (f, a) => p.evaluate(f, a), log = (...a) => console.log(...a);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); });
  log('páginas:', JSON.stringify(await ev(() => { const F = window.__FORMOL; return F.interact.filter(i => i.diario).map(i => { const x = Math.floor(i.pos.x / 2), z = Math.floor(i.pos.z / 2); return [i.diario, F.regionAt(x, z), F.blocked[z * F.W + x] ? 'BLOQUEADA' : 'livre']; }); })));
  log('celular:', await ev(() => !!window.__FORMOL.interact.find(i => i.title === 'CELULAR DA ANNAH')));
  // ler 3 páginas → final sombrio; ler 5 → final bom
  const final = n => ev(n => { const F = window.__FORMOL; F.PROG.paginas = []; F.interact.filter(i => i.diario).slice(0, n).forEach(i => { F.P.pos.set(i.pos.x, 0, i.pos.z + 0.7); F.P.yaw = 0; F.P.pitch = -0.8; F.sim(0.1); const it = F.findInteract(); if (it && it.diario) { F.pressInteract(); F.closeModal(); } else F.PROG.paginas.push(i.diario); }); return [F.PROG.paginas.length, F.finalBom()]; }, n);
  log('3 páginas →', JSON.stringify(await final(3))); log('5 páginas →', JSON.stringify(await final(5)));
  // visão da capa amarela no corredor central
  const v = await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); F.PROG.ch = 1; F.P.pos.set(4 * 2 + 1, 0, 13 * 2 + 1); F.P.yaw = -Math.PI / 2; F.P.pitch = 0; F.fl.on = false; F.SCARE.annahCD = 0; let vis = false, t = 0; for (; t < 90 && !vis; t += 0.5) { F.sim(0.5); vis = F.VISAO.visible; } return [vis, t, F.VISAO.position.distanceTo(F.P.pos).toFixed(1)]; });
  log('visão da Annah:', JSON.stringify(v)); await p.waitForTimeout(300); await p.screenshot({ path: S + '/visao_annah.png' });
  log('some ao se aproximar:', await ev(() => { const F = window.__FORMOL; const alvo = F.VISAO.position.clone(); for (let k = 0; k < 30 && F.VISAO.visible; k++) { F.P.pos.lerp(alvo, 0.12); F.sim(0.2); } return !F.VISAO.visible; }));
  log('ganhou antes dos finais?', await ev(() => window.__FORMOL.P.won));
  for (const anda of ['portao', 'galeria']) { const r = await ev(a => { const F = window.__FORMOL, A = F.ANNAH; A.visible = true; A.position.set(30 * 2 + 1, 0, 47 * 2 + 1.45); A.userData.anda = a; F.sim(12); return { anda: A.userData.anda, visivel: A.visible, emPe: A.userData.emPe.visible, pos: [A.position.x.toFixed(1), A.position.z.toFixed(1)] }; }, anda); log('Annah anda para', anda, '→', JSON.stringify(r)); await p.screenshot({ path: S + '/final_' + anda + '.png' }); }
  console.log(errs.join('\n') || 'sem erros'); await b.close();
})();
