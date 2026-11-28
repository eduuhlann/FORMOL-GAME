# A criatura — P-14 (versão 1.5)

Tomás Aurélio Reis, o paciente 14 do Programa Noite Longa, depois de quatro anos no escuro.

É algo que já foi humano:
- alongado (2,2 m quando se ergue) e emaciado;
- braços que passam dos joelhos e dedos com garras escuras;
- ombro esquerdo deslocado, mais baixo e à frente;
- pescoço comprido e cabeça sempre tombada;
- córneas leitosas e pálpebra direita queimada (o olho nunca fecha);
- lado esquerdo do rosto e do peito com queimaduras queloides das "sessões de reexposição" à luz;
- boca rasgada até a bochecha direita e mandíbula deslocada;
- restos da camisola hospitalar, coleira cervical, algemas de couro (uma com a tira arrebentada) e ataduras nos tornozelos.

## Como foi feito

Toda a criatura é **gerada por código** no carregamento, cerca de 1,2 s. Não há arquivo de modelo, textura baixada nem asset de terceiros. Por isso não há licença a cumprir: o resultado é original do projeto.

| Módulo | Função |
| --- | --- |
| `codigo-fonte/criatura/config.js` | Todos os parâmetros: resolução da malha, marchas, velocidades, tempos da IA, tensão, variantes, jumpscare |
| `criatura/sdf.js` | Campos de distância (união e subtração suaves), grade de aceleração espacial, extração de superfície *surface nets* com projeção de Newton |
| `criatura/modelo.js` | Anatomia (~170 partes ligadas a ossos), esqueleto de 57 ossos, malha por região, pesos de pele, cores e oclusão por vértice, *morph targets* faciais, camisola, acessórios, olhos e dentes |
| `criatura/material.js` | Shaders da pele, da camisola rasgada, dos olhos, do couro e dos dentes |
| `criatura/animacao.js` | Animação procedural em camadas, IK de pernas e braços, corda das tiras de couro |
| `criatura/ia.js` | Percepção, memória, estados novos, perseguição dinâmica, antitravamento |
| `criatura/tensao.js` | Diretor de tensão e aparições contextuais |
| `criatura/audio.js` | Som espacial da criatura |
| `criatura/susto.js` | Jumpscare em tempo real |
| `criatura/debug.js` | Ferramentas de desenvolvimento |

O build (`ferramentas/build.js` ou `build.py`) insere esses arquivos no `game.js` nos marcadores `/*@@criatura/x.js@@*/` e confere a sintaxe do resultado.

### Modelo
- **Superfície contínua, não peças coladas.** O corpo é a união suave de ossos, músculos secos, costelas (relevo no próprio campo), vértebras, escápulas, tendões do pescoço e articulações nodosas. Cavidades subtraem as órbitas fundas, o nariz queimado, a boca rasgada, a cavidade oral, as têmporas e o abdômen afundado.
- **Resolução por região:**
  - corpo: 1,9 cm;
  - cabeça: 5,6 mm;
  - mãos: 5,2 mm;
  - pés: 8,5 mm.

  As costuras entre regiões ficam sob a coleira cervical, as algemas e as ataduras.
- **Pesos de pele:** calculados pela distância de cada vértice às partes de cada osso (até 4 ossos por vértice).
- **Morph targets faciais:**
  - pálpebra esquerda caindo;
  - lábio direito repuxando;
  - espasmo na bochecha.
- **LOD:**
  - malha alta: ~50 mil triângulos;
  - LOD: ~11 mil triângulos;
  - distância de troca: 5 / 9 / 14 / 24 m conforme a qualidade gráfica.

### Materiais
Cada material usa `onBeforeCompile` sobre os materiais PBR do Three.js, então recebe as luzes, sombras e a lanterna do jogo como qualquer objeto.

**Pele:**
- relevo procedural por derivadas de tela (poros, rugas, cicatriz queloide);
- veias e manchas cadavéricas;
- rugosidade e umidade variando por região;
- espalhamento subsuperficial aproximado e translucidez nas partes finas;
- pulsação das veias do pescoço;
- brasa nas cicatrizes quando o foco o queima.

**Camisola:**
- rasgos, barra esfarrapada e costas abertas, todos por máscara procedural;
- a sombra usa a mesma máscara;
- a barra balança com o movimento dele.

**Olhos:** córnea leitosa com pupila que contrai sob a luz.

### Animação
- **Marchas:** parado, andar (manca da perna direita), espreitar (agachado, braços estendidos), correr, galope (de quatro, apoiando as mãos) e rastejar (galerias).
- **Pés e mãos no chão:** travados por IK de dois ossos. Medido no teste: deslize zero parado e espreitando, cerca de 2 cm andando.
- **Braços:** pêndulo com mola e amortecimento (inércia). A mão raspa a parede quando há uma ao lado.
- **Corpo:** tronco curvado com ruído independente por vértebra e assimetria de ombros. A respiração é irregular e às vezes falha.
- **Cabeça e olhos:**
  - a cabeça gira mais do que um pescoço humano e às vezes vira num estalo;
  - os olhos fazem sacadas, e o direito atrasa e diverge (estrabismo);
  - a pálpebra pisca devagar e aos trancos.
- **Espasmos e imobilidade:**
  - espasmos (cabeça, ombro, mão, coluna) com estalo de articulação;
  - períodos de imobilidade total em que só os olhos se mexem.
- **Ações:** escutar, espiar pela borda, recuo cobrindo o rosto, grito e bote.

### Inteligência
- **Estados:**
  - os originais: patrulha, investigar, caçar, busca, perseguição, recuo;
  - os novos: escutar, observar, espiar, espreitar, recuar para o escuro, cruzar, esfriar.
- **Visão:**
  - depende de campo de visão, distância, luz no jogador, lanterna e linha de visão (paredes bloqueiam);
  - o movimento e a postura do jogador e a periferia do olhar mudam a velocidade com que ele reconhece você.
- **Memória:**
  - última posição e direção em que você corria (a busca vai para onde você *provavelmente* foi);
  - sons recentes;
  - regiões visitadas (patrulha prefere o que não viu);
  - esconderijos.
- **Perseguição:** acelera até 5,4 m/s, tem surtos de +16%, freia nas curvas e dá um bote final. Cansa depois de 16 s e 26 s.

  O jogador escapa quebrando a linha de visão (ele desiste após 5 s sem te ver), escondendo-se sem ser visto ou segurando o foco nele por 2 s.
- **Variantes:** observador, furtivo, agressivo, imprevisível e territorial. São sorteadas a cada ciclo conforme o capítulo e a dificuldade.
- **Antitravamento:** sem progresso por 1,6 s, ele recalcula a rota ou sai da célula bloqueada. Nunca atravessa paredes.

### Tensão e aparições
- **Ciclo:** calma → construção → pico → alívio.
- **Sinais:** passos, sussurros e unhas na parede, sempre vindos de um ponto real fora da vista.
- **Aparições:**
  - parado no fim do corredor;
  - cabeça espiando pela borda de uma parede ou porta;
  - vulto cruzando uma passagem;
  - seguindo de longe.
- **Sem surgir do nada:** ele só é reposicionado quando nem a origem nem o destino estão à vista do jogador. Depois entra caminhando.
- **Fim de uma aparição:** encarado por muito tempo, iluminado ou com o jogador se aproximando, ele recua de costas para o escuro e some. Às vezes, com tensão alta, ataca.

### Som
- passos de carne descalça no ponto exato do pé (quase mudos quando espreita);
- garras no piso no galope;
- respiração gravada em ritmo irregular;
- estalos de articulação;
- unhas raspando a parede.

Tudo é espacial (HRTF), abafado por paredes e com variação de tom e volume. Nas aparições ele fica em silêncio absoluto, e ao sumir o som corta de uma vez.

### Jumpscare
Usa o próprio modelo 3D, a partir de onde ele te alcançou:
- a câmera é puxada para o rosto e o campo de visão fecha;
- ele avança com a mandíbula escancarada e as mãos entram pelos lados;
- há tremor e estrobo da lanterna, com grito distorcido;
- termina num corte seco para o preto com silêncio.

Em Opções → **Intensidade do susto**:
- SUAVE: sem estrobo, tremor menor;
- NORMAL;
- INTENSA.

### Ferramentas de desenvolvimento
Abra `index.html?dev`, ou rode `localStorage.setItem('formol_dev','1')` no console.

O painel mostra:
- estado, variante, tensão e fase;
- velocidade, suspeita e visão;
- marcha, ação e LOD;
- FPS, chamadas de desenho, triângulos e tempo da IA.

Ele também desenha o mapa com campo de visão, alcance auditivo, rota, última posição conhecida e sons lembrados.

| Tecla | O que faz |
| --- | --- |
| F9 | Mostra/esconde o painel |
| F7 | Traz a criatura 6 m à frente |
| Alt+1 / 2 / 3 / 4 | Fim de corredor / espiar / cruzar / espreitar |
| Alt+5 | Perseguir |
| Alt+6 | Fugir |
| Alt+7 | Jumpscare |
| Alt+8 | Congelar |
| Alt+9 | Sortear variante |
| Alt+0 | Pausar a IA |

## Limitações conhecidas
- As animações são procedurais, não capturadas. Não há biblioteca de animações tipo Mixamo.
- Ele não abre portas trancadas: as travas do mapa limitam o jogador e a criatura do mesmo jeito.
- Não há *occlusion culling*. Há frustum culling, LOD por distância e a criatura é a única malha com esqueleto.
- Não foram usados modelos de terceiros. Este jogo é um único HTML offline, sem carregador de GLTF embutido, e não havia Blender no ambiente. Por isso o modelo é gerado por campos de distância.
