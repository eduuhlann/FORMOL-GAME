// lanterna com entrada de verdade: tecla F e roda do mouse; mede a intensidade real da luz e fotografa
const { chromium } = require('playwright-core'); const path = require('path'), S = path.join(__dirname, 'capturas');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); F.P.pos.set(10 * 2 + 1, 0, 13 * 2 + 1); F.P.yaw = Math.PI / 2; F.P.pitch = -0.25; });
  await p.waitForTimeout(1500);
  const est = () => ev(() => { const F = window.__FORMOL; return JSON.stringify({ on: F.fl.on, bat: Math.round(F.fl.battery), stow: F.fl.stow, stowK: +F.TORCH.stowK.toFixed(2), luz: +F.flash.intensity.toFixed(1), noLight: F.OPT.noLight, playing: F.playing, paused: F.paused, MODE: F.MODE, modal: F.UI.modal }); });
  await p.mouse.move(550, 310);
  console.log('início       ', await est()); await p.screenshot({ path: S + '/lant_0.png' });
  await p.keyboard.press('KeyF'); await p.waitForTimeout(600); console.log('F            ', await est()); await p.screenshot({ path: S + '/lant_1.png' });
  await p.keyboard.press('KeyF'); await p.waitForTimeout(600); console.log('F            ', await est());
  await p.mouse.wheel(0, 120); await p.waitForTimeout(900); console.log('roda ↓       ', await est()); await p.screenshot({ path: S + '/lant_2.png' });
  await p.mouse.wheel(0, -120); await p.waitForTimeout(900); console.log('roda ↑       ', await est());
  console.log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
