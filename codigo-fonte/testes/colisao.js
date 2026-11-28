// colisão pelo tamanho real: passar rente aos armários do corredor leste e não atravessar os móveis
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 800, height: 500 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1200);
  await p.evaluate(() => localStorage.setItem('formol_save', JSON.stringify({ v: 2, ch: 2, ids: [1, 2, 3, 4, 5], met: true })));
  await p.reload(); await p.waitForTimeout(1200); await p.click('#splash'); await p.waitForTimeout(500); await p.click('#contItem'); await p.waitForTimeout(2500);
  await p.evaluate(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); F.setPaused(false); });
  const walk = async (label, x, z, yaw, sec) => {
    const r = await p.evaluate(([x, z, yaw, sec]) => { const F = window.__FORMOL; F.P.pos.set(x, 0, z); F.P.yaw = yaw; F.P.vel && F.P.vel.set(0, 0, 0); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); F.sim(sec); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); return [F.P.pos.x.toFixed(2), F.P.pos.z.toFixed(2)]; }, [x, z, yaw, sec]);
    console.log(label.padEnd(52), 'de', x.toFixed(1) + ',' + z.toFixed(1), '→', r.join(','));
  };
  // corredor leste (z 13–14 → 26..30 m); armário em (52,13) encostado na parede norte
  await walk('corredor leste, rente ao armário (52,13), indo p/ oeste', 53 * 2 + 1, 13 * 2 + 1.2, Math.PI / 2, 2);
  await walk('corredor leste, armário (64,13), indo p/ leste', 62 * 2 + 1, 13 * 2 + 1.2, -Math.PI / 2, 2);
  // não pode atravessar: andar de frente contra o armário
  await walk('de frente para o armário (52,13) — deve parar', 52 * 2 + 1, 14 * 2 + 1, 0, 2);
  // não pode atravessar uma maca do necrotério
  await walk('contra a maca (9,18) — deve parar', 9 * 2 + 1, 20 * 2 + 1, 0, 3);
  console.log(errs.join('\n') || 'sem erros'); await b.close();
})();
