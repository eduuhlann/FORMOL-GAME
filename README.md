# FORMOL — Instituto São Lázaro, 2001

Terror psicológico em primeira pessoa no navegador · 4 capítulos · 60–100 minutos

Numa noite de chuva, Annah, 17 anos, diz ao pai que vai para a casa da amiga Nayara. Ela nunca chega lá. Ela tem problemas de saúde mental e já foi internada várias vezes. O rádio noticia que alguém invadiu o antigo Instituto São Lázaro, o sanatório que virou necrotério e foi fechado em 1987. Felipe pega o carro e vai atrás da filha.

Lá dentro, pelos alto-falantes, a voz da Annah. Nas fitas cassete espalhadas pelo prédio, a outra história: a do Dr. Antônio Varela e do Programa Noite Longa, que trancava pacientes no escuro absoluto.

> **Não há monstro.** O terror é psicológico: vozes, passos, portas que batem sozinhas e vultos que somem quando a luz encosta. A criatura que existia antes está guardada na branch `criatura-p14`.
>
> **O mapa cresce com os objetivos.** No capítulo I você começa só com a recepção, o corredor central e a enfermaria. Cada fusível no Quadro Geral libera uma trava: Administração → Ala de Pacientes → Necrotério e Autópsia → Subsolo e Asilo Antigo. O **objetivo atual** aparece no canto da tela.

> **O Asilo Antigo (1931)** fica 2,4 m abaixo do prédio: desce-se por uma escadaria de verdade (14 degraus, corrimão, placa esmaltada) no fundo do subsolo. Lá embaixo é o dormitório revirado: recepção com balcão e bancos de espera, três dormitórios de beliches tombados e colchões arrancados, banheiro coletivo com boxes e pias, refeitório, enfermaria e rouparia, com muito sangue.

## Como jogar

- Abra o **`index.html`** no Chrome ou no Edge (dois cliques). Funciona offline.
- Use fones de ouvido.
- Também dá para jogar online pelo atalho em `documentacao/links/Jogar online.url`.

## Controles

| Tecla | Ação |
| --- | --- |
| W A S D / mouse | mover / olhar |
| Shift | correr (escondido: prender a respiração) |
| C | agachar |
| F / botão direito | lanterna / foco |
| E | interagir, ler, esconder; segurar para instalar lâmpada e girar a manivela |
| Espaço / E / clique | encaixar o fusível no Quadro Geral (minigame de 3 etapas) |
| Roda do mouse | ↓ guarda a lanterna · ↑ pega de volta |
| Q | jogar garrafa (distrai) |
| G | acender e jogar sinalizador |
| I | mochila: pilhas, fusíveis, lâmpadas, sinalizadores, garrafas e documentos (fitas para ouvir de novo) |
| R | trocar a pilha da lanterna (as pilhas ficam guardadas na mochila) |
| T | parar a fita do walkman |
| Tab / V / Esc | mapa / balanço da câmera / pausa |
| Espaço (segurar) | pular intro e cutscenes |

Controle de videogame: analógicos, A interagir, B agachar, X lanterna, RT foco, LT garrafa, Y mapa, Start pausa.

## Capítulos

O jogo começa com um prólogo só de som, na cozinha do Felipe: a saída da Annah, a caixa postal, a ligação para a Nayara e o rádio. Em **Menu → Capítulos** você rejoga os que já alcançou.

1. **Apagão:** a porta de ferro trava atrás de você. 5 fusíveis no Quadro Geral da recepção. Cada um é encaixado num minigame de 3 etapas (errou, o fusível trinca). O celular da Annah está na recepção.
2. **Noite Longa:** Pavilhão Leste. A Annah fala pelos alto-falantes. 3 sessões gravadas do Dr. Varela dão o código do escritório, onde ele ainda está sentado desde 1987.
3. **Formol:** capela, fototerapia e crematório. 3 lâmpadas de arco no console e a descarga de 10.000 lux: uma visão de 1983 e a sobrecarga que joga o prédio no escuro.
4. **Amanhecer:** galerias subterrâneas, o quarto da enfermeira Celeste, a manivela e o portão do Pátio Interno. Ao nascer do sol, no banco do pátio, um saco preto de necrotério. É a Annah. As sirenes chegam, a polícia acha o carro do Felipe na frente do portão e decide entrar em **5 minutos** (você acompanha tudo pelo rádio da polícia). Felipe carrega a filha pelas galerias e pelo alçapão até a saída de serviço do crematório, no Pavilhão Leste, e foge pela mata. Se o tempo acabar, a polícia o encontra abraçado ao corpo, e a fuga recomeça do banco.

### Os dois finais
O **diário da Annah** (6 páginas espalhadas pelos capítulos; o objetivo mostra quantas você leu) decide o que o Felipe sabe no fim:
- **Para casa:** com 5 ou mais páginas, ele entendeu por que ela foi até lá. Enterra a filha onde o sol bate primeiro.
- **A mata:** com menos de 5, ele foge sem saber por quê, e as páginas ficam para trás no escuro.

Também tem:
- 10 fitas cassete da história paralela do Dr. Varela (Pausa → Fitas para ouvir de novo);
- 6 fotografias, 13 conquistas e um esconderijo secreto (Menu → Extras);
- modos **Pesadelo** e **Sem Lanterna**, este liberado ao zerar.

O jogo salva a cada fusível, fita, página, lâmpada e mudança de capítulo.

### Vozes
Todas as falas são geradas na ElevenLabs. Para regravar:

```
XI=<sua chave> node codigo-fonte/ferramentas/vozes.js            # tudo
XI=<sua chave> node codigo-fonte/ferramentas/vozes.js --grupo=fitas
node codigo-fonte/ferramentas/vozes.js --listar                 # só lista as 97 falas
```

Os textos saem do próprio `game.js`: o prólogo, a narração do Felipe, as falas da Annah e as fitas. Cada fita recebe um ambiente sonoro gravado por baixo e o tratamento de microfone dos anos 80. A chave só é lida da variável `XI`; nunca vai para arquivo.

## Organização do projeto

```
FORMOL/
├─ index.html              o jogo completo num arquivo só (gerado pelo build)
├─ README.md
├─ codigo-fonte/
│  ├─ game.js              todo o jogo: sistemas, IA, render, áudio, capítulos, menus
│  ├─ shell.html           HTML/CSS das telas (menu, HUD, cutscenes, finais)
│  ├─ vendor/              Three.js r158 (licença MIT)
│  ├─ ferramentas/
│  │  ├─ build.py          gera o index.html (Python)
│  │  ├─ build.js          gera o index.html (Node, mesmo resultado)
│  │  └─ process_audio.py  trata narração e passos brutos (ffmpeg + numpy)
│  └─ testes/              testes automáticos (Playwright + Chrome)
├─ imagens/
│  └─ fotos/              as 7 fotografias da história (foto_a … foto_g), embutidas no index.html
├─ audio/
│  ├─ jogo/                áudios tratados, embutidos no index.html
│  │  ├─ narracao/         intro (9 falas) + roteiro.txt
│  │  ├─ altofalante/      enfermeira Celeste (17 falas)
│  │  ├─ fitas/            9 fitas cassete (47 falas)
│  │  ├─ terror/           efeitos e sussurros da criatura (21)
│  │  ├─ musica/           trilha do menu, dos capítulos, do amanhecer e da perseguição
│  │  └─ passos/           36 passos (azulejo, corrida, água, criatura)
│  └─ originais/           brutos da ElevenLabs, nas mesmas categorias
└─ documentacao/
   ├─ FORMOL_GDD.md        documento de design (versão 1.1)
   ├─ LORE.md              história, personagens, linha do tempo, fitas e falas
   ├─ diagrama_ia_criatura.png · mapa_niveis.png
   ├─ capturas-de-tela/    imagens da versão inicial
   └─ links/               "Jogar online" e "GDD online"
```

## Editar o jogo

As texturas geradas de paredes, pisos, sangue, infiltrações, metais, madeira, tecido e asfalto ficam em `imagens/texturas/` e são embutidas no build para funcionar offline. A análise visual, a aplicação dos materiais e os prompts estão em [documentacao/TEXTURAS.md](documentacao/TEXTURAS.md).

1. Altere `codigo-fonte/game.js`. Os números de balanceamento ficam no objeto `CFG`, no topo do arquivo.
2. Gere o jogo de novo com um destes comandos:
   ```
   node codigo-fonte/ferramentas/build.js
   ```
   ou
   ```
   python codigo-fonte/ferramentas/build.py
   ```
3. Abra o `index.html`.

Áudio novo: coloque o MP3 tratado na pasta certa de `audio/jogo/` e rode o build. O nome do arquivo vira a chave do áudio no jogo.

## Testes automáticos

Dentro de `codigo-fonte/testes/`, rode `npm install` uma vez. Depois:

| Comando | O que faz |
| --- | --- |
| `npm run todos` | build + todos os testes |
| `npm run partida` | joga os 4 capítulos até o final |
| `npm run terror` | sustos, alucinações, objetos, morte, modo Pesadelo |
| `npm run extras` | sinalizador, garrafa, fotos, conquistas, cutscene, final alternativo |
| `npm run saves` | continuar de um save e saves antigos |
| `node progressao.js` | travas do mapa progressivo, objetivo atual e a criatura (persegue, foge do foco) |
| `node fusivel.js` | minigame do fusível (erro e acerto) e alcance das salas do mapa novo |

Os testes usam o Chrome instalado. As capturas ficam em `testes/capturas/`, que não vai para o git.

## Créditos

- Carro do prólogo: "Executive Sedan", de vinish.dev ([vinish.dev/free-3d-models](https://vinish.dev/free-3d-models/)), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Arquivo em `modelos/Carro.glb` (detalhes em `modelos/CREDITOS.txt`).
- Floresta do prólogo: árvores "Fir Tree 01", "Pine Tree 01" e "Fir Sapling Medium" e a samambaia "Fern 02", do [Poly Haven](https://polyhaven.com/models) (CC0). As árvores (milhões de triângulos cada) viram impostores de 16 vistas com `codigo-fonte/ferramentas/impostores.js` (atlas em `imagens/arvores/`); a samambaia é empacotada por `codigo-fonte/ferramentas/samambaia.js`.
- Corpo do esconderijo do vigia: "dead body from resident evil ORC", de aria-scorpion ([Sketchfab](https://sketchfab.com/3d-models/dead-body-from-resident-evil-orc-b694b49dc1ec461db20f2eca1d15674a)), licença declarada CC BY 4.0. Arquivo em `modelos/Corpo.glb`.
- GLTFLoader do Three.js r158 (MIT), em `codigo-fonte/vendor/GLTFLoader.js`.

- **Direção, design, código, arte procedural e som:** eduuhlann.
- **Vozes, efeitos e trilha (ElevenLabs):**
  - Narrador (o eletricista): Eric
  - Celeste: Matilda
  - Dr. Varela: George
  - Tomás: Will (fitas) e Liam (sussurros da criatura)
  - Vigia Osmar: Bill
  - Sr. Reis: Daniel
- **Motor:** Three.js (MIT).
