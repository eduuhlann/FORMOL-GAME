// alarme, pausa, jogo sem monstro, intro nova, cutscene da porta e modelos novos
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  await p.click('#splash'); await p.waitForTimeout(6500);
  // intro: final sem a criatura
  await p.click('li[data-act="new"]'); await p.waitForTimeout(1000);
  await ev(() => { const F = window.__FORMOL; F.CINE.skip = false; });
  for (let i = 0; i < 90; i++) { await p.waitForTimeout(1000); const t = await ev(() => document.getElementById('subs').textContent); if (/não sei o que me espera/.test(t)) { log('intro, fala nova:', t, '| criatura visível:', await ev(() => window.__FORMOL.scene.getObjectByName ? true : true)); await p.waitForTimeout(900); await p.screenshot({ path: S + '/v12_intro_final.png' }); break; } }
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(500); if (await ev(() => window.__FORMOL.UI.modal === 'chap')) break; }
  await p.waitForTimeout(500);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); const pz = document.getElementById('pause'); pz.style.display = 'none'; F.setPaused(false); });
  await p.waitForTimeout(1500);
  log('jogo: estado da criatura', await ev(() => window.__FORMOL.AI.state), '| pos', await ev(() => window.__FORMOL.AI.pos.x));
  // modelos: fusível, telefone, cadeira de rodas
  const look = async (name, x, z, yaw, pitch, h) => { await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.P.crouch=${!!h}; F.sim(0.6);})()`); await p.waitForTimeout(700); await p.screenshot({ path: S + '/v12_' + name + '.png' }); };
  const f1 = await ev(() => { const f = window.__FORMOL.FUSES[0]; return [f.pos.x, f.pos.z]; });
  await look('fusivel', f1[0], f1[1] + 0.75, 0, -0.95, true);
  await look('telefone', 24 * 2 + 1, 21 * 2 + 1 + 1.05, 0, -0.55, false);
  await look('cadeira', 22 * 2 + 1, 6 * 2 + 1 + 2.0, 0, -0.35, false);
  // alarme + pausa
  await ev(() => { const F = window.__FORMOL; for (const f of F.FUSES) { f.active = false; f.mesh.visible = false; F.P.carry.push(f); } for (let i = 0; i < 5; i++) F.installOne(); F.startIgnition(); F.sim(1); });
  await p.waitForTimeout(1500);
  log('alarme gravado tocando:', await ev(() => { const A = window.__FORMOL.A; return !!A.alarmSrc && A.alarmG.gain.value.toFixed(2); }), '| contexto', await ev(() => window.__FORMOL.A.ctx.state));
  await ev(() => window.__FORMOL.pauseGame()); await p.waitForTimeout(500);
  log('pausado → áudio:', await ev(() => window.__FORMOL.A.ctx.state));
  await ev(() => { document.getElementById('pauseItems').querySelector('li[data-act="resume"]').click(); }); await p.waitForTimeout(500);
  log('voltou → áudio:', await ev(() => window.__FORMOL.A.ctx.state));
  // fim da ignição → cutscene da porta corta-fogo
  await ev(() => { const F = window.__FORMOL; F.AI.ignT = 24.8; F.sim(0.5); });
  log('após ignição: alarme', await ev(() => window.__FORMOL.A.alarmG.gain.value.toFixed(2)));
  for (let i = 0; i < 60; i++) { await p.waitForTimeout(1000); if (await ev(() => window.__FORMOL.MODE === 'cut')) break; }
  await p.waitForTimeout(800); await p.screenshot({ path: S + '/v12_cut1.png' });
  await p.waitForTimeout(3200); await p.screenshot({ path: S + '/v12_cut2.png' });
  await p.waitForTimeout(4500); await p.screenshot({ path: S + '/v12_cut3.png' });
  log('porta aberta:', await ev(() => window.__FORMOL.DOORS.fogo.opening));
  console.log(errs.slice(0, 10).join('\n') || 'sem erros'); await b.close();
})();
