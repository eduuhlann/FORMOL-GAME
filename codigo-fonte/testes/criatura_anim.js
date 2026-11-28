// animação: marchas (parado, andar, espreitar, galope), pés travados no chão (deslize), ações
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1000, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(400); await p.evaluate(() => window.__FORMOL.quickStart()); await p.waitForTimeout(2500);
  await p.evaluate(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); document.getElementById('pause').style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); F.AI.grace = 1e9; F.AI.update = () => {}; document.body.classList.add('cutscene'); F.P.pos.set(-50, 0, -50); F.sim(0.1); });
  // anda no corredor central (z 13-14), câmera de lado
  for (const [nome, st, vel, dur] of [['parado', 'patrol', 0, 2.5], ['andar', 'patrol', 1.9, 3], ['espreitar', 'stalk', 1.2, 3], ['galope', 'chase', 5.6, 1.6]]) {
    const r = await p.evaluate(([st, vel, dur]) => {
      const F = window.__FORMOL, A = F.ANIM, AI = F.AI; AI.state = st; AI.yaw = -Math.PI / 2; AI.speed = vel; AI.canSee = false; AI.acao = null;
      AI.pos.set(26.5 * 2, 0, 20.5 * 2); F.sim(0.05);
      let maxSlide = 0, n = 0; const hist = {};
      const step = 1 / 30; let t = 0;
      const cam = F.camera; F.P.pos.set(AI.pos.x, 0, AI.pos.z + 2.8); F.P.yaw = 0; F.P.pitch = 0.0;
      while (t < dur) {
        AI.pos.x -= vel * step; if (AI.pos.x < 17 * 2) AI.pos.x = 26.5 * 2; F.P.pos.x = AI.pos.x - 0.4; F.P.yaw = 0; F.sim(step); t += step;
        for (const m of A.membros) { if (m.tipo !== 'perna') continue; const w = F.C.ossos[m.o3].getWorldPosition(new cam.position.constructor()); const k = m.L;
          if (m.apoio) { if (hist[k]) maxSlide = Math.max(maxSlide, Math.hypot(w.x - hist[k].x, w.z - hist[k].z)); else hist[k] = w; } else hist[k] = null; }
      }
      return { marcha: A.S.marcha, slide: maxSlide.toFixed(3), quadril: F.C.ossos.quadril.getWorldPosition(new cam.position.constructor()).y.toFixed(2), cabeca: F.C.ossos.cabeca.getWorldPosition(new cam.position.constructor()).y.toFixed(2) };
    }, [st, vel, dur]);
    console.log(nome.padEnd(10), JSON.stringify(r));
    await p.waitForTimeout(300); await p.screenshot({ path: S + '/anim_' + nome + '.png' });
  }
  // ações
  for (const ac of ['escutar', 'recuo', 'gritar']) {
    await p.evaluate(ac => { const F = window.__FORMOL; F.AI.state = 'patrol'; F.AI.speed = 0; F.AI.acao = ac; F.sim(0.8); }, ac);
    await p.waitForTimeout(250); await p.screenshot({ path: S + '/anim_acao_' + ac + '.png' });
  }
  console.log(errs.slice(0, 6).join('\n') || 'sem erros'); await b.close();
})();
