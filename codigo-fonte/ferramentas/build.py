"""Gera o index.html (o jogo inteiro num arquivo só) a partir de shell.html + three.min.js + áudios + game.js.
Uso:  python codigo-fonte/ferramentas/build.py      (de qualquer pasta)
Sem Python? Use o equivalente em Node:  node codigo-fonte/ferramentas/build.js"""
import os, base64, json, re
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.dirname(here)                     # codigo-fonte/
root = os.path.dirname(src)                     # raiz do projeto
PASTAS_AUDIO = ('narracao', 'passos', 'altofalante', 'fitas', 'terror', 'musica')
shell = open(os.path.join(src, 'shell.html'), encoding='utf-8').read()
three = open(os.path.join(src, 'vendor', 'three.min.js'), encoding='utf-8').read()
game = open(os.path.join(src, 'game.js'), encoding='utf-8').read()
# módulos (ex.: criatura/*.js) entram no game.js nos marcadores /*@@caminho.js@@*/
game = re.sub(r'/\*@@([\w/.-]+)@@\*/', lambda m: open(os.path.join(src, m.group(1)), encoding='utf-8').read(), game)
aud = {}
for sub in PASTAS_AUDIO:
    d = os.path.join(root, 'audio', 'jogo', sub)
    for f in sorted(os.listdir(d)):
        if f.endswith('.mp3'):
            aud[f[:-4]] = base64.b64encode(open(os.path.join(d, f), 'rb').read()).decode()
img = {}
d_img = os.path.join(root, 'imagens', 'fotos')
if os.path.isdir(d_img):
    for f in sorted(os.listdir(d_img)):
        if f.endswith('.jpg'):
            img[f[:-4]] = 'data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(d_img, f), 'rb').read()).decode()
out = (shell.replace('<script>/*THREE*/</script>', '<script>' + three + '</script>')
            .replace('<script>/*AUDIO*/</script>', '<script>window.FORMOL_AUDIO=' + json.dumps(aud) + ';window.FORMOL_IMG=' + json.dumps(img) + ';</script>')
            .replace('<script>/*GAME*/</script>', '<script>' + game + '</script>'))
open(os.path.join(root, 'index.html'), 'w', encoding='utf-8').write(out)
print('ok:', len(aud), 'áudios e', len(img), 'fotos embutidos → index.html')
