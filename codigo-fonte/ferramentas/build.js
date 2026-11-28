// Gera o index.html (o jogo inteiro num arquivo só). Equivalente em Node ao build.py.
// Uso:  node codigo-fonte/ferramentas/build.js [arquivo de saída]
const fs = require('fs'), path = require('path');
const src = path.dirname(__dirname), root = path.dirname(src);
const out = process.argv[2] || path.join(root, 'index.html');
const PASTAS_AUDIO = ['narracao', 'passos', 'altofalante', 'fitas', 'terror', 'musica'];
const shell = fs.readFileSync(path.join(src, 'shell.html'), 'utf8');
const three = fs.readFileSync(path.join(src, 'vendor', 'three.min.js'), 'utf8');
// módulos (ex.: criatura/*.js) entram no game.js nos marcadores /*@@caminho.js@@*/
const game = fs.readFileSync(path.join(src, 'game.js'), 'utf8').replace(/\/\*@@([\w\/.-]+)@@\*\//g, (m, f) => fs.readFileSync(path.join(src, f), 'utf8'));
try { new Function(game); } catch (e) { console.error('ERRO DE SINTAXE no game.js montado:', e.message); process.exit(1); }
const ent = [];
for (const sub of PASTAS_AUDIO) {
  const d = path.join(root, 'audio', 'jogo', sub);
  for (const f of fs.readdirSync(d).sort()) if (f.endsWith('.mp3')) ent.push([f.slice(0, -4), fs.readFileSync(path.join(d, f)).toString('base64')]);
}
// fotos (imagens/fotos/*.jpg) viram data URIs
const imgs = [], dirImg = path.join(root, 'imagens', 'fotos');
if (fs.existsSync(dirImg)) for (const f of fs.readdirSync(dirImg).sort()) if (f.endsWith('.jpg')) imgs.push([f.slice(0, -4), 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dirImg, f)).toString('base64')]);
const img = '{' + imgs.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
// mesmo formato do json.dumps do Python, para os dois builds gerarem o mesmo arquivo
const aud = '{' + ent.map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(', ') + '}';
const res = shell.split('<script>/*THREE*/</script>').join('<script>' + three + '</script>')
  .split('<script>/*AUDIO*/</script>').join('<script>window.FORMOL_AUDIO=' + aud + ';window.FORMOL_IMG=' + img + ';</script>')
  .split('<script>/*GAME*/</script>').join('<script>' + game + '</script>');
fs.writeFileSync(out, res, 'utf8');
console.log('ok:', ent.length, 'áudios e', imgs.length, 'fotos embutidos →', path.relative(process.cwd(), out) || out);
