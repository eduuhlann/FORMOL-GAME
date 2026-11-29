// prólogo: tempo de GPU de cada passada de render (com gl.finish depois de cada uma), num plano escolhido
const { chromium } = require('playwright-core');
const path = require('path'), PLANO = process.argv[2] || 'perfil';
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(180000);
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  for (let t = 0; t < 900; t++) { await p.waitForTimeout(100); if (await p.evaluate(n => window.__FORMOL.ESTRADA.nomePlano === n, PLANO)) break; }
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => new Promise(ok => {
    const F = window.__FORMOL, R = F.renderer, gl = R.getContext(), r0 = R.render.bind(R), acc = [], sh = R.shadowMap; let i = 0, quadros = 0;
    R.render = (s, c) => { gl.finish(); const t = performance.now(); r0(s, c); gl.finish(); const d = performance.now() - t; const k = i++ + ':' + (c.isOrthographicCamera ? 'quad' : (c === F.camera ? 'cena' : 'reflexo')) + (s === F.scene ? '' : '(outra cena)'); acc[k] = (acc[k] || 0) + d; };
    const f = () => { i = 0; if (++quadros < 30) requestAnimationFrame(f); else { R.render = r0; ok(Object.entries(acc).map(([k, v]) => k + ' ' + (v / 30).toFixed(1) + ' ms')); } };
    requestAnimationFrame(f);
  }));
  console.log(PLANO); r.forEach(x => console.log('  ' + x));
  const info = await p.evaluate(() => { const R = window.__FORMOL.renderer; return R.info.render.calls + ' draw calls, ' + R.info.render.triangles + ' triângulos (última passada)'; });
  console.log(info); await b.close();
})();
