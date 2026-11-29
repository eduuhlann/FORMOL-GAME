# Materiais do FORMOL

Revisão visual de 29/11/2026. As imagens foram criadas com a ferramenta integrada `image_gen.imagegen` e importadas como WebP. Os dez arquivos finais somam aproximadamente 3,5 MB. Os prompts completos estão em [`imagens/texturas/geracao.json`](../imagens/texturas/geracao.json).

## Análise do cenário

A revisão percorreu o prólogo da estrada, o prédio principal, o Pavilhão Leste, as galerias, o pátio e o Asilo Antigo. Os quatro capítulos compartilham materiais. Os maiores problemas visuais eram materiais de cor lisa, manchas com formas geométricas simples e escalas inconsistentes nas superfícies horizontais.

| Área | Tratamento aplicado |
| --- | --- |
| Estrada e fachada | Asfalto com agregado e fissuras; concreto úmido, aço, madeira e ferrugem. Faixas da estrada, chuva e reflexos continuam no material original. |
| Recepção, corredores, enfermaria e pacientes | Azulejos com craquelado, sujeira e faixa verde descascada; piso quadriculado gasto; teto com porosidade e infiltração. |
| Necrotério e autópsia | Aço desgastado, detalhes sobre gavetas existentes, lençóis envelhecidos, sangue com bordas e densidades irregulares. |
| Pavilhão Leste, capela e crematório | Madeira em bancos e mesas; ferrugem em caldeiras, tubos, fornos e grades; concreto e manchas sobre as superfícies. |
| Galerias, reservatório e pátio | Concreto e ferro corroído; escala física consistente nos pisos molhados, tetos e lajes. |
| Asilo Antigo | Aço nos beliches, tecido nos colchões e lençóis, madeira na recepção e refeitório; poças, arrastos, mãos e pegadas preservam a distribuição existente. |

Fotografias narrativas, vegetação e modelos GLB mantêm sua arte própria. Portas, armários e gavetas conservam etiquetas, números, venezianas e marcações: a imagem de aço acrescenta desgaste por composição sobre o desenho existente.

## Arquivos e aplicação

Todos ficam em `imagens/texturas/`:

| Arquivo | Uso |
| --- | --- |
| `parede-hospital.webp` | Azulejo marfim e faixa verde inferior; repetição horizontal por módulo de parede. |
| `piso-hospital.webp` | Piso cerâmico quadriculado; uma imagem a cada 4 × 4 m, com peças de aproximadamente 0,5 m. |
| `concreto-umido.webp` | Concreto, teto, degraus, patamares e fachada. |
| `ferro-enferrujado.webp` | Tubulação, caldeiras, fornos, corrimãos e portões. |
| `aco-desgastado.webp` | Móveis metálicos, beliches, armários, portas, gavetas e postes. |
| `madeira-antiga.webp` | Bancos, mesas, balcões, estantes e tábuas da fachada. |
| `tecido-envelhecido.webp` | Lençóis e colchões. |
| `asfalto-molhado.webp` | Cor do asfalto; as faixas são repintadas após o carregamento. |
| `sangue-atlas.webp` | Atlas 3 × 2: respingo, poça, arrasto, escorrido, mão e pegadas. |
| `infiltracao-atlas.webp` | Atlas 2 × 2: mofo, mancha de água, goteira e resíduo de ferrugem; os três primeiros são usados nos decals. |

Materiais de superfície: 1024 × 1024. Atlas de sangue: 1536 × 1024. Os recortes usados nos decals têm no máximo 512 px. Os atlas preservam o canal alfa.

## Integração

`build.js` e `build.py` embutem PNG, JPEG e WebP da pasta em `window.FORMOL_MATERIALS`. O `index.html` contém as imagens e não precisa buscar arquivos de textura na rede.

`generatedTexture()` atualiza os canvases compartilhados após decodificar as imagens. Os materiais e seus mapas já existem antes da compilação dos shaders. O desenho procedural serve de fallback quando uma imagem está ausente. O carregamento é compartilhado por chave, inclusive para recortes do mesmo atlas.

Normais e rugosidade são derivados da luminância, limitados a 512 px e atualizados nas mesmas referências. São aproximações de relevo e acabamento, não mapas PBR medidos. As intensidades foram reduzidas para evitar relevo excessivo nas manchas de cor.

`horizontalUV()` mantém escala e alinhamento entre lajes. Piso principal usa 4 × 4 m por imagem; tetos, concreto, lajes e patamares usam 2 × 2 m. Os decals continuam agrupados por tipo em `InstancedMesh`, sem multiplicar as chamadas de desenho por mancha.

Diagnóstico de carregamento no console:

```js
await window.FORMOL_MATERIALS_READY();
window.FORMOL_MATERIAL_STATUS; // loaded e failed
```

## Atualizar ou regenerar

Consulte os prompts em `geracao.json`, gere a imagem e importe o resultado com um nome novo. A ferramenta abaixo converte e redimensiona a imagem preservando o original:

```powershell
node codigo-fonte/ferramentas/importar-texturas.js origem.png imagens/texturas/material-v2.webp 1024 0.91
node codigo-fonte/ferramentas/build.js
```

Para usar um nome novo, atualize também a chave no `game.js`. Evite manter PNG e WebP com o mesmo nome base na pasta embutida. As árvores continuam no objeto separado `FORMOL_TEX`.

Validação visual:

```powershell
node codigo-fonte/testes/sangue.js
node codigo-fonte/testes/asilo.js
node codigo-fonte/testes/estrada.js
node codigo-fonte/testes/texturas.js
```

As capturas ficam em `codigo-fonte/testes/capturas/`. As capturas anteriores à integração estão em `capturas/antes-texturas/` para comparação.

Validação desta integração: os dez materiais carregaram com a rede desligada, sem erros JavaScript/WebGL. Os dez recortes de manchas conservaram todo o perímetro transparente. Foram conferidas capturas do necrotério, esconderijo, ossário, Asilo Antigo e uma verificação curta do exterior, com faixas da estrada e reflexos preservados. Os testes de captura aguardam a decodificação das texturas e iniciam a partida explicitamente para avaliar a iluminação em jogo.
