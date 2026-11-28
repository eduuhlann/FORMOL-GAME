// diagnóstico: em quais lugares do mapa o jogador fica preso (não consegue andar)
const { chromium } = require('playwright-core');
const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 800, height: 500 } });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1200);
  // capítulo IV liberado = todas as portas abertas
  await p.evaluate(() => localStorage.setItem('formol_save', JSON.stringify({ v: 2, ch: 4, ids: [1, 2, 3, 4, 5], tapes: [3, 4, 5], office: true, card: true, fotoOpen: true, lamps: [1, 2, 3], burned: true, gateOpen: true, crank: true, met: true })));
  await p.reload(); await p.waitForTimeout(1200); await p.click('#splash'); await p.waitForTimeout(500); await p.click('#contItem'); await p.waitForTimeout(2500);
  await p.evaluate(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); F.setPaused(false); F.AI.grace = 1e9; F.AI.pos.set(-500, 0, -500); F.AI.state = 'dead'; });
  const r = await p.evaluate(() => {
    const F = window.__FORMOL, W = F.W, H = F.H, stuck = [], partial = [];
    const keysDown = k => { const e = new KeyboardEvent('keydown', { code: k }); dispatchEvent(e); }, keysUp = k => dispatchEvent(new KeyboardEvent('keyup', { code: k }));
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      if (F.blocked[z * W + x]) continue;
      let moved = 0;
      for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        F.P.pos.set(x * 2 + 1, 0, z * 2 + 1); F.P.yaw = yaw; F.P.hidden = null; F.P.vel && F.P.vel.set(0, 0, 0);
        keysDown('KeyW'); F.sim(0.4); keysUp('KeyW');
        if (Math.hypot(F.P.pos.x - (x * 2 + 1), F.P.pos.z - (z * 2 + 1)) > 0.25) moved++;
      }
      const rg = F.regionAt(x, z);
      if (moved === 0) stuck.push(`${x},${z} (${rg})`);
    }
    return { stuck };
  });
  console.log('células onde o jogador não sai do lugar:', r.stuck.length); console.log(r.stuck.join('\n'));
  await b.close();
})();
