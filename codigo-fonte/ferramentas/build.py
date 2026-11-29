"""Gera o index.html (o jogo inteiro num arquivo só) a partir de shell.html + three.min.js + áudios + game.js.
Uso:  python codigo-fonte/ferramentas/build.py      (de qualquer pasta)
Sem Python? Use o equivalente em Node:  node codigo-fonte/ferramentas/build.js"""
import os, base64, json
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.dirname(here)                     # codigo-fonte/
root = os.path.dirname(src)                     # raiz do projeto
PASTAS_AUDIO = ('narracao', 'passos', 'altofalante', 'fitas', 'terror', 'musica')
shell = open(os.path.join(src, 'shell.html'), encoding='utf-8').read()
three = open(os.path.join(src, 'vendor', 'three.min.js'), encoding='utf-8').read() + '\n' + open(os.path.join(src, 'vendor', 'GLTFLoader.js'), encoding='utf-8').read()
game = open(os.path.join(src, 'game.js'), encoding='utf-8').read()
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
glb = {}
d_mod = os.path.join(root, 'modelos')
if os.path.isdir(d_mod):
    for f in sorted(os.listdir(d_mod)):
        if f.endswith('.glb'):
            glb[f[:-4].lower()] = base64.b64encode(open(os.path.join(d_mod, f), 'rb').read()).decode()
tex = {}
d_arv = os.path.join(root, 'imagens', 'arvores')
arv = '{}'
if os.path.isdir(d_arv):
    for f in sorted(os.listdir(d_arv)):
        if f.endswith('.webp'):
            tex[f[:-5]] = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(d_arv, f), 'rb').read()).decode()
    if os.path.isfile(os.path.join(d_arv, 'arvores.json')):
        arv = open(os.path.join(d_arv, 'arvores.json'), encoding='utf-8').read().strip()
materials = {}
d_mat = os.path.join(root, 'imagens', 'texturas')
mime_mat = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp'}
if os.path.isdir(d_mat):
    for f in sorted(os.listdir(d_mat)):
        stem, ext = os.path.splitext(f)
        mime = mime_mat.get(ext.lower())
        if mime and os.path.isfile(os.path.join(d_mat, f)):
            materials[stem] = 'data:' + mime + ';base64,' + base64.b64encode(open(os.path.join(d_mat, f), 'rb').read()).decode()
out = (shell.replace('<script>/*THREE*/</script>', '<script>' + three + '</script>')
            .replace('<script>/*AUDIO*/</script>', '<script>window.FORMOL_AUDIO=' + json.dumps(aud) + ';window.FORMOL_IMG=' + json.dumps(img) + ';window.FORMOL_GLB=' + json.dumps(glb) + ';window.FORMOL_TEX=' + json.dumps(tex) + ';window.FORMOL_ARV=' + arv + ';window.FORMOL_MATERIALS=' + json.dumps(materials) + ';</script>')
            .replace('<script>/*GAME*/</script>', '<script>' + game + '</script>'))
open(os.path.join(root, 'index.html'), 'w', encoding='utf-8').write(out)
print('ok:', len(aud), 'áudios,', len(img), 'fotos,', len(glb), 'modelos,', len(tex), 'texturas de árvore e', len(materials), 'materiais de cenário embutidos → index.html')
