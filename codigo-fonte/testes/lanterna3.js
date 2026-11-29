// lanterna depois do caminho real: menu → novo jogo → prólogo → intro (pulando com a tecla de pular)
const { chromium } = require('playwright-core'); const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1500);
  const ev = f => p.evaluate(f);
  await ev(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(600); await p.click('#mainItems li[data-act="new"]');
  const est = () => ev(() => { const F = window.__FORMOL; return JSON.stringify({ MODE: F.MODE, playing: F.playing, paused: F.paused, modal: F.UI.modal, on: F.fl.on, stow: F.fl.stow, luz: +F.flash.intensity.toFixed(1), bat: Math.round(F.fl.battery), hidden: !!F.P.hidden, noLight: F.OPT.noLight }); });
  for (let i = 0; i < 240; i++) {
    await p.keyboard.down('Space'); await p.waitForTimeout(1300); await p.keyboard.up('Space'); await p.waitForTimeout(200);
    const s = JSON.parse(await est()); if (s.MODE === 'game' && s.playing) { console.log('em jogo depois de', i, 'pulos'); break; }
    if (await ev(() => window.__FORMOL.UI.modal === 'chap')) { await ev(() => { window.__FORMOL.UI.t0 = 0; window.__FORMOL.closeModal(); }); }
  }
  await p.waitForTimeout(1500); if (await ev(() => !!window.__FORMOL.UI.modal)) { await ev(() => { window.__FORMOL.UI.t0 = 0; window.__FORMOL.closeModal(); }); await p.waitForTimeout(500); }
  console.log('início ', await est());
  await p.keyboard.press('KeyF'); await p.waitForTimeout(600); console.log('F      ', await est());
  await p.keyboard.press('KeyF'); await p.waitForTimeout(600); console.log('F      ', await est());
  await p.mouse.wheel(0, 120); await p.waitForTimeout(900); console.log('roda ↓ ', await est());
  await p.mouse.wheel(0, -120); await p.waitForTimeout(900); console.log('roda ↑ ', await est());
  console.log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
