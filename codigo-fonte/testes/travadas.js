// prólogo: mede o tempo de cada quadro e aponta as travadas (quadros longos), com o plano da câmera
// e quantos shaders foram compilados no meio da cena (compilação durante o jogo é a causa clássica de travada)
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(180000);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  for (let t = 0; t < 900; t++) { await p.waitForTimeout(100); if (await p.evaluate(() => window.__FORMOL.ESTRADA.ativa)) break; }
  await p.evaluate(() => {
    const F = window.__FORMOL, R = F.renderer; window.__med = { q: [], prog: [] }; let ult = performance.now(), np = R.info.programs.length;
    const loop = () => { const E = F.ESTRADA; if (!E.ativa) return; const t = performance.now(), dt = t - ult; ult = t;
      const n = R.info.programs.length; window.__med.q.push([+(E.t || 0).toFixed(2), +dt.toFixed(1), E.nomePlano, n - np]); if (n !== np) window.__med.prog.push([+(E.t || 0).toFixed(2), R.info.programs.slice(np).map(p => (p.name || '') + '|' + String(p.cacheKey).replace(/s+/g, ' ').slice(0, 160)).join(' // ')]); np = n; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  });
  for (let t = 0; t < 120; t++) { await p.waitForTimeout(1000); if (!(await p.evaluate(() => window.__FORMOL.ESTRADA.ativa))) break; }
  const m = await p.evaluate(() => window.__med);
  const dts = m.q.map(x => x[1]).sort((a, b) => a - b), med = dts[dts.length >> 1], p95 = dts[Math.floor(dts.length * 0.95)], p99 = dts[Math.floor(dts.length * 0.99)];
  console.log('quadros', dts.length, 'mediana', med, 'ms  p95', p95, ' p99', p99, ' fps médio', (1000 / (m.q.reduce((s, x) => s + x[1], 0) / m.q.length)).toFixed(1));
  const trav = m.q.filter(x => x[1] > Math.max(50, med * 2.5));
  console.log('travadas (>', Math.max(50, med * 2.5).toFixed(0), 'ms):', trav.length); trav.slice(0, 30).forEach(x => console.log('  t', x[0], 'quadro', x[1], 'ms', x[2], x[3] ? '+' + x[3] + ' shaders' : ''));
  const porPl = {}; m.q.forEach(x => { const k = x[2] || '?'; (porPl[k] = porPl[k] || []).push(x[1]); }); for (const [k, v] of Object.entries(porPl)) console.log('  plano', k.padEnd(9), 'média', (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1), 'ms', 'máx', Math.max(...v).toFixed(0));
  console.log('shaders compilados durante a cena:', JSON.stringify(m.prog));
  console.log(errs.length ? errs.slice(0, 3) : 'sem erros'); await b.close();
})();
