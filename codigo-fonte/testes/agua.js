// água do subsolo e do reservatório: capturas
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); F.PROG.ch = 2; });
  await p.waitForTimeout(1500);
  const olhar = async (nome, x, z, yaw, pitch, luz = true) => {
    await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.P.crouch=false; F.fl.on=${luz}; F.fl.battery=100; F.sim(0.6);})()`);
    await p.waitForTimeout(900); await p.screenshot({ path: S + '/agua_' + nome + '.png' });
    console.log(nome.padEnd(16), 'câmera y', await ev(() => window.__FORMOL.camera.position.y.toFixed(2)), '| região', await ev(() => document.querySelector('#region, .region') ? '' : ''));
  };
  await olhar('subsolo', 5, 56, -Math.PI / 2 - 0.3, -0.55);
  await olhar('subsolo2', 34, 61, Math.PI / 2 + 0.2, -0.55);
  await olhar('reservatorio', 65, 80, -Math.PI / 2, -0.45);
  await olhar('reservatorio2', 85, 79, Math.PI / 2 - 0.3, -0.5);
  const passos = await ev(async () => { const F = window.__FORMOL; F.P.pos.set(6, 0, 72); F.P.yaw = Math.PI; F.P.pitch = 0; const r = []; for (let i = 0; i < 40; i++) { F.P.pos.z += 0.6; F.sim(0.05); r.push(F.camera.position.y.toFixed(2)); } return r.filter((_, i) => i % 4 === 0).join(' '); });
  console.log('descendo (y da câmera):', passos);
  console.log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
