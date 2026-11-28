// mapa que cresce com os objetivos, objetivo atual (+ aviso de NOVO OBJETIVO) e criatura que só foge do foco
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.reload(); await p.waitForTimeout(1000); await p.click('#splash'); await p.waitForTimeout(500); await p.evaluate(() => window.__FORMOL.quickStart()); await p.waitForTimeout(2500);
  const ev = (f, a) => p.evaluate(f, a), log = (...a) => console.log(...a);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); const pz = document.getElementById('pause'); pz.style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); F.AI.grace = 1e9; });
  await p.waitForTimeout(1500);
  const open = () => ev(() => window.__FORMOL.DOORS_G().filter(d => d[1]).map(d => d[0]).join(',') || '(nenhuma)');
  const obj = async () => (await p.textContent('#obj')).replace(/\s+/g, ' ');
  log('início → portas abertas:', await open());
  log('objetivo:', await obj());
  await p.waitForTimeout(4500); log('aviso:', (await p.textContent('#objnew')), '| visível:', await ev(() => document.getElementById('objnew').style.opacity));
  await p.screenshot({ path: S + '/obj_inicio.png' });
  // tentar passar pela porta da Administração (fechada)
  const walk = (x, z, yaw, sec) => ev(([x, z, yaw, sec]) => { const F = window.__FORMOL; F.P.pos.set(x, 0, z); F.P.yaw = yaw; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); F.sim(sec); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); return F.regionAt(Math.floor(F.P.pos.x / 2), Math.floor(F.P.pos.z / 2)); }, [x, z, yaw, sec]);
  log('andar do corredor para a Administração (fechada) → termina em:', await walk(36 * 2, 13 * 2 + 1, 0, 3));
  await ev(() => window.__FORMOL.showMap(true)); await p.waitForTimeout(200); await p.screenshot({ path: S + '/mapa_inicio.png' }); await ev(() => window.__FORMOL.showMap(false));
  // instala 1 fusível → Administração abre
  await ev(() => { const F = window.__FORMOL, f = F.FUSES.find(x => x.n === 1); f.active = false; f.mesh.visible = false; F.P.carry.push(f); });
  log('com fusível na mão:', await obj());
  await ev(() => { window.__FORMOL.installOne(); window.__FORMOL.sim(1); }); await p.waitForTimeout(3200);
  log('1 fusível → portas abertas:', await open(), '| msg:', await p.textContent('#msg'));
  log('objetivo:', await obj());
  log('andar para a Administração (aberta) → termina em:', await walk(36 * 2, 13 * 2 + 1, 0, 3));
  for (let n = 2; n <= 4; n++) { await ev(n => { const F = window.__FORMOL, f = F.FUSES.find(x => x.n === n); f.active = false; f.mesh.visible = false; F.P.carry.push(f); F.installOne(); F.sim(1); }, n); await p.waitForTimeout(3200); log(n + ' fusíveis → objetivo:', await obj()); }
  log('portas abertas:', await open());
  await ev(() => window.__FORMOL.showMap(true)); await p.waitForTimeout(200); await p.screenshot({ path: S + '/mapa_4fus.png' }); await ev(() => window.__FORMOL.showMap(false));
  // criatura: vê → persegue; foco 2 s → foge para longe
  const st = await ev(() => { const F = window.__FORMOL; F.AI.grace = 0; F.P.pos.set(20 * 2 + 1, 0, 13 * 2 + 1); F.P.yaw = -Math.PI / 2; F.P.pitch = 0; F.AI.pos.set(27 * 2 + 1, 0, 13 * 2 + 1); F.AI.yaw = -Math.PI / 2; F.AI.state = 'patrol'; F.AI.path = []; F.fl.on = true; F.fl.battery = 100; F.sim(1.2); return [F.AI.state, F.AI.speed.toFixed(2), F.AI.pos.distanceTo(F.P.pos).toFixed(1)]; });
  log('criatura (vê o jogador):', st.join(' | '), '| msg:', await p.textContent('#msg'));
  await p.screenshot({ path: S + '/monstro_chase.png' });
  // mira e segura o foco
  const r = await ev(() => { const F = window.__FORMOL; const out = []; F.P.pos.set(20 * 2 + 1, 0, 13 * 2 + 1); F.AI.pos.set(27 * 2 + 1, 0, 13 * 2 + 1); F.AI.state = 'chase'; F.AI.path = []; F.AI.lightExp = 0;
    dispatchEvent(new MouseEvent('mousedown', { button: 2 }));
    for (let k = 0; k < 10; k++) { const hp = F.AI.headPos(new F.camera.position.constructor()); const dx = hp.x - F.P.pos.x, dz = hp.z - F.P.pos.z; F.P.yaw = Math.atan2(-dx, -dz); F.P.pitch = Math.atan2(hp.y - 1.65, Math.hypot(dx, dz)); F.sim(0.3); out.push(F.AI.state + ':' + F.AI.lightExp.toFixed(1) + ':' + F.AI.pos.distanceTo(F.P.pos).toFixed(1)); if (F.AI.state === 'recoil') break; }
    dispatchEvent(new MouseEvent('mouseup', { button: 2 })); return out; });
  log('foco:', r.join('  '));
  const after = await ev(() => { const F = window.__FORMOL; return [F.AI.state, F.AI.pos.distanceTo(F.P.pos).toFixed(1), F.P.dead]; });
  log('fuga:', (await ev(() => { const F = window.__FORMOL, o = []; o.push('ini:' + F.AI.state + ':' + F.AI.t.toFixed(2) + ':' + F.AI.recoilDur + ':' + F.AI.ignition + ':' + F.playing); for (let k = 0; k < 12; k++) { F.sim(0.5); o.push(F.AI.state + ':' + F.AI.t.toFixed(1) + ':' + F.AI.pos.distanceTo(F.P.pos).toFixed(0)); } return o; })).join(' '));
  log('depois: estado', after[0], '| distância', after[1], '| morto?', after[2]);
  // sem foco ele alcança (é mais rápido que correr)
  const race = await ev(() => { const F = window.__FORMOL; F.P.dead = false; F.AI.grace = 0; F.P.pos.set(30 * 2, 0, 13 * 2 + 1); F.AI.pos.set(39 * 2, 0, 13 * 2 + 1); F.AI.state = 'chase'; F.AI.recoilDur = 0; F.AI.path = []; F.P.yaw = Math.PI / 2 * -1 + Math.PI; F.fl.on = false; F.AI.lastSeenT = 0;
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' })); dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft' })); F.P.yaw = Math.PI / 2;
    let t = 0; for (; t < 12 && !F.P.dead; t += 0.2) F.sim(0.2);
    dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft' })); return [F.P.dead, t.toFixed(1)]; });
  log('correndo dele sem foco → pego?', race[0], 'em', race[1], 's');
  console.log(errs.slice(0, 8).join('\n') || 'sem erros'); await b.close();
})();
