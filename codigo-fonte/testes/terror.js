const { chromium } = require('playwright-core');
const S = require('path').join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1500);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  await ev(() => { localStorage.clear(); window.__FORMOL.quickStart(); }); await p.waitForTimeout(900);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); const pz = document.getElementById('pause'); if (pz) pz.style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(120, 0, 5); F.stats.t0 = performance.now() - 120000; });
  log('objetos no chão:', await ev(() => window.__FORMOL.DEBRIS.length), '| sfx:', await ev(() => ['sfx_gaveta', 'sfx_telefone', 'sfx_respira'].map(k => !!window.__FORMOL.A[k]).join(',')));
  // gaveta 7
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(4 * 2 + 1, 0, 22 * 2 + 1); F.P.yaw = Math.PI / 2; F.P.pitch = -0.1; F.sim(0.3); });
  log('gaveta disparou:', await ev(() => window.__FORMOL.SCARE.done.has('gaveta'))); await p.waitForTimeout(3200); await ev(() => window.__FORMOL.sim(2.8)); await p.waitForTimeout(500);
  log('gaveta aberta:', await ev(() => window.__FORMOL.DRAWER.userData.out.toFixed(2))); await p.screenshot({ path: S + '/h_gaveta.png' });
  // objeto no chão
  const deb = await ev(() => { const F = window.__FORMOL, o = F.DEBRIS[0]; F.P.pos.set(o.g.position.x - 1.2, 0, o.g.position.z); F.P.yaw = -Math.PI / 2; F.P.crouch = false; F.P.noiseLevel = 0; F.AI.pos.set(F.P.pos.x + 8, 0, F.P.pos.z); F.AI.grace = 0; F.AI.state = 'patrol'; return o.kind; });
  await p.keyboard.down('KeyW'); await ev(() => window.__FORMOL.sim(1)); await p.keyboard.up('KeyW');
  log('chutou', deb, '→ ruído', await ev(() => window.__FORMOL.P.noiseLevel.toFixed(2)), '| IA', await ev(() => window.__FORMOL.AI.state));
  await ev(() => { const F = window.__FORMOL; F.AI.grace = 9999; F.AI.pos.set(120, 0, 5); F.AI.state = 'patrol'; F.AI.path = []; });
  // telefone
  await ev(() => { const F = window.__FORMOL; F.P.installed = 2; F.P.pos.set(24 * 2 + 1, 0, 22 * 2 + 1); F.P.yaw = 0; F.sim(0.3); }); await p.waitForTimeout(2600); await ev(() => window.__FORMOL.sim(0.5));
  log('telefone tocando:', await ev(() => window.__FORMOL.PHONE.ring.toFixed(1)), 'foco:', await ev(() => { const it = window.__FORMOL.findInteract(); return it && it.type; }));
  await ev(() => window.__FORMOL.pressInteract()); await p.waitForTimeout(500); log('atendeu:', await ev(() => document.getElementById('msg').textContent));
  // vulto (alucinação)
  await ev(() => { const F = window.__FORMOL; F.P.installed = 0; F.P.pos.set(3 * 2 + 1, 0, 13 * 2 + 1); F.P.yaw = -Math.PI / 2; F.P.pitch = 0; F.fl.on = false; F.FEAR = 0.95; F.SCARE.phantomCD = 0; for (let i = 0; i < 60 && !F.PHANTOM.visible; i++) F.sim(0.2); });
  log('vulto visível:', await ev(() => window.__FORMOL.PHANTOM.visible), await ev(() => window.__FORMOL.PHANTOM.position.toArray().map(v => v.toFixed(0)).join(',')));
  await p.waitForTimeout(300); await p.screenshot({ path: S + '/h_vulto.png' });
  await ev(() => { const F = window.__FORMOL; F.fl.on = true; F.sim(0.6); }); log('vulto some com a luz:', !(await ev(() => window.__FORMOL.PHANTOM.visible)));
  // morte em primeira pessoa
  await ev(() => { const F = window.__FORMOL; F.FEAR = 0; F.AI.pos.set(F.P.pos.x - 3, 0, F.P.pos.z); F.killPlayer('grab'); });
  await p.waitForTimeout(350); await p.screenshot({ path: S + '/h_morte.png' }); await p.waitForTimeout(1600);
  log('tela de morte:', await ev(() => document.getElementById('dead').style.display));
  await ev(() => { document.getElementById('dead').style.display = 'none'; window.__FORMOL.respawn(); });
  // porta corta-fogo no cap. II
  await ev(() => { const F = window.__FORMOL; F.PROG.ch = 2; F.DOORS.fogo.opening = false; F.DOORS.fogo.open = 0; F.DOORS.fogo.applied = false; });
  await ev(() => { const F = window.__FORMOL; F.DOORS.fogo.opening = true; F.DOORS.fogo.open = 0.99; F.sim(0.5); F.AI.grace = 9999; F.AI.pos.set(5, 0, 5); F.P.pos.set(47 * 2 + 1, 0, 6 * 2 + 1); F.sim(0.3); });
  await p.waitForTimeout(2000); log('porta fechou (bloqueada):', await ev(() => window.__FORMOL.blocked[13 * window.__FORMOL.W + 43] === 1));
  await p.waitForTimeout(9500); log('porta reabriu:', await ev(() => window.__FORMOL.blocked[13 * window.__FORMOL.W + 43] === 0));
  // pesadelo
  await ev(() => { window.__FORMOL.OPT.hard = true; }); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  log('Tab no pesadelo:', await ev(() => document.getElementById('map').style.display), await ev(() => document.getElementById('msg').textContent));
  console.log(errs.slice(0, 10).join('\n') || 'sem erros'); await b.close();
})();
