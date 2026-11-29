// escadaria (com desnível de verdade) e o Asilo Antigo virado dormitório: capturas e altura da câmera
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  p.setDefaultTimeout(60000);
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  await p.evaluate(() => window.FORMOL_MATERIALS_READY && window.FORMOL_MATERIALS_READY());
  const ev = f => p.evaluate(f);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.startPlaying(); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); F.PROG.ch = 2; });
  await p.waitForTimeout(1500);
  const olhar = async (nome, x, z, yaw, pitch, luz = true) => {
    await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.P.crouch=false; F.fl.on=${luz}; F.fl.battery=100; F.sim(0.6);})()`);
    await p.waitForTimeout(900); await p.screenshot({ path: S + '/asilo_' + nome + '.png' });
    console.log(nome.padEnd(16), 'câmera y', await ev(() => window.__FORMOL.camera.position.y.toFixed(2)), '| região', await ev(() => document.querySelector('#region, .region') ? '' : ''));
  };
  await olhar('escada_topo', 6, 75, Math.PI, -0.42);
  await olhar('escada_meio', 6, 82, Math.PI, -0.3);
  await olhar('escada_baixo', 6, 95, 0, 0.32);
  await olhar('recepcao', 7, 101.5, -Math.PI / 2, -0.12);
  await olhar('recepcao2', 22, 106, Math.PI / 2 - 0.4, -0.12);
  await olhar('dormitorio_a', 39, 111, 0, -0.18);
  await olhar('banheiro', 61, 110, 0.2, -0.12);
  await olhar('dormitorio_c', 37, 121, Math.PI, -0.2);
  await olhar('refeitorio', 13, 121, Math.PI, -0.2);
  await olhar('dorm_dentro', 30.5, 129, Math.PI * 0.72, -0.22);
  await olhar('dorm_dentro2', 50.5, 103, -Math.PI * 0.25, -0.2);
  await olhar('corredor', 4, 115, -Math.PI / 2, -0.05);
  // anda de verdade descendo a escada (colisão e altura contínua)
  const passos = await ev(async () => { const F = window.__FORMOL; F.P.pos.set(6, 0, 72); F.P.yaw = Math.PI; F.P.pitch = 0; const r = []; for (let i = 0; i < 40; i++) { F.P.pos.z += 0.6; F.sim(0.05); r.push(F.camera.position.y.toFixed(2)); } return r.filter((_, i) => i % 4 === 0).join(' '); });
  console.log('descendo (y da câmera):', passos);
  console.log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
