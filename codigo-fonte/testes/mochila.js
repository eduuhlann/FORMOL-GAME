// mochila (pilhas, itens, largar, documentos), sessões do Dr. Varela fáceis de achar e áudio da fita 10
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); });
  await p.waitForTimeout(1500);
  // pega uma pilha do chão: vai para a mochila
  const pil = await ev(() => { const F = window.__FORMOL, it = F.interact.find(i => i.type === 'battery' && i.active); F.P.pos.set(it.pos.x, 0, it.pos.z + 0.5); F.P.yaw = 0; F.fl.battery = 40; F.sim(0.1); F.pressInteract(); return { pilhas: F.P.pilhas, bateria: Math.round(F.fl.battery), msg: document.getElementById('msg').textContent }; });
  log('pegou pilha:', JSON.stringify(pil));
  await p.keyboard.press('KeyR'); await p.waitForTimeout(200);
  log('[R] trocou:', await ev(() => JSON.stringify({ pilhas: window.__FORMOL.P.pilhas, bateria: Math.round(window.__FORMOL.fl.battery) })));
  // enche a mochila e abre
  await ev(() => { const F = window.__FORMOL; F.P.pilhas = 3; F.P.flares = 2; F.P.bottles = 1; F.PROG.tapes = [1, 2, 9]; F.PROG.paginas = [1, 2]; });
  await p.keyboard.press('KeyI'); await p.waitForTimeout(400);
  log('mochila aberta:', await ev(() => window.__FORMOL.UI.modal), '| itens:', await ev(() => [...document.querySelectorAll('#mo_slots .mo-s b')].map(e => e.textContent).join(', ')), '| docs:', await ev(() => document.querySelectorAll('#mo_docs .mo-s').length));
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(150);
  await p.screenshot({ path: S + '/mochila.png' });
  await p.keyboard.press('KeyX'); await p.waitForTimeout(300);
  log('largou 1 sinalizador:', await ev(() => window.__FORMOL.P.flares), '| no chão:', await ev(() => window.__FORMOL.interact.filter(i => i.type === 'flare' && i.active).length));
  await p.keyboard.press('KeyI'); await p.waitForTimeout(200);
  log('fechou:', await ev(() => window.__FORMOL.UI.modal === null), '| HUD:', await ev(() => document.getElementById('items').textContent));
  // capítulo II: as sessões
  await ev(() => { const F = window.__FORMOL; F.PROG.ch = 2; F.PROG.tapes = [1, 2, 9]; F.sim(0.2); });
  await p.waitForTimeout(600);
  log('objetivo:', await ev(() => document.getElementById('obj').innerText.replace(/\n/g, ' | ')));
  const t5 = await ev(() => { const it = window.__FORMOL.interact.find(i => i.type === 'tape' && i.n === 5); return [it.pos.x, it.pos.y, it.pos.z]; });
  log('fita 5 no banquinho:', t5.map(v => v.toFixed(2)).join(', '));
  await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${t5[0]}, 0, ${t5[2] + 2.0}); F.P.yaw = 0; F.P.pitch = -0.35; F.fl.on = true; F.fl.battery = 100; F.sim(0.5);})()`);
  await p.waitForTimeout(800); await p.screenshot({ path: S + '/sessao5.png' });
  await p.keyboard.down('Tab'); await p.waitForTimeout(400); await p.screenshot({ path: S + '/sessoes_mapa.png' }); await p.keyboard.up('Tab');
  // fita 10: áudio carregado
  log('fita 10 (trechos de áudio):', await ev(() => (window.__FORMOL.A.tapes && window.__FORMOL.A.tapes[10] || []).filter(Boolean).length));
  log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
