// prólogo: cutscene do carro até o sanatório — capturas por enquadramento, fps
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } }); p.setDefaultTimeout(120000);
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  const vistos = {};
  for (let t = 0; t < 110; t++) {
    await p.waitForTimeout(1000);
    const st = await p.evaluate(() => { const E = window.__FORMOL.ESTRADA; if (!E.ativa) return null; return { u: E.u.toFixed(2), vel: E.vel.toFixed(1), plano: E.nomePlano, card: document.getElementById('card').style.opacity }; });
    if (!st) { if (t > 20) { console.log('estrada desligada em', t, 's'); break; } continue; }
    if (!vistos[st.plano] && st.card !== '1') { vistos[st.plano] = 1; await p.waitForTimeout(700); await p.screenshot({ path: S + '/estrada_' + st.plano + '.png' }); console.log(String(t).padStart(3), st.plano, 'u', st.u, 'vel', st.vel); }
    if (st.plano === 'chegada' && !vistos.chegada2 && vistos.chegada) { vistos.chegada2 = 1; await p.waitForTimeout(3500); await p.screenshot({ path: S + '/estrada_chegada2.png' }); }
    if (t === 12) console.log('rodas:', await p.evaluate(() => { const E = window.__FORMOL.ESTRADA; const a = E.rodas.map(r => r.rotation.x.toFixed(1)); return E.rodas.length + ' giro ' + a.join(',') + ' filhos ' + E.rodas.map(r => r.children.length).join(','); }));
    if (t === 30) console.log('fps:', await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1500) requestAnimationFrame(f); else r(Math.round(n / 1.5)); }; requestAnimationFrame(f); })));
  }
  console.log(errs.slice(0, 6).join('\n') || 'sem erros'); await b.close();
})();
