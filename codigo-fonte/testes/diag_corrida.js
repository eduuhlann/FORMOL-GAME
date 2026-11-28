// diagnóstico: o que acontece com a lanterna ao correr (W + Shift)
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 900, height: 540 } });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1200);
  await p.evaluate(() => window.__FORMOL.quickStart()); await p.waitForTimeout(700);
  await p.evaluate(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); F.setPaused(false); F.P.pos.set(3 * 2 + 1, 0, 13 * 2 + 1); F.P.yaw = -Math.PI / 2; });
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  const r = await p.evaluate(() => { const F = window.__FORMOL, out = []; for (let i = 0; i < 90; i++) { F.sim(1 / 30); const h = F.hand; out.push([F.flash ? 0 : 0, +h.position.y.toFixed(3), +h.rotation.x.toFixed(3), +F.CAM.amp.toFixed(2), F.P.holdBreath, +F.P.stamina.toFixed(2), +window.__FORMOL.scene.children.length]); } return out; });
  await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
  const lightI = await p.evaluate(() => { const F = window.__FORMOL; let mn = 1e9, mx = 0; for (let i = 0; i < 60; i++) { F.sim(1 / 30); } return 0; });
  console.log('mão y / rot x / amp / prendendo respiração / fôlego (a cada 10 quadros):');
  r.filter((_, i) => i % 10 === 0).forEach(x => console.log(JSON.stringify(x.slice(1, 6))));
  await b.close();
})();
