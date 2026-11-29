// os corpos (Dr. Varela e Annah) e o céu do pátio ao amanhecer
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = (f, a) => p.evaluate(f, a);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); F.fl.on = true; F.fl.battery = 100; });
  await p.waitForTimeout(1500);
  // Varela
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(62 * 2 + 1 - 1.6, 0, 5 * 2 + 1 + 1.4); F.P.yaw = -0.87; F.P.pitch = -0.55; F.sim(0.3); });
  await p.waitForTimeout(700); await p.screenshot({ path: S + '/varela.png' });
  // pátio ao amanhecer, como no jogo: manivela → startDawnRun → sunrise
  await ev(() => { const F = window.__FORMOL; F.PROG.ch = 4; F.PROG.crank = true; F.startDawnRun(); F.sunrise(); F.FIM.fase = 'banco'; const q = F.FIM.it.pos; F.P.pos.set(q.x, 0, q.z - 1.8); F.P.yaw = Math.PI; F.P.pitch = -0.35; F.sim(1); });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: S + '/annah_banco.png' });
  await ev(() => { const F = window.__FORMOL; F.P.pitch = 0.25; F.sim(0.1); }); await p.waitForTimeout(500); await p.screenshot({ path: S + '/patio_ceu.png' });
  await ev(() => { const F = window.__FORMOL; F.P.yaw = 0; F.P.pitch = 0.1; F.sim(0.1); }); await p.waitForTimeout(500); await p.screenshot({ path: S + '/patio_ceu2.png' });
  console.log(await ev(() => { const F = window.__FORMOL; return 'bg=' + (F.scene.background.isTexture ? 'textura' : F.scene.background.getHexString()) + ' fog=' + F.scene.fog.color.getHexString() + ' dens=' + F.scene.fog.density + ' DAWN=' + F.DAWN.phase; }));
  console.log(errs.length ? errs.slice(0, 5) : 'sem erros'); await b.close();
})();
