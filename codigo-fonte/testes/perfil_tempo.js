// prólogo: por segundo de cena, quanto do quadro vai na lógica (estradaQuadro), no render e no resto (áudio, GC, outros)
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(180000);
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  for (let t = 0; t < 900; t++) { await p.waitForTimeout(100); if (await p.evaluate(() => window.__FORMOL.ESTRADA.ativa)) break; }
  await p.evaluate(() => {
    const F = window.__FORMOL, R = F.renderer, E = F.ESTRADA, S = window.__seg = {};
    const r0 = R.render.bind(R); let acR = 0, nR = 0; R.render = (s, c) => { const t = performance.now(); r0(s, c); acR += performance.now() - t; nR++; };
    // a lógica da cena roda via CINE.custom = estradaQuadro: embrulha a função a cada quadro
    let acL = 0, ult = performance.now();
    const loop = () => { if (!E.ativa) return; const t = performance.now(), dt = t - ult; ult = t; const k = Math.floor(E.t); const q = S[k] = S[k] || { n: 0, q: 0, r: 0, nr: 0, pl: E.nomePlano }; q.n++; q.q += dt; q.r += acR; q.nr += nR; acR = 0; nR = 0; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  for (let t = 0; t < 120; t++) { await p.waitForTimeout(1000); if (!(await p.evaluate(() => window.__FORMOL.ESTRADA.ativa))) break; }
  const S = await p.evaluate(() => window.__seg);
  for (const [k, q] of Object.entries(S)) console.log(String(k).padStart(3), (q.pl || '').padEnd(9), 'quadro', (q.q / q.n).toFixed(0).padStart(4), 'ms  render(cpu)', (q.r / q.n).toFixed(0).padStart(4), 'ms  renders/quadro', (q.nr / q.n).toFixed(1));
  await b.close();
})();
