// prólogo: congela a câmera num plano pesado e mede o custo de cada parte da cena (desligando uma por vez)
// uso: node perfil_custo.js [plano]   (plano: perfil, poste, frente...)
const { chromium } = require('playwright-core');
const path = require('path');
const PLANO = process.argv[2] || 'perfil';
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(180000);
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => localStorage.removeItem('formol_save'));
  await p.click('#splash'); await p.waitForTimeout(500); await p.click('#mainItems li[data-act="new"]');
  for (let t = 0; t < 900; t++) { await p.waitForTimeout(100); if (await p.evaluate(n => window.__FORMOL.ESTRADA.nomePlano === n, PLANO)) break; }
  await p.waitForTimeout(800);
  await p.evaluate(() => { const E = window.__FORMOL.ESTRADA, cam = window.__FORMOL.camera; E.camDebug = { pos: cam.position.clone(), alvo: cam.position.clone().add(cam.getWorldDirection(new THREE.Vector3())) }; });
  const medir = () => p.evaluate(() => new Promise(ok => { const ts = []; let u = performance.now(); const f = () => { const t = performance.now(); ts.push(t - u); u = t; if (ts.length < 14) requestAnimationFrame(f); else { ts.sort((a, b) => a - b); ok(ts[7]); } }; requestAnimationFrame(f); }));
  const casos = {
    'tudo': () => {}, 'sem carro': E => { E.carro.visible = false; }, 'tudo 2': () => {}, 'sem reflexo': E => { E.asfaltoRefl = E.reflRT; E.reflRT = null; }, 'tudo 3': () => {}, 'sem sombras': () => { window.__FORMOL.renderer.shadowMap.enabled = false; }, 'tudo 4': () => {},
    'sem árvores': E => E.arvoresIM.forEach(a => { a.im.visible = false; }),
    'sem samambaias': E => E.semReflexo.forEach(m => { m.visible = false; }),
    'sem reflexo': E => { E.asfaltoRefl = E.reflRT; E.reflRT = null; },
    'sem chuva': E => { E.chuva.visible = false; E.anelM.visible = false; },
    'sem carro': E => { E.carro.visible = false; },
    'sem sombras': () => { window.__FORMOL.renderer.shadowMap.enabled = false; },
    'sem estrada (grupo)': E => { E.g.visible = false; },
  };
  for (const [nome, f] of Object.entries(casos)) {
    await p.evaluate(src => { const E = window.__FORMOL.ESTRADA; window.__des = eval(src); window.__des(E); }, '(' + f.toString() + ')');
    await p.waitForTimeout(60); const ms = await medir();
    console.log(nome.padEnd(22), ms.toFixed(1), 'ms');
    // desfaz
    await p.evaluate(() => { const E = window.__FORMOL.ESTRADA; E.arvoresIM.forEach(a => { a.im.visible = true; }); E.semReflexo.forEach(m => { m.visible = true; }); if (E.asfaltoRefl) { E.reflRT = E.asfaltoRefl; E.asfaltoRefl = null; } E.chuva.visible = true; E.anelM.visible = true; E.carro.visible = true; E.g.visible = true; const R = window.__FORMOL.renderer; if (!R.shadowMap.enabled) { R.shadowMap.enabled = true; } });
  }
  const R = await p.evaluate(() => { const r = window.__FORMOL.renderer; return { calls: r.info.render.calls, tris: r.info.render.triangles, pr: r.getPixelRatio(), luzes: (() => { let n = 0, s = 0; window.__FORMOL.scene.traverse(o => { if (o.isLight && o.visible) { n++; if (o.castShadow) s++; } }); return n + ' luzes, ' + s + ' com sombra'; })() }; });
  console.log(JSON.stringify(R));
  await b.close();
})();
