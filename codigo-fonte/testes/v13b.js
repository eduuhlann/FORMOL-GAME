const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1200);
  const ev = f => p.evaluate(f);
  await ev(() => window.__FORMOL.quickStart()); await p.waitForTimeout(600);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); F.setPaused(false); }); await p.waitForTimeout(1800);
  const beds = await ev(() => window.__FORMOL.scene ? 0 : 0);
  for (const [name, x, z, yaw, pitch] of [['corpo_lado', 4 * 2 + 1 + 1.7, 18 * 2 + 1, Math.PI / 2, -0.55], ['corpo_pes', 9 * 2 + 1, 18 * 2 + 1 + 1.9, 0, -0.5], ['corpo_mesa', 3 * 2 + 1 + 1.6, 22 * 2 + 1, Math.PI / 2, -0.6]]) {
    await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.sim(0.8);})()`); await p.waitForTimeout(500); await p.screenshot({ path: S + '/v13_' + name + '.png' });
  }
  await b.close();
})();
