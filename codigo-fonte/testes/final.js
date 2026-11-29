// o fim do capítulo IV: o saco no banco, a polícia, carregar a Annah, ser preso, fugir pela floresta
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } }); p.setDefaultTimeout(200000);
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); F.PROG.ch = 4; F.PROG.gateOpen = true; F.FIM.fase = ''; });
  await ev(() => { const F = window.__FORMOL; F.FIM.fase = 'banco'; F.FIM.it.active = true; const q = F.FIM.it.pos; F.P.pos.set(q.x, 0, q.z - 0.6); F.P.yaw = Math.PI; F.P.pitch = -0.45; F.fl.on = true; F.fl.battery = 100; F.sim(0.5); });
  await p.waitForTimeout(900); await p.screenshot({ path: S + '/fim_banco.png' });
  log('prompt:', await ev(() => document.getElementById('prompt') ? document.getElementById('prompt').textContent : ''), '| objetivo:', await ev(() => document.getElementById('obj').innerText.replace(/\n/g, ' | ')));
  await ev(() => window.__FORMOL.pressInteract());
  for (let i = 0; i < 120; i++) { await p.waitForTimeout(1000); if (i === 6) await p.screenshot({ path: S + '/fim_ziper.png' }); if (await ev(() => window.__FORMOL.FIM.fase === 'pronto')) { log('pronto em', i, 's'); break; } }
  await ev(() => window.__FORMOL.pressInteract()); await p.waitForTimeout(1500);
  log('fuga:', await ev(() => JSON.stringify({ fase: window.__FORMOL.FIM.fase, cron: document.getElementById('cron').textContent, vis: document.getElementById('cron').style.display })), '| objetivo:', await ev(() => document.getElementById('obj').innerText.replace(/\n/g, ' | ')));
  await ev(() => { const F = window.__FORMOL; F.P.pitch = 0; F.P.yaw = 0; F.sim(0.3); }); await p.waitForTimeout(500); await p.screenshot({ path: S + '/fim_carregando.png' });
  // o tempo acaba (pulado com: node final.js direto — reproduz sair pela porta sem ter sido preso antes)
  if (process.argv[2] !== 'direto') {
  await ev(() => { window.__FORMOL.FIM.t = 2; }); await p.waitForTimeout(6000); await p.screenshot({ path: S + '/fim_preso.png' });
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(1000); if (await ev(() => window.__FORMOL.FIM.fase === 'fuga')) { log('recomeçou a fuga em', i, 's'); break; } }
  }
  // chega à saída de serviço do crematório
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(61 * 2 + 1.3, 0, 29 * 2 + 1); F.P.yaw = -Math.PI / 2; F.P.pitch = 0; F.sim(0.3); });
  await p.waitForTimeout(500); await p.screenshot({ path: S + '/fim_porta.png' });
  log('porta:', await ev(() => { const it = window.__FORMOL.findInteract(); return it && it.type; }));
  await ev(() => window.__FORMOL.pressInteract());
  await p.waitForTimeout(8000); await p.screenshot({ path: S + '/fim_floresta1.png' });
  await p.waitForTimeout(5000); await p.screenshot({ path: S + '/fim_floresta2.png' });
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(1000); if (await ev(() => window.__FORMOL.P.won)) break; }
  await p.waitForTimeout(3000); await p.screenshot({ path: S + '/fim_creditos.png' }); await p.waitForTimeout(16000); await p.screenshot({ path: S + '/fim_tela.png' });
  log('venceu:', await ev(() => window.__FORMOL.P.won), '| título:', await ev(() => document.getElementById('win_title').textContent));
  log(errs.length ? errs.slice(0, 5) : 'sem erros'); await b.close();
})();
