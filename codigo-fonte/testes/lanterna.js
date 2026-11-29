// lanterna: liga/desliga com F, com bateria cheia, baixa, zerada e com pilha na mochila
const { chromium } = require('playwright-core'); const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); });
  await p.waitForTimeout(1500);
  const est = () => ev(() => { const F = window.__FORMOL; return JSON.stringify({ on: F.fl.on, bat: Math.round(F.fl.battery), stow: F.fl.stow, luz: +(F.flash ? F.flash.intensity : -1).toFixed(1), modal: F.UI.modal, MODE: F.MODE, pilhas: F.P.pilhas, msg: document.getElementById('msg').textContent.slice(0, 80) }); });
  console.log('início      ', await est());
  await p.keyboard.press('KeyF'); await p.waitForTimeout(400); console.log('F           ', await est());
  await p.keyboard.press('KeyF'); await p.waitForTimeout(400); console.log('F de novo   ', await est());
  await ev(() => { window.__FORMOL.fl.battery = 0; }); await p.waitForTimeout(400); console.log('bateria 0   ', await est());
  await p.keyboard.press('KeyF'); await p.waitForTimeout(400); console.log('F (sem bat.)', await est());
  await ev(() => { window.__FORMOL.P.pilhas = 1; window.__FORMOL.fl.on = false; }); await p.keyboard.press('KeyF'); await p.waitForTimeout(400); console.log('F (0%, pilha na mochila)', await est());
  await p.keyboard.press('KeyF'); await p.waitForTimeout(400); console.log('F           ', await est());
  console.log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
