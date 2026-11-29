// Verifica os materiais gerados em um Chrome offline, incluindo alpha e mapas derivados.
const assert = require('assert/strict');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1100, height: 620 }, offline: true });
    const page = await context.newPage(), errors = [], networkErrors = [];
    page.setDefaultTimeout(120000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() !== 'error') return;
      if (/ERR_INTERNET_DISCONNECTED|ERR_NETWORK_ACCESS_DENIED|ERR_NAME_NOT_RESOLVED/.test(message.text())) networkErrors.push(message.text());
      else errors.push(message.text());
    });
    await page.goto(pathToFileURL(path.join(__dirname, '..', '..', 'index.html')).href, { timeout: 120000 });
    await page.waitForFunction(() => window.__FORMOL && window.FORMOL_MATERIALS_READY);
    await page.evaluate(() => window.FORMOL_MATERIALS_READY());
    const report = await page.evaluate(() => {
      const F = window.__FORMOL, textures = new Map(), materials = new Map(), decals = [];
      F.scene.traverse(object => {
        if (!object.material) return;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          const map = material.map, key = map && map.userData.generated;
          if (!key) continue;
          textures.set(map.uuid, { key, width: map.image.width, height: map.image.height, canvas: !!map.image.getContext, colorSpace: map.colorSpace, version: map.version });
          materials.set(material.uuid, { key, normal: material.normalMap && { width: material.normalMap.image.width, height: material.normalMap.image.height, version: material.normalMap.version, colorSpace: material.normalMap.colorSpace, repeat: material.normalMap.repeat.toArray() }, roughness: material.roughnessMap && { width: material.roughnessMap.image.width, height: material.roughnessMap.image.height, version: material.roughnessMap.version, colorSpace: material.roughnessMap.colorSpace }, repeat: map.repeat.toArray() });
          if (object.isInstancedMesh && /-atlas$/.test(key)) {
            const w = map.image.width, h = map.image.height, pixels = map.image.getContext('2d').getImageData(0, 0, w, h).data;
            let perimeter = 0, transparent = 0, visible = 0;
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
              const alpha = pixels[(y * w + x) * 4 + 3];
              if (alpha > 16) visible++;
              if (x === 0 || y === 0 || x === w - 1 || y === h - 1) { perimeter++; if (alpha <= 2) transparent++; }
            }
            decals.push({ key, count: object.count, width: w, height: h, transparentPerimeter: transparent / perimeter, visibleRatio: visible / (w * h), wrapS: map.wrapS, wrapT: map.wrapT, depthWrite: material.depthWrite, transparent: material.transparent });
          }
        }
      });
      return { embedded: Object.entries(window.FORMOL_MATERIALS).map(([key, value]) => ({ key, embedded: /^data:image\/(?:webp|png|jpeg);base64,/.test(value) })), status: window.FORMOL_MATERIAL_STATUS, textures: [...textures.values()], materials: [...materials.values()], decals, memory: F.renderer.info.memory, programs: F.renderer.info.programs.length, three: THREE.REVISION };
    });
    const expected = ['aco-desgastado', 'asfalto-molhado', 'concreto-umido', 'ferro-enferrujado', 'infiltracao-atlas', 'madeira-antiga', 'parede-hospital', 'piso-hospital', 'sangue-atlas', 'tecido-envelhecido'];
    assert.deepEqual(report.embedded.map(value => value.key).sort(), expected);
    assert(report.embedded.every(value => value.embedded), 'Todos os materiais devem estar embutidos no HTML.');
    assert.deepEqual([...new Set(report.status.loaded)].sort(), expected, 'Os dez materiais devem carregar offline.');
    assert.deepEqual(report.status.failed, [], 'Nenhum material pode falhar.');
    assert(report.textures.length >= 15, 'As superfícies e os recortes devem usar os materiais gerados.');
    for (const texture of report.textures) {
      assert(texture.canvas, texture.key + ': deve preservar CanvasTexture.');
      assert(texture.width > 0 && texture.height > 0 && Math.max(texture.width, texture.height) <= 1024, texture.key + ': dimensões inválidas.');
      assert.equal(texture.colorSpace, 'srgb', texture.key + ': mapa de cor deve usar sRGB.');
    }
    const detailed = report.materials.filter(material => material.normal);
    assert(detailed.length >= 8, 'As superfícies devem manter seus mapas de relevo.');
    for (const material of detailed) {
      assert(Math.max(material.normal.width, material.normal.height, material.roughness.width, material.roughness.height) <= 512, material.key + ': mapas de detalhe devem ser limitados a 512 px.');
      assert(material.normal.version >= 2 && material.roughness.version >= 2, material.key + ': detalhes devem ser atualizados após a decodificação.');
      assert.equal(material.normal.colorSpace, '', material.key + ': normal deve usar espaço linear.');
      assert.equal(material.roughness.colorSpace, '', material.key + ': roughness deve usar espaço linear.');
      assert.deepEqual(material.normal.repeat, material.repeat, material.key + ': escala UV do normal deve acompanhar o albedo.');
    }
    assert.equal(report.decals.length, 10, 'As manchas devem continuar em dez lotes instanciados.');
    for (const decal of report.decals) {
      assert(decal.count > 0 && Math.max(decal.width, decal.height) <= 512);
      assert(decal.transparent && !decal.depthWrite, 'A transparência dos decals deve ser preservada.');
      assert.equal(decal.wrapS, 1001); assert.equal(decal.wrapT, 1001);
      assert(decal.transparentPerimeter > 0.9, decal.key + ': perímetro deve permanecer transparente, sem fundo opaco.');
      assert(decal.visibleRatio > 0.01, decal.key + ': recorte não pode estar vazio.');
    }
    assert.deepEqual(errors, [], 'Não deve haver erros JS/WebGL.');
    fs.mkdirSync(path.join(__dirname, 'capturas'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, 'capturas', 'texturas-relatorio.json'), JSON.stringify({ ...report, errors, networkErrors }, null, 2));
    console.log(JSON.stringify({ loaded: report.status.loaded.length, failed: report.status.failed.length, textures: report.textures.length, detailedMaterials: detailed.length, decalBatches: report.decals.length, decalInstances: report.decals.reduce((n, value) => n + value.count, 0), minTransparentPerimeter: Math.min(...report.decals.map(value => value.transparentPerimeter)), memory: report.memory, programs: report.programs, errors, expectedOfflineNetworkErrors: networkErrors.length }, null, 2));
    console.log('Texturas: todos os checks offline passaram.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
