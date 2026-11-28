// criatura: geração da malha, materiais e capturas em várias distâncias/luzes
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=d3d11'] }); const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text().slice(0, 300)); });
  const t0 = Date.now();
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1500);
  console.log('carregou em', Date.now() - t0, 'ms');
  const ev = (f, a) => p.evaluate(f, a), log = (...a) => console.log(...a);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(400); await ev(() => window.__FORMOL.quickStart()); await p.waitForTimeout(2500);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); const pz = document.getElementById('pause'); pz.style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); F.AI.grace = 1e9; F.AI.update = () => {}; });
  log('criatura:', JSON.stringify(await ev(() => { const C = window.__FORMOL.C; return { ms: Math.round(C.msGeracao), regioes: C.regioes, tris: C.tris, ossos: C.esqueleto.bones.length, malhas: C.malhas.length }; })));
  const shot = async (nome, cx, cz, yaw, pitch, ax, az, ayaw, opts = {}) => {
    await ev(([cx, cz, yaw, pitch, ax, az, ayaw, o]) => { const F = window.__FORMOL; F.AI.pos.set(ax, 0, az); F.AI.yaw = ayaw; F.AI.state = 'patrol'; F.P.pos.set(cx, 0, cz); F.P.yaw = yaw; F.P.pitch = pitch; F.fl.on = o.fl !== false; F.fl.battery = 100; if (o.crouch) F.P.crouch = true; F.sim(0.4); }, [cx, cz, yaw, pitch, ax, az, ayaw, opts]);
    await p.waitForTimeout(400); await p.screenshot({ path: S + '/cr_' + nome + '.png' });
  };
  // recepção iluminada: criatura de frente a 3 m, 1.4 m, de perfil e de costas
  await shot('frente3m', 21 * 2, 22 * 2 + 1, 0, 0.12, 21 * 2, 20.5 * 2, 0);
  await shot('rosto', 21 * 2, 21 * 2 + 0.25, 0, 0.42, 21 * 2, 20.5 * 2, 0);
  await shot('perfil', 22.6 * 2, 20.5 * 2, Math.PI / 2, 0.1, 21 * 2, 20.5 * 2, Math.PI / 2 * -1 + Math.PI);
  await shot('costas', 21 * 2, 19 * 2, Math.PI, 0.1, 21 * 2, 20.5 * 2, Math.PI);
  await shot('mao', 21 * 2 + 0.9, 21.2 * 2, 0.5, -0.25, 21 * 2, 20.5 * 2, 0);
  // corredor escuro só com a lanterna
  await shot('corredor_escuro', 30 * 2, 13 * 2 + 1, Math.PI / 2, 0.05, 25 * 2, 13 * 2 + 1, -Math.PI / 2);
  const fps = await ev(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
  log('fps:', fps, '| chamadas:', await ev(() => window.__FORMOL.renderer.info.render.calls), '| tris:', await ev(() => window.__FORMOL.renderer.info.render.triangles));
  console.log(errs.slice(0, 10).join('\n') || 'sem erros'); await b.close();
})();
