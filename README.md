# FORMOL — Instituto São Lázaro, 1987

Terror em primeira pessoa no navegador · 4 capítulos · 60–100 minutos

Um eletricista fica preso de madrugada num antigo sanatório. Alguma coisa que odeia a luz anda pelos corredores. Para sair, ele precisa religar o prédio e descobrir o que o Dr. Varela fez com o paciente 14.

> **A criatura está de volta, e é muito difícil.** Ela anda pelo mapa. Se te vê, corre atrás de você, mais rápido que você correndo, e a luz normal da lanterna não a assusta. O único jeito de se livrar dela é mirar e **segurar o botão direito (foco) nela por uns 2 segundos**: ela foge para longe. Armários ainda escondem, se ela não te viu entrar. Para desligá-la, mude `CFG.monster` para `false` no topo de `codigo-fonte/game.js` e rode o build.
>
> **O mapa cresce com os objetivos.** No capítulo I você começa só com a recepção, o corredor central e a enfermaria. Cada fusível no Quadro Geral libera uma trava: Administração → Ala de Pacientes → Necrotério e Autópsia → Subsolo e Asilo Antigo, onde está o último fusível. No capítulo II, o Pavilhão Novo abre depois do escritório do Dr. Varela. O **objetivo atual** aparece no canto da tela, e um aviso "NOVO OBJETIVO" surge sempre que ele muda.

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
| F / botão direito | lanterna / foco (2 s de foco nele = ele foge para longe) |
| E | interagir, ler, esconder; segurar para instalar lâmpada e girar a manivela |
| Espaço / E / clique | encaixar o fusível no Quadro Geral (minigame de 3 etapas) |
| Roda do mouse | ↓ guarda a lanterna · ↑ pega de volta |
| Q | jogar garrafa (distrai) |
| T | parar a fita do walkman |
| Tab / V / Esc | mapa / balanço da câmera / pausa |
| Espaço (segurar) | pular intro e cutscenes |

Controle de videogame: analógicos, A interagir, B agachar, X lanterna, RT foco, LT garrafa, Y mapa, Start pausa.

## Capítulos

O mapa cresce a cada capítulo. Em **Menu → Capítulos** você rejoga os que já alcançou.

1. **Apagão:** 5 fusíveis no Quadro Geral da recepção, alavanca, 25 s de ignição. Cada fusível é encaixado num minigame: a câmera vai até a base, e você precisa acertar 3 vezes o ponteiro na faixa verde (alinhar, empurrar, travar). Errou, o fusível trinca e some. Há 6 fusíveis reserva no **Asilo Antigo**, descendo a escadaria no fundo do subsolo.
2. **Noite Longa:** Pavilhão Leste. 3 sessões gravadas do Dr. Varela, o código do escritório e o cartão da diretoria.
3. **Formol:** capela, fototerapia e crematório. 3 lâmpadas de arco no console; apague a lanterna, atraia-o para a sala e acione a descarga.
4. **Amanhecer:** galerias subterrâneas. Quarto da Celeste, manivela, portão do Pátio Interno e sobreviver até o sol nascer.

Também tem:
- 9 fitas cassete que tocam no walkman (Pausa → Fitas para ouvir de novo);
- dois finais;
- 6 fotografias, 12 conquistas e um esconderijo secreto (Menu → Extras);
- modos **Pesadelo** e **Sem Lanterna**, este liberado ao zerar.

O jogo salva a cada fusível, fita, lâmpada e mudança de capítulo.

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

- **Direção, design, código, arte procedural e som:** eduuhlann.
- **Vozes, efeitos e trilha (ElevenLabs):**
  - Narrador (o eletricista): Eric
  - Celeste: Matilda
  - Dr. Varela: George
  - Tomás: Will (fitas) e Liam (sussurros da criatura)
  - Vigia Osmar: Bill
  - Sr. Reis: Daniel
- **Motor:** Three.js (MIT).
