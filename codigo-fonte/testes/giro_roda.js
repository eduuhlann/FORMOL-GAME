const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } }); p.setDefaultTimeout(120000);
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  for (let t = 0; t < 400; t++) { await p.waitForTimeout(100); const n = await p.evaluate(() => window.__FORMOL.ESTRADA.nomePlano); if (n === 'roda') break; }
  await p.waitForTimeout(1000);
  // passos conhecidos de 0,35 rad: o vel fica 0 para só o passo manual valer
  for (let i = 0; i < 3; i++) {
    const info = await p.evaluate(i => { const E = window.__FORMOL.ESTRADA; E._v = E._v ?? E.vel; E.vel = 0; E.rodas.forEach(q => { q.rotation.x = i * 0.35;  }); const r = E.rodas[0]; let mesh; r.traverse(o => { if (o.isMesh && !mesh) mesh = o; }); r.updateMatrixWorld(true); const q = new THREE.Quaternion(); mesh.getWorldQuaternion(q); return 'malha ' + mesh.name + ' q ' + q.toArray().map(v => v.toFixed(2)).join(','); }, i);
    await p.waitForTimeout(150); await p.screenshot({ path: S + '/giro_fixo_' + i + '.png', clip: { x: 450, y: 150, width: 500, height: 380 } }); console.log(i, info);
  }
  await b.close();
})();
