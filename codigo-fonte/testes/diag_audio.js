// diagnóstico: o que está tocando no menu, na intro e no começo do jogo (música, ruídos contínuos)
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 900, height: 540 } });
  await p.goto(require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  await p.click('#splash'); await p.waitForTimeout(7000);
  await p.evaluate(() => { const A = window.__FORMOL.A, an = A.ctx.createAnalyser(); an.fftSize = 4096; A.master.connect(an); window.__an = an; });
  const sample = label => p.evaluate(lbl => {
    const F = window.__FORMOL, A = F.A, an = window.__an, d = new Float32Array(an.frequencyBinCount); an.getFloatFrequencyData(d);
    const hz = i => i * A.ctx.sampleRate / an.fftSize; let hi = 0, lo = 0; for (let i = 0; i < d.length; i++) { const e = Math.pow(10, d[i] / 10); if (hz(i) > 3000) hi += e; else lo += e; }
    const g = n => n ? n.gain.value.toFixed(3) : '-';
    return `${lbl.padEnd(14)} MODO=${F.MODE} música=${F.MUS.key}(${g(F.MUS.g)}) chuva=${g(A.rainG)} ambiente=${g(A.ambG)} arrasto=${g(A.dragG)} rosnado=${g(A.growlG)} fita=${!!F.TP.hiss} | agudos ${(10 * Math.log10(hi + 1e-12)).toFixed(0)}dB graves ${(10 * Math.log10(lo + 1e-12)).toFixed(0)}dB`;
  }, label);
  console.log(await sample('menu'));
  await p.click('li[data-act="new"]');
  for (const t of [2, 6, 14, 25]) { await p.waitForTimeout(t === 2 ? 2000 : (t - [2, 6, 14, 25][[2, 6, 14, 25].indexOf(t) - 1]) * 1000); console.log(await sample('intro ' + t + 's')); }
  await p.keyboard.down('Space'); await p.waitForTimeout(1600); await p.keyboard.up('Space'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); });
  for (const t of [1, 5, 10]) { await p.waitForTimeout(t === 1 ? 1000 : 4500); console.log(await sample('jogo ' + t + 's')); }
  await b.close();
})();
