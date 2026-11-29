// Empacota a samambaia "fern_02" do Poly Haven (CC0) num GLB leve para o jogo: geometria original,
// cor+alfa juntos num PNG 512 px (o alfa vem do mapa "Alpha" separado) e normal JPEG 512 px.
// Uso: node codigo-fonte/ferramentas/samambaia.js <pasta fern_02 com o gltf 1k> <fern_02_alpha_1k.jpg> <saída .glb>
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const [, , DIR, ALFA, OUT] = process.argv;
const j = JSON.parse(fs.readFileSync(path.join(DIR, 'fern_02_1k.gltf'), 'utf8'));
const bin = fs.readFileSync(path.join(DIR, j.buffers[0].uri));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fern-'));
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const cor = path.join(tmp, 'cor.png'), nor = path.join(tmp, 'nor.jpg');
ff('-i', path.join(DIR, 'textures', 'fern_02_diff_1k.jpg'), '-i', ALFA, '-filter_complex', '[0:v]scale=512:512,format=rgba[c];[1:v]scale=512:512,format=gray[a];[c][a]alphamerge', cor);
ff('-i', path.join(DIR, 'textures', 'fern_02_nor_gl_1k.jpg'), '-vf', 'scale=512:512', '-q:v', '3', nor);
// buffer: geometria original + as duas imagens
const partes = [bin]; let off = bin.length; const pad = () => { const p = (4 - off % 4) % 4; if (p) { partes.push(Buffer.alloc(p)); off += p; } };
pad();
const addImg = (f, mime, nome) => { const d = fs.readFileSync(f); const bv = j.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: d.length }) - 1; partes.push(d); off += d.length; pad(); return { bufferView: bv, mimeType: mime, name: nome }; };
j.images = [addImg(nor, 'image/jpeg', 'fern_02_nor'), addImg(cor, 'image/png', 'fern_02_cor')];
j.textures = [{ source: 0 }, { source: 1 }]; delete j.samplers;
const m = j.materials[0]; m.normalTexture = { index: 0 }; m.pbrMetallicRoughness = { baseColorTexture: { index: 1 }, metallicFactor: 0, roughnessFactor: 0.75 };
const B = Buffer.concat(partes); j.buffers = [{ byteLength: B.length }];
let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
const h = Buffer.alloc(12); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + 8 + js.length + 8 + B.length, 8);
const c1 = Buffer.alloc(8); c1.writeUInt32LE(js.length, 0); c1.write('JSON', 4); const c2 = Buffer.alloc(8); c2.writeUInt32LE(B.length, 0); c2.write('BIN\0', 4);
fs.writeFileSync(OUT, Buffer.concat([h, c1, js, c2, B])); fs.rmSync(tmp, { recursive: true });
console.log('ok', OUT, fs.statSync(OUT).size, 'bytes');
