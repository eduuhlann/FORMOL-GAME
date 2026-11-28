// minigame do fusível (errar → trinca; acertar 3 etapas → instala) e mapa 3x (alcance de todas as salas novas)
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  await p.evaluate(() => localStorage.setItem('formol_save', JSON.stringify({ v: 2, ch: 1, ids: [1, 2], met: true })));
  await p.reload(); await p.waitForTimeout(1000); await p.click('#splash'); await p.waitForTimeout(500); await p.click('#contItem'); await p.waitForTimeout(2500);
  const ev = (f, a) => p.evaluate(f, a), log = (...a) => console.log(...a);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); const pz = document.getElementById('pause'); pz.style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); });
  await p.waitForTimeout(1200);
  log('mapa', await ev(() => window.__FORMOL.W + 'x' + window.__FORMOL.H), '| salas novas:', await ev(() => window.__FORMOL.GEN_ROOMS.length), '| fusíveis no total:', await ev(() => window.__FORMOL.FUSES.length));
  // alcance: BFS a partir da recepção (portas 'X' contam como passáveis)
  log('salas inalcançáveis:', await ev(() => {
    const F = window.__FORMOL, W = F.W, H = F.H, seen = new Uint8Array(W * H), q = [21 * 1 + 21 * W]; seen[q[0]] = 1;
    const open = i => { const x = i % W, z = (i / W) | 0; const c = F.regionAt(x, z); return !(F.blocked[i]) || true; };
    // usa a grade de paredes reconstruída pelas portas: célula livre = não bloqueada, ou porta
    const grid = []; for (let i = 0; i < W * H; i++) grid.push(F.blocked[i]);
    while (q.length) { const i = q.pop(), x = i % W, z = (i / W) | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const j = nz * W + nx; if (seen[j]) continue; if (F.grid[j] === '#') continue; seen[j] = 1; q.push(j); } }
    return F.GEN_ROOMS.filter(r => !seen[(r.z0 + 1) * W + r.x0 + 1]).length;
  }).catch(e => 'erro ' + e.message));
  // minigame: errar de propósito
  await ev(() => { const F = window.__FORMOL; const f = F.FUSES.find(x => x.n === 3), g = F.FUSES.find(x => x.n === 4); for (const x of [f, g]) { x.active = false; x.mesh.visible = false; F.P.carry.push(x); } F.P.pos.set(18 * 2 + 1, 0, 16 * 2 + 1.6); F.P.yaw = 0; F.P.pitch = -0.1; F.sim(0.3); });
  log('prompt:', await p.textContent('#prompt'));
  await p.keyboard.press('KeyE'); await p.waitForTimeout(1100);
  log('modo fusível:', await ev(() => document.body.classList.contains('fusegame')), '| barra visível:', await ev(() => getComputedStyle(document.getElementById('fz')).display));
  await p.screenshot({ path: S + '/fz_etapa1.png' });
  await ev(() => { const F = window.__FORMOL; F.FZ.pos = F.FZ.zc > 0.5 ? 0.02 : 0.98; });
  await p.keyboard.press('Space'); await p.waitForTimeout(350); await p.screenshot({ path: S + '/fz_trincou.png' });
  await p.waitForTimeout(2300);
  log('depois do erro → na mão:', await ev(() => window.__FORMOL.P.carry.length), '| no painel:', await ev(() => window.__FORMOL.P.installed), '| quebrados:', await ev(() => window.__FORMOL.FZ.broken), '| msg:', await p.textContent('#msg'));
  // agora acertando as 3 etapas
  await p.keyboard.press('KeyE'); await p.waitForTimeout(1100);
  for (let k = 0; k < 3; k++) { await ev(() => { const F = window.__FORMOL; F.FZ.pos = F.FZ.zc; F.FZ.speed = 0; }); if (k === 2) await p.screenshot({ path: S + '/fz_etapa3.png' }); await p.keyboard.press('Space'); await p.waitForTimeout(300); }
  await p.waitForTimeout(500); await p.screenshot({ path: S + '/fz_travado.png' }); await p.waitForTimeout(1800);
  log('depois do acerto → na mão:', await ev(() => window.__FORMOL.P.carry.length), '| no painel:', await ev(() => window.__FORMOL.P.installed), '| saiu:', await ev(() => !window.__FORMOL.FZ.active));
  await ev(() => document.getElementById('obj') && 0); log('objetivo:', (await p.textContent('#obj')).replace(/\s+/g, ' ').slice(0, 140));
  // alas novas
  const look = async (name, x, z, yaw, pitch = 0) => { await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.sim(0.6);})()`); await p.waitForTimeout(500); log(name, '→ região:', await p.textContent('#zone')); await p.screenshot({ path: S + '/' + name + '.png' }); };
  await look('escadaria', 2 * 2 + 2, 40 * 2, Math.PI);
  await look('asilo_corredor', 30 * 2, 57 * 2 + 2, -Math.PI / 2);
  const r = await ev(() => { const F = window.__FORMOL; const r = F.GEN_ROOMS.filter(r => r.region === 'asilo')[5]; return [(r.x0 + 0.5) * 2, (r.z0 + 0.5) * 2]; });
  await look('asilo_sala', r[0], r[1], -Math.PI * 0.75);
  await ev(() => { window.__FORMOL.PROG.ch = 2; window.__FORMOL.applyLights(); });
  await look('pavnovo', 90 * 2, 13 * 2 + 2, -Math.PI / 2);
  await ev(() => window.__FORMOL.showMap(true)); await p.waitForTimeout(300); await p.screenshot({ path: S + '/mapa3x.png' }); await ev(() => window.__FORMOL.showMap(false));
  const fps = await ev(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
  log('fps (headless, pavilhão novo):', fps);
  console.log(errs.slice(0, 8).join('\n') || 'sem erros'); await b.close();
})();
