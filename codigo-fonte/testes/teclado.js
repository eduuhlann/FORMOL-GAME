// teclado numérico (câmera + digitação manual), estante, mesa/monitor e mira
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1000);
  await p.evaluate(() => localStorage.setItem('formol_save', JSON.stringify({ v: 2, ch: 2, ids: [1, 2, 3, 4, 5], tapes: [3, 4, 5], met: true })));
  await p.reload(); await p.waitForTimeout(1000); await p.click('#splash'); await p.waitForTimeout(500); await p.click('#contItem'); await p.waitForTimeout(2500);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); const pz = document.getElementById('pause'); pz.style.display = 'none'; document.body.classList.remove('paused'); F.setPaused(false); });
  await p.waitForTimeout(1500);
  await ev(() => { const F = window.__FORMOL; F.P.pos.set(56 * 2 + 1.2, 0, 6 * 2 + 1.4); F.P.yaw = -Math.PI / 2; F.P.pitch = 0; F.sim(0.3); });
  log('prompt:', await p.textContent('#prompt'), '| mira visível:', await ev(() => getComputedStyle(document.getElementById('cross')).display));
  await p.screenshot({ path: S + '/kp_antes.png' });
  await p.keyboard.press('KeyE'); await p.waitForTimeout(1300);
  log('modo teclado:', await ev(() => document.body.classList.contains('keypad')));
  await p.screenshot({ path: S + '/kp_painel.png' });
  for (const d of '9999') { await p.keyboard.press('Digit' + d); await p.waitForTimeout(120); }
  await p.waitForTimeout(500); await p.screenshot({ path: S + '/kp_invalido.png' }); await p.waitForTimeout(1300);
  // clique nas teclas do painel com o mouse: 1, 2
  const clickKey = async lb => { const pt = await ev(l => { const F = window.__FORMOL; return null; }, lb); };
  for (const d of '1203') { await p.keyboard.press('Numpad' + d); await p.waitForTimeout(150); }
  await p.waitForTimeout(400); await p.screenshot({ path: S + '/kp_liberado.png' });
  await p.waitForTimeout(2600);
  log('escritório aberto:', await ev(() => window.__FORMOL.PROG.office), '| saiu do teclado:', await ev(() => !document.body.classList.contains('keypad')));
  // estante e mesa
  const look = async (name, x, z, yaw, pitch) => { await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${x},0,${z}); F.P.yaw=${yaw}; F.P.pitch=${pitch}; F.sim(0.6);})()`); await p.waitForTimeout(500); await p.screenshot({ path: S + '/' + name + '.png' }); };
  await look('estante', 37 * 2 + 1, 2 * 2 + 1.6, 0, 0.0);
  await look('mesa', 31 * 2 + 1, 8 * 2 + 1 + 1.7, 0, -0.45);
  console.log(errs.slice(0, 8).join('\n') || 'sem erros'); await b.close();
})();
