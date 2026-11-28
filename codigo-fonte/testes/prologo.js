// prólogo (radionovela) + introdução: legendas, cartelas e passagem para o jogo
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
  p.setDefaultTimeout(120000);
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]'); 
  const seen = new Set();
  for (let t = 0; t < 150; t++) {
    await p.waitForTimeout(1000);
    const sub = (await p.evaluate(() => document.getElementById('subs').style.opacity !== '0' ? document.getElementById('subs').innerText : '')).trim();
    const crd = (await p.evaluate(() => document.getElementById('card').style.opacity === '1' ? document.getElementById('cardTxt').innerText : '')).trim();
    for (const x of [sub, crd]) if (x && !seen.has(x)) { seen.add(x); console.log(String(t).padStart(3), x.replace(/\n/g, ' / ')); }
    if (t === 4 || t === 40 || t === 75) await p.screenshot({ path: S + '/pro_' + t + '.png' });
    const modo = await p.evaluate(() => window.__FORMOL.MODE);
    if (modo === 'game') { console.log('jogo começou em', t, 's'); break; }
  }
  console.log(errs.join('\n') || 'sem erros'); await b.close();
})();
