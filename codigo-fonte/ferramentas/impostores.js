// Gera "impostores" das árvores do Poly Haven (CC0): cada árvore escaneada (milhões de triângulos) vira dois atlas
// 4x4 com 16 vistas em volta dela — cor (com oclusão: o miolo da copa mais escuro) e normais — que o jogo desenha
// em billboards iluminados de verdade (postes, farol, relâmpago).
// Uso: node codigo-fonte/ferramentas/impostores.js <pasta com os gltf do Poly Haven> [asset ...]
//   (cada asset numa subpasta <asset>/<asset>_1k.gltf; baixe com a API do Poly Haven: https://api.polyhaven.com/files/<asset>)
// Saída: imagens/arvores/<nó>_cor.webp, <nó>_nor.webp e imagens/arvores/arvores.json
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(path.join(__dirname, '..', 'testes', 'node_modules', 'playwright-core'));
const [, , PASTA, ...lista] = process.argv;
const ASSETS = lista.length ? lista : ['fir_tree_01', 'pine_tree_01', 'fir_sapling_medium'];
const SAIDA = path.join(__dirname, '..', '..', 'imagens', 'arvores'); fs.mkdirSync(SAIDA, { recursive: true });
const VENDOR = path.join(__dirname, '..', 'vendor');
const tipos = { '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.jpg': 'image/jpeg', '.png': 'image/png', '.js': 'text/javascript', '.html': 'text/html' };
const PAGINA = `<!doctype html><body style="margin:0;background:#000"><script src="/vendor/three.min.js"></script><script src="/vendor/GLTFLoader.js"></script></body>`;
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(PAGINA); }
  const f = u.startsWith('/vendor/') ? path.join(VENDOR, u.slice(8)) : path.join(PASTA, u.slice(1));
  if (!f.startsWith(VENDOR) && !f.startsWith(path.resolve(PASTA))) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
// roda dentro da página: carrega o gltf e captura cada árvore (nó *_LOD0)
async function capturar(url) {
  const NV = 16, COLS = 4, FH = 512, SS = 2;   // 16 vistas, 4 colunas, quadro com 512 px de altura, supersampling 2x
  const gltf = await new Promise((ok, err) => new THREE.GLTFLoader().load(url, ok, null, err));
  const R = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
  const out = [];
  const arvores = gltf.scene.children.filter(o => /LOD0/.test(o.name));
  for (const arv of arvores) {
    arv.position.set(0, 0, 0); arv.updateMatrixWorld(true);
    // medidas: altura e raio máximo em volta do tronco
    let H = 0, Rm = 0, y0 = 1e9; const v = new THREE.Vector3();
    arv.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); H = Math.max(H, v.y); y0 = Math.min(y0, v.y); Rm = Math.max(Rm, Math.hypot(v.x, v.z)); } });
    const W = Math.min(Rm * 2, H) * 1.02, FW = Math.ceil(FH * W / H / 16) * 16, Hc = H - Math.min(0, y0);
    // materiais de captura: cor (com oclusão pelo raio relativo ao cone da copa) e normal em espaço de visão
    const vs = `varying vec2 vUv; varying vec3 vW; varying vec3 vN; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
    const fsCor = `uniform sampler2D map; uniform vec3 cor; uniform float uR, uH, uTemMap; varying vec2 vUv; varying vec3 vW; varying vec3 vN;
      void main(){ vec4 t = uTemMap > 0.5 ? texture2D(map, vUv) : vec4(1.0); if (t.a < 0.5) discard;
        float r = length(vW.xz), rc = uR * (1.0 - vW.y / uH * 0.85) + 0.25, ao = mix(0.32, 1.0, smoothstep(0.0, 1.0, r / rc)) * mix(0.7, 1.0, smoothstep(0.0, uH * 0.4, vW.y));
        gl_FragColor = vec4(pow(t.rgb * cor * ao, vec3(1.0 / 2.2)), 1.0); }`;
    const fsNor = `uniform sampler2D map; uniform float uTemMap, uH; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){ vec4 t = uTemMap > 0.5 ? texture2D(map, vUv) : vec4(1.0); if (t.a < 0.5) discard; vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); if (n.z < 0.0) n = -n;
        vec3 vol = normalize(mat3(viewMatrix) * normalize(vec3(vW.x, (vW.y - uH * 0.45) * 0.35, vW.z) + vec3(0.0, 0.25, 0.0))); n = normalize(mix(n, vol, 0.7));
        gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); }`;
    const orig = new Map(); arv.traverse(o => { if (o.isMesh) orig.set(o, o.material); });
    const mk = (frag, m) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: frag, side: THREE.DoubleSide, uniforms: { map: { value: m.map }, uTemMap: { value: m.map ? 1 : 0 }, cor: { value: m.color ? m.color.clone() : new THREE.Color(1, 1, 1) }, uR: { value: Rm }, uH: { value: H } } });
    const cena = new THREE.Scene(); cena.add(arv);
    const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H * 1.0, Math.min(0, y0), 0.1, Rm * 4 + 10);
    const AW = FW * COLS, AH = FH * Math.ceil(NV / COLS);
    R.setPixelRatio(1); R.setSize(AW * SS, AH * SS, false); R.setClearColor(0x000000, 0);
    const passe = (frag, esc, q) => {
      arv.traverse(o => { if (o.isMesh) o.material = mk(frag, orig.get(o)); });
      R.setScissorTest(true); R.setScissor(0, 0, AW * SS, AH * SS); R.clear();
      for (let i = 0; i < NV; i++) {
        const a = i / NV * Math.PI * 2, col = i % COLS, row = Math.floor(i / COLS);
        cam.position.set(Math.sin(a) * (Rm * 2 + 5), 0, Math.cos(a) * (Rm * 2 + 5)); cam.lookAt(0, 0, 0); cam.position.y = 0; cam.updateMatrixWorld();
        // linha 0 no topo da imagem (o jogo usa flipY=false)
        const x = col * FW * SS, y = (AH - (row + 1) * FH) * SS;
        R.setViewport(x, y, FW * SS, FH * SS); R.setScissor(x, y, FW * SS, FH * SS); R.render(cena, cam);
      }
      const c2 = document.createElement('canvas'); c2.width = AW * esc; c2.height = AH * esc; const g = c2.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(R.domElement, 0, 0, c2.width, c2.height); return c2.toDataURL('image/webp', q);
    };
    const cor = passe(fsCor, 1, 0.82), nor = passe(fsNor, 0.5, 0.8);
    cena.remove(arv);
    out.push({ nome: arv.name.replace(/_LOD0$/, ''), H, W, base: Math.min(0, y0), FW, FH, NV, COLS, cor, nor });
  }
  R.dispose(); return out;
}
(async () => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const porta = srv.address().port;
  const b = await chromium.launch({ channel: 'chrome', args: ['--js-flags=--max-old-space-size=8192', '--enable-unsafe-swiftshader'] });
  const meta = fs.existsSync(path.join(SAIDA, 'arvores.json')) ? JSON.parse(fs.readFileSync(path.join(SAIDA, 'arvores.json'), 'utf8')) : {};
  for (const a of ASSETS) {
    const p = await b.newPage(); p.setDefaultTimeout(0); p.on('pageerror', e => console.error('ERRO', e.message));
    await p.goto(`http://127.0.0.1:${porta}/`); await p.waitForFunction(() => window.THREE && THREE.GLTFLoader);
    const t0 = Date.now(), res = await p.evaluate(capturar, `/${a}/${a}_1k.gltf`);
    for (const r of res) {
      for (const k of ['cor', 'nor']) fs.writeFileSync(path.join(SAIDA, `${r.nome}_${k}.webp`), Buffer.from(r[k].split(',')[1], 'base64'));
      meta[r.nome] = { H: +r.H.toFixed(3), W: +r.W.toFixed(3), base: +r.base.toFixed(3), FW: r.FW, FH: r.FH, NV: r.NV, COLS: r.COLS };
      console.log(r.nome, 'H', r.H.toFixed(1), 'W', r.W.toFixed(1), 'quadro', r.FW + 'x' + r.FH, 'cor', fs.statSync(path.join(SAIDA, r.nome + '_cor.webp')).size, 'nor', fs.statSync(path.join(SAIDA, r.nome + '_nor.webp')).size);
    }
    console.log(a, 'em', ((Date.now() - t0) / 1000).toFixed(0), 's'); await p.close();
  }
  fs.writeFileSync(path.join(SAIDA, 'arvores.json'), JSON.stringify(meta, null, 1));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
