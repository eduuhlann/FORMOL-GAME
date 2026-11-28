// corpos, garrafa, pilha, guardar lanterna (roda), armário (respiração), corrida estável
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  await p.click('#splash'); await p.waitForTimeout(6000);
  await ev(() => { document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(800);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); const pz = document.getElementById('pause'); pz.style.display = 'none'; F.setPaused(false); });
  const shot = async (name, x, z, yaw, pitch, crouch) => { await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.P.crouch=${!!crouch}; F.sim(0.7);})()`); await p.waitForTimeout(600); await p.screenshot({ path: S + '/v13_' + name + '.png' }); };
  await shot('corpos', 9 * 2 + 1, 20 * 2 + 1, 0, -0.35);
  await shot('corpo_perto', 4 * 2 + 1, 19 * 2 + 1.6, 0, -0.75);
  const bt = await ev(() => { const it = window.__FORMOL.interact.find(i => i.type === 'battery' && i.active); return [it.pos.x, it.pos.z]; });
  await shot('pilha', bt[0], bt[1] + 0.7, 0, -1.0, true);
  const bo = await ev(() => { const it = window.__FORMOL.interact.find(i => i.type === 'bottle' && i.active); return [it.pos.x, it.pos.z]; });
  await shot('garrafa', bo[0], bo[1] + 0.7, 0, -1.0, true);
  log('sinalizadores no mapa:', await ev(() => window.__FORMOL.interact.filter(i => i.type === 'flare').length));
  // corrida: a lanterna não pode tremer/subir
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(3 * 2 + 1, 0, 13 * 2 + 1); F.P.yaw = -Math.PI / 2; F.P.pitch = 0; F.P.crouch = false; F.P.stamina = 1; });
  await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft');
  const run = await ev(() => { const F = window.__FORMOL, rx = []; for (let i = 0; i < 60; i++) { F.sim(1 / 30); rx.push(F.hand.rotation.x); } const d = rx.slice(1).map((v, i) => Math.abs(v - rx[i])); return { min: Math.min(...rx).toFixed(3), max: Math.max(...rx).toFixed(3), maiorSalto: Math.max(...d).toFixed(4) }; });
  await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
  log('correndo — inclinação da lanterna (rad):', JSON.stringify(run));
  // guardar a lanterna com a roda
  await p.mouse.move(500, 300); await p.mouse.wheel(0, 200); await ev(() => window.__FORMOL.sim(0.25)); await p.waitForTimeout(100); await p.screenshot({ path: S + '/v13_guardando.png' });
  await ev(() => window.__FORMOL.sim(1)); log('guardada → stowK', await ev(() => window.__FORMOL.TORCH.stowK.toFixed(2)), '| luz', await ev(() => window.__FORMOL.scene.children.find(c => c.isSpotLight && c.angle < 1 && c.parent) ? 'ok' : '?'));
  await p.waitForTimeout(400); await p.mouse.wheel(0, -200); await ev(() => window.__FORMOL.sim(1.2)); log('sacada → stowK', await ev(() => window.__FORMOL.TORCH.stowK.toFixed(2)), '| lanterna ligada', await ev(() => window.__FORMOL.fl.on));
  // armário
  const lk = await ev(() => { const F = window.__FORMOL, it = F.interact.find(i => i.type === 'hide' && i.spot.type === 'locker'); F.P.pos.copy(it.pos); F.P.stamina = 0.3; F.sim(0.1); F.pressInteract(); F.sim(1); return !!F.P.hidden; });
  log('escondido:', lk, '| respiração ofegante (ganho):', await ev(() => { const A = window.__FORMOL.A; return A.ctx ? 'ok' : '-'; }));
  await p.keyboard.down('ShiftLeft'); await ev(() => window.__FORMOL.sim(3)); log('prendendo: fôlego', await ev(() => window.__FORMOL.P.stamina.toFixed(2)), '| prendendo?', await ev(() => window.__FORMOL.P.holdBreath));
  await p.screenshot({ path: S + '/v13_armario.png' });
  await ev(() => window.__FORMOL.sim(5)); log('sem ar: fôlego', await ev(() => window.__FORMOL.P.stamina.toFixed(2)), '| prendendo?', await ev(() => window.__FORMOL.P.holdBreath), '| msg', await p.textContent('#msg'));
  await p.keyboard.up('ShiftLeft');
  console.log(errs.slice(0, 10).join('\n') || 'sem erros'); await b.close();
})();
