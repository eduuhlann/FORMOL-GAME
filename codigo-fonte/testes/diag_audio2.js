// diagnóstico: quanto de "chiado" (agudos contínuos) cada fonte contribui dentro do jogo
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 900, height: 540 } });
  await p.goto(require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  await p.click('#splash'); await p.waitForTimeout(7000);
  await p.evaluate(() => { const F = window.__FORMOL; document.getElementById('menu').style.display = 'none'; F.quickStart(); });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const F = window.__FORMOL, A = F.A; F.UI.t0 = 0; F.closeModal(); F.AI.grace = 9999; const an = A.ctx.createAnalyser(); an.fftSize = 4096; A.master.connect(an); window.__an = an; A.nextClank = 999; });
  await p.waitForTimeout(3000);
  const meas = () => p.evaluate(async () => {
    const A = window.__FORMOL.A, an = window.__an, d = new Float32Array(an.frequencyBinCount); let hi = 0;
    for (let k = 0; k < 30; k++) { await new Promise(r => setTimeout(r, 100)); an.getFloatFrequencyData(d); for (let i = 0; i < d.length; i++) if (i * A.ctx.sampleRate / an.fftSize > 2000) hi += Math.pow(10, d[i] / 10); }
    return (10 * Math.log10(hi / 30 + 1e-15)).toFixed(1);
  });
  console.log('jogo, tudo ligado          agudos', await meas(), 'dB');
  for (const [nome, key] of [['música', 'MUSG'], ['zumbido das lâmpadas', 'hum'], ['tensão', 'tension'], ['respiração/rosnado da criatura', 'growlG']]) {
    await p.evaluate(k => { const F = window.__FORMOL, A = F.A; const node = k === 'MUSG' ? F.MUS.g : A[k]; if (node) node.disconnect(); }, key);
    await p.waitForTimeout(500); console.log(('sem ' + nome).padEnd(32), 'agudos', await meas(), 'dB');
  }
  await b.close();
})();
