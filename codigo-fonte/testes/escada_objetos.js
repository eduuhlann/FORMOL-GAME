// lista o que está sobre o lance da escada (x 4–8 m, z 79–85 m) e a que altura, comparado com o chão ali
const { chromium } = require('playwright-core'); const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage();
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(2500);
  console.log(await p.evaluate(() => {
    const F = window.__FORMOL, out = [], v = new THREE.Vector3();
    const LV = F.scene.children.find(c => c.isGroup && c.children.length > 500) || F.scene; for (const o of LV.children) {
      if (o.isInstancedMesh || o.userData.fixoY) continue;
      o.getWorldPosition(v); if (v.x < 3.5 || v.x > 8.5 || v.z < 78.5 || v.z > 85.5) continue;
      let tipo = o.type; o.traverse(c => { if (c.isMesh && c.geometry && c.geometry.parameters) tipo = o.type + ':' + JSON.stringify(c.geometry.parameters).slice(0, 50); });
      out.push(`${tipo} x=${v.x.toFixed(2)} y=${v.y.toFixed(2)} z=${v.z.toFixed(2)} chão=${(-2.4 * Math.min(1, Math.max(0, (v.z - 80) / 4))).toFixed(2)}`);
    }
    for (const d of F.DEBRIS || []) { const q = d.g.position; if (q.x > 3.5 && q.x < 8.5 && q.z > 78.5 && q.z < 85.5) out.push(`DEBRIS ${d.kind} y=${q.y.toFixed(2)} z=${q.z.toFixed(2)}`); }
    return out.join('\n') || 'nada';
  }));
  await b.close();
})();
