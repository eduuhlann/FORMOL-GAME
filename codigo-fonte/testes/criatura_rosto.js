// close do rosto da criatura (o corpo é rebaixado só para a câmera ficar na altura da cabeça)
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1000, height: 640 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(400); await p.evaluate(() => window.__FORMOL.quickStart()); await p.waitForTimeout(2500);
  await p.evaluate(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); F.AI.grace = 1e9; F.AI.update = () => {}; document.body.classList.add('cutscene'); });
  const args = process.argv.slice(2), sufixo = args[0] || '';
  for (const [nome, ang, dist, dy] of [['frente', 0, 0.42, 0], ['tres_quartos', 0.6, 0.45, 0.02], ['perfil', 1.45, 0.5, 0], ['baixo', 0.15, 0.5, -0.16]]) {
    await p.evaluate(([ang, dist, dy]) => {
      const F = window.__FORMOL, ax = 21 * 2, az = 20.5 * 2; F.C.ajusteY = -0.47; F.AI.pos.set(ax, 0, az); F.AI.yaw = 0; F.AI.state = 'patrol'; F.fl.on = true; F.fl.battery = 100;
      const headY = 2.12 - 0.47, cx = ax + Math.sin(ang) * dist, cz = az + 0.09 + Math.cos(ang) * dist;
      F.P.pos.set(cx, 0, cz); F.P.yaw = Math.atan2(cx - ax, cz - az); F.P.pitch = dy ? 0.25 : 0; F.P.crouch = false; F.sim(0.3);
      
    }, [ang, dist, dy]);
    await p.waitForTimeout(350); await p.screenshot({ path: S + '/rosto_' + nome + sufixo + '.png' });
  }
  console.log(errs.join('\n') || 'sem erros'); await b.close();
})();
