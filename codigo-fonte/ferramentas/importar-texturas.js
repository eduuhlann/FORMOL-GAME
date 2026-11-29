// Importa uma imagem existente como WebP, preservando transparência e proporção.
// Uso: node codigo-fonte/ferramentas/importar-texturas.js fonte destino.webp [largura=1024] [qualidade=0.9]
const fs = require('fs'), path = require('path');
const { chromium } = require('../testes/node_modules/playwright-core');

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 2 || args.length > 4) throw new Error('Uso: node importar-texturas.js fonte destino.webp [largura=1024] [qualidade=0.9]');
  const source = path.resolve(args[0]), destination = path.resolve(args[1]);
  const width = args[2] === undefined ? 1024 : Number(args[2]);
  const quality = args[3] === undefined ? 0.9 : Number(args[3]);
  if (!Number.isInteger(width) || width < 1 || width > 2048) throw new Error('A largura deve ser um inteiro entre 1 e 2048.');
  if (!Number.isFinite(quality) || quality < 0 || quality > 1) throw new Error('A qualidade deve estar entre 0 e 1.');
  if (source.toLowerCase() === destination.toLowerCase()) throw new Error('Fonte e destino devem ser arquivos diferentes.');
  if (path.extname(destination).toLowerCase() !== '.webp') throw new Error('O destino deve ter extensão .webp.');
  if (!fs.existsSync(source) || !fs.statSync(source).isFile()) throw new Error('A fonte não é um arquivo existente: ' + source);
  if (fs.existsSync(destination)) throw new Error('O destino já existe; escolha outro nome para preservar o arquivo: ' + destination);
  const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[path.extname(source).toLowerCase()];
  if (!mime) throw new Error('Formato da fonte não suportado. Use PNG, JPG, JPEG ou WebP.');
  const input = fs.readFileSync(source);
  if (!input.length) throw new Error('O arquivo de origem está vazio.');
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  let result;
  try {
    const page = await browser.newPage();
    result = await page.evaluate(async ({ uri, width, quality }) => {
      const image = new Image(); image.src = uri;
      await image.decode();
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('A imagem não possui dimensões válidas.');
      // Limita também o lado vertical a 2048 px, sem ampliar a imagem original.
      const scale = Math.min(1, width / image.naturalWidth, 2048 / image.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d', { alpha: true });
      if (!context) throw new Error('Não foi possível abrir o canvas de importação.');
      context.imageSmoothingEnabled = true; context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/webp', quality);
      if (!data.startsWith('data:image/webp;base64,')) throw new Error('O Chrome não conseguiu codificar a imagem como WebP.');
      return { data: data.slice('data:image/webp;base64,'.length), width: canvas.width, height: canvas.height, originalWidth: image.naturalWidth, originalHeight: image.naturalHeight };
    }, { uri: 'data:' + mime + ';base64,' + input.toString('base64'), width, quality });
  } finally {
    await browser.close();
  }
  const output = Buffer.from(result.data, 'base64');
  if (output.toString('ascii', 0, 4) !== 'RIFF' || output.toString('ascii', 8, 12) !== 'WEBP') throw new Error('O resultado não é um arquivo WebP válido.');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, output, { flag: 'wx' });
  console.log(path.relative(process.cwd(), source) + ' → ' + path.relative(process.cwd(), destination));
  console.log(result.originalWidth + '×' + result.originalHeight + ' → ' + result.width + '×' + result.height + ', qualidade ' + quality + ', ' + output.length + ' bytes');
}

main().catch(error => { console.error('Falha ao importar textura:', error.message); process.exitCode = 1; });
