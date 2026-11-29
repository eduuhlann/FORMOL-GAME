// prólogo: quando um shader é compilado no meio da cena, mostra em que ele difere do parecido mais próximo já existente
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(180000);
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  for (let t = 0; t < 900; t++) { await p.waitForTimeout(100); if (await p.evaluate(() => window.__FORMOL.ESTRADA.ativa)) break; }
  await p.evaluate(() => { const F = window.__FORMOL, R = F.renderer; let np = R.info.programs.length; window.__dif = [];
    const loop = () => { const E = F.ESTRADA; if (!E.ativa) return; const ps = R.info.programs; if (ps.length !== np) { for (const n of ps.slice(np)) { const a = String(n.cacheKey).split(','); let best = null, bd = 1e9; for (const o of ps.slice(0, np)) { const b = String(o.cacheKey).split(','); if (b.length !== a.length) continue; let d = 0; a.forEach((x, i) => { if (x !== b[i]) d++; }); if (d < bd) { bd = d; best = b; } } window.__dif.push(E.t.toFixed(1) + ' ' + E.nomePlano + ' ' + a[0] + (best ? ' difere em: ' + a.map((x, i) => x !== best[i] ? '#' + i + ' ' + String(best[i]).slice(0, 40) + ' -> ' + String(x).slice(0, 40) : null).filter(Boolean).join(' | ') : ' (nenhum parecido)')); } np = ps.length; } requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
  for (let t = 0; t < 120; t++) { await p.waitForTimeout(1000); if (!(await p.evaluate(() => window.__FORMOL.ESTRADA.ativa))) break; }
  (await p.evaluate(() => window.__dif)).forEach(x => console.log(x)); await b.close();
})();
