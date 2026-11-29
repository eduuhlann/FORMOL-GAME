// minigame da manivela do portão do pátio: mouse em círculos, A/D alternados, as travas e o portão abrindo
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); F.PROG.ch = 4; F.PROG.crank = true; F.PROG.gateOpen = false; F.P.pos.set(30 * 2 + 1, 0, 43 * 2 + 1.2); F.P.yaw = Math.PI; F.sim(0.3); });
  log('prompt:', await ev(() => { const it = window.__FORMOL.findInteract(); return it && it.type + ':' + (it.door && it.door.key); }));
  await ev(() => window.__FORMOL.pressInteract()); await p.waitForTimeout(300);
  const est = () => ev(() => { const C = window.__FORMOL.CR; return `ativo=${C.active} prog=${Math.round(C.prog * 100)}% travado=${C.travado} travas=${C.travas.length} portão=${window.__FORMOL.PROG.gateOpen}`; });
  log('abriu:', await est());
  // mouse em círculos no sentido horário (o jogo projeta o movimento na tangente da manivela)
  for (let k = 0; k < 60; k++) { const a = k * 0.5; await p.mouse.move(550 + Math.cos(a) * 120, 310 + Math.sin(a) * 120); await p.waitForTimeout(16); }
  log('após círculos com o mouse:', await est());
  await p.screenshot({ path: S + '/manivela.png' });
  // A e D alternados, rápido (vence as travas com o tranco)
  for (let k = 0; k < 400; k++) { await p.keyboard.press(k % 2 ? 'KeyD' : 'KeyA'); await p.waitForTimeout(25); if (k === 40) { log('no meio:', await est()); await p.screenshot({ path: S + '/manivela2.png' }); } if (await ev(() => !window.__FORMOL.CR.active)) break; }
  await p.waitForTimeout(800);
  log('fim:', await est(), '| msg:', await ev(() => document.getElementById('msg').textContent));
  log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
