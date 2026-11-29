// partida automática pelos 4 capítulos + capturas
const { chromium } = require('playwright-core');
const S = require('path').join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(require('path').join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1500);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  const close = () => ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); });
  const goTo = (x, z, yaw = 0) => ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.sim(0.2); const it=F.findInteract(); return it ? it.type + (it.n||'') + (it.door ? ':' + it.door.key : '') : null;})()`);
  const press = () => ev(() => window.__FORMOL.pressInteract());
  const take = async (list, n) => { const pos = await ev(`(()=>{const t=window.__FORMOL.${list}.find(t=>t.n===${n}); return [t.pos.x,t.pos.z,t.active];})()`); const f = await goTo(pos[0], pos[1] + 0.5); await press(); await p.waitForTimeout(150); return f + (pos[2] ? '' : ' (inativo!)'); };
  // menu: tela de capítulos
  await p.click('#splash'); await p.waitForTimeout(700);
  await p.click('li[data-act="chaps"]'); await p.waitForTimeout(400); await p.screenshot({ path: S + '/v_chapmenu.png' });
  log('capítulos liberados (novo jogador):', await ev(() => [...document.querySelectorAll('#chapItems li')].map(l => l.classList.contains('dis') ? 'x' : 'ok').join(' ')));
  await ev(() => { localStorage.clear(); document.getElementById('menu').style.display = 'none'; window.__FORMOL.quickStart(); }); await p.waitForTimeout(900); await close();
  await ev(() => { const pz = document.getElementById('pause'); if (pz) pz.style.display = 'none'; const F = window.__FORMOL; F.setPaused(false); F.startPlaying(); F.AI.grace = 9999; });
  log('itens bloqueados:', JSON.stringify(await ev(() => { const F = window.__FORMOL, out = []; for (const it of F.interact) { if (['door', 'console', 'exit', 'panel', 'street', 'hide'].includes(it.type)) continue; const cx = Math.floor(it.pos.x / 2), cz = Math.floor(it.pos.z / 2); if (F.blocked[cz * F.W + cx]) out.push(it.type + (it.n || '') + '@' + cx + ',' + cz); } return out; })));
  log('fitas decodificadas:', await ev(() => Object.keys(window.__FORMOL.A.tapes || {}).map(k => k + ':' + window.__FORMOL.A.tapes[k].filter(Boolean).length).join(' ')));
  // capítulo I: fita opcional do vigia + fusíveis
  log('fita 1:', await take('TAPES', 1)); await p.waitForTimeout(2500);
  log('walkman tocando:', await ev(() => window.__FORMOL.TP.n), '| legenda:', await ev(() => document.getElementById('tsub').textContent.slice(0, 60)));
  await p.screenshot({ path: S + '/v_tape.png' }); await ev(() => window.__FORMOL.stopTape(false));
  await ev(() => { const F = window.__FORMOL; for (const f of F.FUSES) { f.active = false; f.mesh.visible = false; F.P.carry.push(f); } for (let i = 0; i < 5; i++) F.installOne(); F.startIgnition(); F.AI.grace = 9999; F.AI.pos.set(5, 0, 5); F.AI.state = 'patrol'; F.AI.ignT = 24.6; F.sim(1); });
  log('cap', await ev(() => window.__FORMOL.PROG.ch)); await p.waitForTimeout(40000);
  log('modal cap II:', await ev(() => window.__FORMOL.UI.modal)); await close();
  // capítulo II
  for (const n of [3, 4, 5]) { log('fita', n, await take('TAPES', n)); await ev(() => window.__FORMOL.stopTape(true)); }
  log('capela trancada no cap II:', await goTo(48 * 2 + 1, 14 * 2 + 1.2, 0));
  log('teclado:', await goTo(56 * 2 + 1.2, 6 * 2 + 1, -Math.PI / 2)); await press(); await p.waitForTimeout(1200); for (const d of '1203') { await p.keyboard.press('Digit' + d); await p.waitForTimeout(150); } await p.waitForTimeout(2600); await ev(() => window.__FORMOL.sim(2.5));
  log('cartão:', await take('interact.filter(i=>i.type==="card")&&window.__FORMOL.interact', 1).catch(() => 'x'));
  const cpos = await ev(() => [window.__FORMOL.CARD.pos.x, window.__FORMOL.CARD.pos.z]);
  await goTo(cpos[0], cpos[1] + 0.5, 0); await press(); await p.waitForTimeout(300); await close(); await p.waitForTimeout(9000);
  log('cap', await ev(() => window.__FORMOL.PROG.ch), 'modal', await ev(() => window.__FORMOL.UI.modal)); await close();
  // capítulo III
  await ev(() => window.__FORMOL.sim(3)); log('capela aberta:', await ev(() => window.__FORMOL.DOORS.capela.opening));
  log('leitor:', await goTo(59 * 2 + 1, 14 * 2 + 1.2, 0)); await press(); await ev(() => window.__FORMOL.sim(3));
  log('fita 6:', await take('TAPES', 6)); await ev(() => window.__FORMOL.stopTape(false));
  for (const n of [1, 2, 3]) log('lâmpada', n, await take('LAMPS', n));
  await goTo(63 * 2 + 1.5, 20 * 2 + 1, -Math.PI / 2); await ev(() => { const F = window.__FORMOL; for (let i = 0; i < 3; i++) F.installLamp(); });
  await ev(() => { const F = window.__FORMOL; F.fl.on = false; F.AI.pos.set(59 * 2 + 1, 0, 19 * 2); F.AI.state = 'patrol'; F.AI.path = []; F.P.yaw = -Math.PI / 2; F.sim(0.05); }); await press();
  log('após descarga:', await ev(() => window.__FORMOL.AI.state), 'queimado', await ev(() => window.__FORMOL.PROG.burned));
  await p.waitForTimeout(38000);
  log('cap', await ev(() => window.__FORMOL.PROG.ch), 'modal', await ev(() => window.__FORMOL.UI.modal), 'alçapão', await ev(() => window.__FORMOL.DOORS.alcapao.opening)); await p.screenshot({ path: S + '/v_ch4card.png' }); await close();
  // capítulo IV
  await ev(() => { const F = window.__FORMOL; F.AI.grace = 9999; F.fl.on = true; });
  log('alcance galerias:', await ev(() => { const F = window.__FORMOL; F.AI.pos.copy(F.P.pos); const out = {}; for (const [k, x, z] of [['quarto', 59, 41], ['ossario', 22, 39], ['portao', 30, 43], ['subsolo', 5, 30]]) { F.AI.goTo(new F.camera.position.constructor(x * 2 + 1, 0, z * 2 + 1), false); out[k] = F.AI.path.length; } F.AI.pos.set(20 * 2, 0, 35 * 2); F.AI.path = []; return JSON.stringify(out); }));
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(53 * 2 + 1, 0, 35 * 2 + 1); F.P.yaw = Math.PI / 2; F.P.pitch = 0; F.sim(0.3); }); await p.waitForTimeout(700); await p.screenshot({ path: S + '/v_galerias.png' });
  log('visitou galerias:', await ev(() => window.__FORMOL.PROG.visitedGal));
  log('fita 7:', await take('TAPES', 7)); await ev(() => window.__FORMOL.stopTape(true));
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(58 * 2, 0, 40 * 2 + 1); F.P.yaw = -2.2; F.sim(0.2); }); await p.waitForTimeout(600); await p.screenshot({ path: S + '/v_quarto.png' });
  log('manivela:', await goTo(await ev(() => window.__FORMOL.CRANK.pos.x), await ev(() => window.__FORMOL.CRANK.pos.z + 0.5))); await press();
  log('portão:', await goTo(30 * 2 + 1, 43 * 2 + 1, Math.PI));
  await ev(() => { const F = window.__FORMOL; F.startDawnRun(); F.AI.grace = 9999; F.AI.pos.set(12 * 2 + 1, 0, 43 * 2 + 1); F.DAWN.t = 74; F.sim(1.2); });
  log('fase:', await ev(() => window.__FORMOL.DAWN.phase), 'IA', await ev(() => window.__FORMOL.AI.state));
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(30 * 2 + 1, 0, 45 * 2 + 1); F.P.yaw = Math.PI; F.P.pitch = 0.05; });
  for (let k = 0; k < 6; k++) await ev(() => window.__FORMOL.sim(4));
  log('após o sol:', await ev(() => window.__FORMOL.AI.state), '| fim:', await ev(() => window.__FORMOL.FIM.fase));
  await ev(() => { const F = window.__FORMOL; F.P.yaw = 0; F.P.pos.set(31 * 2, 0, 44.5 * 2 + 1); }); await p.waitForTimeout(900); await p.screenshot({ path: S + '/v_sunrise.png' });
  await ev(() => window.__FORMOL.showMap(true)); await p.waitForTimeout(200); await p.screenshot({ path: S + '/v_map.png' }); await ev(() => window.__FORMOL.showMap(false));
  // o fim novo: abrir o saco, carregar a Annah, sair pela porta de serviço do crematório
  await ev(() => { const F = window.__FORMOL, q = F.FIM.it.pos; F.P.pos.set(q.x, 0, q.z - 0.4); F.P.yaw = Math.PI; F.sim(0.2); }); await press();
  for (let i = 0; i < 90; i++) { await p.waitForTimeout(1000); if (await ev(() => window.__FORMOL.FIM.fase === 'pronto')) break; }
  await press(); log('fuga:', await ev(() => window.__FORMOL.FIM.fase), await ev(() => document.getElementById('cron').textContent));
  log('saída:', await goTo(61 * 2 + 1.3, 29 * 2 + 1, -Math.PI / 2)); await press();
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(1000); if (await ev(() => window.__FORMOL.P.won)) break; }
  log('venceu', await ev(() => window.__FORMOL.P.won), await ev(() => document.getElementById('win').style.display), 'liberados', await ev(() => localStorage.getItem('formol_unlocked')));
  await p.screenshot({ path: S + '/v_win.png' });
  console.log(errs.slice(0, 15).join('\n') || 'sem erros'); await b.close();
})();
