/* ---------------------------------------------------------------
   CRIATURA · parâmetros centrais
   O paciente P-14 (Tomás Aurélio Reis) depois de quatro anos no escuro:
   alongado, emaciado, córneas leitosas, queimaduras de "reexposição" no lado
   esquerdo do rosto, mandíbula deslocada, restos de camisola e de contenções.
   --------------------------------------------------------------- */
const CRIATURA_CFG = {
  malha: {
    // tamanho do voxel por região [alta, baixa (LOD)] — as regiões finas têm costuras escondidas por coleira, algemas e ataduras
    corpo: [0.019, 0.04], cabeca: [0.0056, 0.012], maos: [0.0052, 0.011], pes: [0.0085, 0.018], camisola: [0.02, 0.034],
    lodDist: [5, 9, 14, 24]           // distância de troca para o LOD baixo, por qualidade gráfica (baixa → ultra)
  },
  pele: { rugosidade: 0.62, relevo: 0.55, sss: [0.42, 0.1, 0.07] },
  // marcha: altura do quadril, inclinação do tronco, passada (m por ciclo), fração de apoio, altura do passo
  marcha: {
    parado:   { quadril: 1.0,  tronco: 0.42, passada: 0.7, apoio: 0.62, passo: 0.05, largura: 0.13, bracos: 'pendulo' },
    andar:    { quadril: 0.98, tronco: 0.48, passada: 1.15, apoio: 0.64, passo: 0.07, largura: 0.12, bracos: 'pendulo', manca: 0.55 },
    espreitar:{ quadril: 0.8,  tronco: 0.92, passada: 1.0, apoio: 0.72, passo: 0.11, largura: 0.17, bracos: 'baixo' },
    correr:   { quadril: 0.94, tronco: 0.78, passada: 2.1, apoio: 0.36, passo: 0.17, largura: 0.11, bracos: 'balanco' },
    galope:   { quadril: 0.84, tronco: 1.28, passada: 2.2, apoio: 0.36, passo: 0.15, largura: 0.14, bracos: 'apoio' },
    rastejar: { quadril: 0.62, tronco: 1.46, passada: 1.15, apoio: 0.66, passo: 0.1, largura: 0.17, bracos: 'apoio' }
  },
  anim: {
    inclinacaoCabeca: 0.34,           // a cabeça fica sempre tombada para a direita
    giroCabecaMax: 1.55,              // mais do que um pescoço humano gira
    espasmoIntervalo: [2.5, 9],
    congelarChance: 0.35,             // chance de ficar totalmente imóvel ao parar (só os olhos se mexem)
    sacadaIntervalo: [0.35, 2.4]
  },
  ia: {
    perseguicao: { base: 5.4, aceleracao: 5, surto: 1.16, surtoDur: 1.3, surtoIntervalo: [3.5, 6.5], cansaco: [[16, 0.84], [26, 0.72]], curva: 0.35, bote: 1.12 },
    perdeVista: 5,                    // s sem ver o jogador até virar busca
    escutar: [1.2, 2.8],              // s parado escutando um ruído
    observar: [5, 11],                // s encarando numa aparição
    olharMax: 2.4,                    // s que o jogador pode encará-lo antes dele reagir
    aproximacaoMin: 7.5,              // m: perto disso, a aparição acaba (foge ou ataca)
    esfriar: [38, 70],                // s de calmaria depois de uma perseguição
    travado: 1.6                      // s sem progresso no caminho = recalcula
  },
  tensao: {
    base: [0, 0.18, 0.24, 0.3, 0.36], // por capítulo
    eventoIntervalo: [32, 85],        // s entre aparições/sinais na fase de construção
    primeiro: 55
  },
  variantes: {
    1: { observador: 0.35, furtivo: 0.3, imprevisivel: 0.2, territorial: 0.15, agressivo: 0 },
    2: { observador: 0.25, furtivo: 0.25, imprevisivel: 0.2, territorial: 0.1, agressivo: 0.2 },
    3: { observador: 0.15, furtivo: 0.2, imprevisivel: 0.2, territorial: 0.1, agressivo: 0.35 },
    4: { observador: 0.1, furtivo: 0.25, imprevisivel: 0.2, territorial: 0, agressivo: 0.45 }
  },
  susto: { duracao: 0.74, fov: 52, intensidade: [0.35, 0.7, 1] }   // suave / normal / intensa
};
