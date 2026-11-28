const { chromium } = require('playwright-core');
const S = require('path').join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const url = require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'index.html')).href;
  await p.goto(url); await p.waitForTimeout(800);
  await p.evaluate(() => localStorage.setItem('formol_save', JSON.stringify({ ch: 3, ids: [1, 2, 3, 4, 5], tapes: [1, 2, 3], office: true, card: true, fotoOpen: true, lamps: [2], killed: false })));
  await p.reload(); await p.waitForTimeout(1500);
  await p.click('#splash'); await p.waitForTimeout(800);
  console.log('continuar:', await p.textContent('#contInfo'));
  await p.click('#contItem'); await p.waitForTimeout(2500);
  const st = await p.evaluate(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); return { ch: F.PROG.ch, lamps: F.PROG.lamps, lampItems: F.LAMPS.map(l => l.active), foto: F.DOORS.foto.opening, office: F.DOORS.office.opening, fogo: F.DOORS.fogo.opening, pos: F.P.pos.toArray().map(v => +v.toFixed(1)), level: F.AI.level }; });
  console.log(JSON.stringify(st));
  await p.evaluate(() => { const pz = document.getElementById('pause'); pz.style.display = 'none'; document.body.classList.remove('paused'); window.__FORMOL.setPaused(false); window.__FORMOL.showMap(true); });
  await p.waitForTimeout(300); await p.screenshot({ path: S + '/c_map.png' });
  await p.evaluate(() => window.__FORMOL.showMap(false));
  // save antigo (só fusíveis)
  await p.evaluate(() => localStorage.setItem('formol_save', JSON.stringify({ ids: [1, 2] })));
  await p.reload(); await p.waitForTimeout(1500); await p.click('#splash'); await p.waitForTimeout(800);
  console.log('save antigo:', await p.textContent('#contInfo'));
  console.log(errs.join('\n') || 'sem erros'); await b.close();
})();
