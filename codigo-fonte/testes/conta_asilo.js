// conta os beliches do asilo por dormitório (diagnóstico rápido da mobília)
const { chromium } = require('playwright-core'); const path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage();
  await p.goto(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href); await p.waitForTimeout(2500);
  console.log(await p.evaluate(() => {
    const F = window.__FORMOL, cont = {};
    F.scene.traverse(o => { if (o.name !== 'beliche') return; const x = Math.floor(o.position.x / 2), z = Math.floor(o.position.z / 2); const k = z < 56 ? (x < 26 ? 'dorm A' : 'dorm B') : 'dorm C'; cont[k] = (cont[k] || 0) + 1; });
    return JSON.stringify(cont);
  }));
  await b.close();
})();
