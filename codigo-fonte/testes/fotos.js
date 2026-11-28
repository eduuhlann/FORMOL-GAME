// fotos reais: no chão, na tela de leitura, na galeria e a fotografia do quarto da Celeste
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1100, height: 680 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(1200);
  const ev = f => p.evaluate(f), log = (...a) => console.log(...a);
  log('fotos embutidas:', await ev(() => Object.keys(window.FORMOL_IMG || {}).join(',')));
  await ev(() => window.__FORMOL.quickStart()); await p.waitForTimeout(600);
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); F.setPaused(false); }); await p.waitForTimeout(1500);
  const pos = await ev(() => { const it = window.__FORMOL.interact.find(i => i.type === 'foto' && i.n === 2); return [it.pos.x, it.pos.z]; });
  await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${pos[0]},0,${pos[1] + 0.6}); F.P.yaw=0; F.P.pitch=-1.05; F.P.crouch=true; F.sim(0.8);})()`); await p.waitForTimeout(500);
  await p.screenshot({ path: S + '/foto_chao.png' });
  await ev(() => window.__FORMOL.pressInteract()); await p.waitForTimeout(500);
  log('tela de leitura com imagem:', await ev(() => document.getElementById('doc_img').style.display), await ev(() => document.getElementById('doc_t').textContent));
  await p.screenshot({ path: S + '/foto_leitura.png' });
  await ev(() => { const F = window.__FORMOL; F.UI.t0 = 0; F.closeModal(); });
  // fotografia do quarto da Celeste
  const n = await ev(() => { const F = window.__FORMOL, it = F.interact.find(i => i.type === 'note' && i.img === 'foto_g'); return it ? [it.pos.x, it.pos.z] : null; });
  await ev(`(()=>{const F=window.__FORMOL; F.P.pos.set(${n[0]},0,${n[1] + 0.6}); F.P.yaw=0; F.P.crouch=false; F.sim(0.3); F.pressInteract();})()`); await p.waitForTimeout(500);
  log('fotografia da Celeste:', await ev(() => document.getElementById('doc_img').style.display), await ev(() => document.getElementById('doc_t').textContent));
  await p.screenshot({ path: S + '/foto_celeste.png' });
  console.log(errs.join('\n') || 'sem erros'); await b.close();
})();
