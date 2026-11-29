// sanatório: o corpo do esconderijo do vigia (modelo GLB) e as manchas de sangue em alguns lugares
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
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; F.setPaused(false); F.startPlaying(); F.AI.grace = 9999; F.AI.pos.set(125, 0, 5); });
  await p.waitForTimeout(2000);
  const olhar = async (nome, x, z, yaw, pitch) => {
    await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.P.crouch=false; F.fl.on=true; F.fl.battery=100; F.sim(0.6);})()`);
    await p.waitForTimeout(900); await p.screenshot({ path: S + '/sangue_' + nome + '.png' }); console.log('captura', nome);
  };
  // corpo: grupo em center(34,28) - (0.35, 0.3), pernas para (sin .75π, cos .75π); a câmera fica 2,4 m à frente olhando para ele
  const cx = 34 * 2 + 1 - 0.35, cz = 28 * 2 + 1 - 0.3, dx = Math.sin(Math.PI * 0.75), dz = Math.cos(Math.PI * 0.75);
  { const [bx, bz, ry] = await ev(() => { const g = window.__FORMOL.scene.getObjectByName('corpoVigia'), v = new THREE.Vector3(); g.getWorldPosition(v); return [v.x, v.z, g.rotation.y]; }); const px = bx + Math.sin(ry) * 2.2, pz = bz + Math.cos(ry) * 2.2; await olhar('corpo', px, pz, Math.atan2(-(bx - px), -(bz - pz)), -0.5); await olhar('corpo_cima', bx, bz, ry, -1.5); for (let k = 0; k < 4; k++) { const a = ry + Math.PI / 4 + k * Math.PI / 2, qx = bx + Math.sin(a) * 2, qz = bz + Math.cos(a) * 2; await olhar('corpo_' + k, qx, qz, Math.atan2(-(bx - qx), -(bz - qz)), -0.45); } }
  await olhar('necroterio', 10 * 2 + 1, 22 * 2 + 1, 0, -0.35);
  await olhar('corredor', 30 * 2 + 1, 10 * 2 + 1, Math.PI / 2, -0.3);
  await olhar('ossario', 19 * 2 + 1, 39 * 2 + 1.2, 0, -0.25);
  console.log('instâncias de mancha:', await ev(() => { const r = {}; window.__FORMOL.scene.traverse(o => { if (o.isInstancedMesh && o.material && o.material.map && o.renderOrder === 1) r[o.count] = (r[o.count] || 0) + 1; }); return JSON.stringify(r); }));
  console.log(errs.length ? errs.slice(0, 4) : 'sem erros'); await b.close();
})();
