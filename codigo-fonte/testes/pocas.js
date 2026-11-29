// prólogo: câmera fixa rente à pista perto de um poste, para avaliar poças e reflexos. uso: node pocas.js [u] [lado] [altura] [nome]
const { chromium } = require('playwright-core');
const path = require('path'), S = path.join(__dirname, 'capturas'); require('fs').mkdirSync(S, { recursive: true });
const [u = '0.3', lado = '1.5', alt = '1.5', nome = 'pocas'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1100, height: 620 } }); p.setDefaultTimeout(120000);
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  for (let t = 0; t < 600; t++) { await p.waitForTimeout(100); if (await p.evaluate(() => window.__FORMOL.ESTRADA.ativa)) break; }
  await p.evaluate(([u, lado, alt]) => { const E = window.__FORMOL.ESTRADA, T = THREE; const c = E.curva, pt = c.getPointAt(+u), tg = c.getTangentAt(+u), lat = new T.Vector3(-tg.z, 0, tg.x).normalize();
    const pos = pt.clone().addScaledVector(lat, +lado).add(new T.Vector3(0, +alt, 0)), alvo = c.getPointAt(Math.min(1, +u + 30 / E.comp)).add(new T.Vector3(0, 0.2, 0));
    E.camDebug = { pos: E.g.localToWorld(pos), alvo: E.g.localToWorld(alvo) }; }, [u, lado, alt]);
  await p.waitForTimeout(2500); await p.screenshot({ path: S + '/' + nome + '.png' });
  console.log(nome, errs.length ? errs.slice(0, 3) : 'sem erros'); await b.close();
})();
