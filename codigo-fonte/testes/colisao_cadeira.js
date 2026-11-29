// cadeiras de rodas têm colisão; chão molhado (passos com água) nas regiões certas
const { chromium } = require('playwright-core'); const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f);
  await p.click('#splash'); await p.waitForTimeout(1500);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); });
  await p.waitForTimeout(1000);
  // anda reto contra uma cadeira de rodas (de pé) e vê se para antes dela
  const r = await ev(() => {
    const F = window.__FORMOL, out = [], v = new THREE.Vector3(), cadeiras = [];
    F.scene.traverse(o => { if (o.isGroup && o.parent && o.parent.isGroup && o.children.length > 10 && o.children.some(c => c.geometry && c.geometry.type === 'TorusGeometry')) cadeiras.push(o.parent); });
    for (const g of cadeiras.slice(0, 4)) {
      g.getWorldPosition(v); const cx = v.x, cz = v.z;
      F.P.pos.set(cx, 0, cz + 2.2); F.P.yaw = 0; F.P.pitch = 0; F.sim(0.1);
      const z0 = F.P.pos.z; F.keys = F.keys || {};
      for (let i = 0; i < 60; i++) { F.P.pos.z -= 0.05; if (F.collide && F.collide(F.P.pos.x, F.P.pos.z)) { F.P.pos.z += 0.05; break; } }
      out.push(`cadeira em (${cx.toFixed(1)}, ${cz.toFixed(1)}): parou a ${(F.P.pos.z - cz).toFixed(2)} m do centro`);
    }
    return cadeiras.length + ' cadeiras · ' + out.join(' | ');
  });
  console.log(r);
  console.log('molhado:', await ev(() => { const F = window.__FORMOL; return ['subsolo (9,30)', 'galerias (30,35)', 'crematório (50,30)', 'escada (2,36)', 'corredor (10,13)', 'recepção (20,20)'].map(n => { const [x, z] = n.match(/\((\d+),(\d+)\)/).slice(1).map(Number); return n.split(' ')[0] + '=' + F.pisoMolhado(x * 2 + 1, z * 2 + 1); }).join(' '); }));
  console.log(errs.length ? errs.slice(0, 3) : 'sem erros'); await b.close();
})();
