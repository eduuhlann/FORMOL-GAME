// Gera o index.html (o jogo inteiro num arquivo só). Equivalente em Node ao build.py.
// Uso:  node codigo-fonte/ferramentas/build.js [arquivo de saída]
const fs = require('fs'), path = require('path');
const src = path.dirname(__dirname), root = path.dirname(src);
const out = process.argv[2] || path.join(root, 'index.html');
const PASTAS_AUDIO = ['narracao', 'passos', 'altofalante', 'fitas', 'terror', 'musica'];
const shell = fs.readFileSync(path.join(src, 'shell.html'), 'utf8');
const three = fs.readFileSync(path.join(src, 'vendor', 'three.min.js'), 'utf8') + '\n' + fs.readFileSync(path.join(src, 'vendor', 'GLTFLoader.js'), 'utf8');
const game = fs.readFileSync(path.join(src, 'game.js'), 'utf8');
const ent = [];
for (const sub of PASTAS_AUDIO) {
  const d = path.join(root, 'audio', 'jogo', sub);
  for (const f of fs.readdirSync(d).sort()) if (f.endsWith('.mp3')) ent.push([f.slice(0, -4), fs.readFileSync(path.join(d, f)).toString('base64')]);
}
// fotos (imagens/fotos/*.jpg) viram data URIs
const imgs = [], dirImg = path.join(root, 'imagens', 'fotos');
if (fs.existsSync(dirImg)) for (const f of fs.readdirSync(dirImg).sort()) if (f.endsWith('.jpg')) imgs.push([f.slice(0, -4), 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dirImg, f)).toString('base64')]);
// modelos 3D (modelos/*.glb) também viram base64
const glbs = [], dirMod = path.join(root, 'modelos');
if (fs.existsSync(dirMod)) for (const f of fs.readdirSync(dirMod).sort()) if (f.endsWith('.glb')) glbs.push([f.slice(0, -4).toLowerCase(), fs.readFileSync(path.join(dirMod, f)).toString('base64')]);
// impostores das árvores (imagens/arvores/*.webp + arvores.json)
const texs = [], dirArv = path.join(root, 'imagens', 'arvores');
if (fs.existsSync(dirArv)) for (const f of fs.readdirSync(dirArv).sort()) if (f.endsWith('.webp')) texs.push([f.slice(0, -5), 'data:image/webp;base64,' + fs.readFileSync(path.join(dirArv, f)).toString('base64')]);
const arv = fs.existsSync(path.join(dirArv, 'arvores.json')) ? fs.readFileSync(path.join(dirArv, 'arvores.json'), 'utf8').trim() : '{}';
// materiais do cenário (imagens/texturas/*) ficam independentes dos atlas das árvores
const mats = [], dirMat = path.join(root, 'imagens', 'texturas');
const mimeMat = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
if (fs.existsSync(dirMat)) for (const f of fs.readdirSync(dirMat).sort()) {
  const ext = path.extname(f).toLowerCase(), mime = mimeMat[ext];
  if (mime && fs.statSync(path.join(dirMat, f)).isFile()) mats.push([f.slice(0, -ext.length), 'data:' + mime + ';base64,' + fs.readFileSync(path.join(dirMat, f)).toString('base64')]);
}
const mat = '{' + mats.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
const tex = '{' + texs.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
const glb = '{' + glbs.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
const img = '{' + imgs.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
// mesmo formato do json.dumps do Python, para os dois builds gerarem o mesmo arquivo
const aud = '{' + ent.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
const res = shell.split('<script>/*THREE*/</script>').join('<script>' + three + '</script>')
  .split('<script>/*AUDIO*/</script>').join('<script>window.FORMOL_AUDIO=' + aud + ';window.FORMOL_IMG=' + img + ';window.FORMOL_GLB=' + glb + ';window.FORMOL_TEX=' + tex + ';window.FORMOL_ARV=' + arv + ';window.FORMOL_MATERIALS=' + mat + ';</script>')
  .split('<script>/*GAME*/</script>').join('<script>' + game + '</script>');
fs.writeFileSync(out, res, 'utf8');
console.log('ok:', ent.length, 'áudios,', imgs.length, 'fotos,', glbs.length, 'modelos,', texs.length, 'texturas de árvore e', mats.length, 'materiais de cenário embutidos →', path.relative(process.cwd(), out) || out);
