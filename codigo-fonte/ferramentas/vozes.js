// Gera todas as falas do jogo na ElevenLabs e prepara os MP3 em audio/jogo/.
// Os textos vêm direto do game.js (PROLOGO, INTRO_LINES, RADIO_LINES, TAPEDATA, falas soltas da Annah).
// Uso:   XI=<chave> node codigo-fonte/ferramentas/vozes.js [--listar] [--grupo=fitas] [--refazer] [--sem-gravar]
// --modelo=eleven_multilingual_v2 volta ao modelo antigo (padrão: eleven_v4, com direção de atuação; eleven_v3 também aceita)
// --sem-gravar só reprocessa os arquivos brutos que já existem (não gasta créditos; não precisa de chave)
// A chave só é lida da variável de ambiente XI — nunca é gravada em arquivo.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const SRC = path.dirname(__dirname), ROOT = path.dirname(SRC), RAW = path.join(ROOT, 'audio', 'originais', 'v2'), JOGO = path.join(ROOT, 'audio', 'jogo');
const arg = k => (process.argv.find(a => a.startsWith('--' + k)) || '').split('=')[1] ?? (process.argv.includes('--' + k) ? true : undefined);
const KEY = process.env.XI, LISTAR = !!arg('listar'), REFAZER = !!arg('refazer'), GRUPO = arg('grupo');

/* ---------- textos tirados do próprio jogo ---------- */
const game = fs.readFileSync(path.join(SRC, 'game.js'), 'utf8').split('\r').join('');
const bloco = (ini, fim) => { const a = game.indexOf(ini); if (a < 0) throw new Error('não achei ' + ini); const b = game.indexOf(fim, a); return game.slice(a, b + fim.length); };
const ctx = new Function(bloco('const INTRO_LINES = [', '\n];') + '\n' + bloco('const PROLOGO = [', '\n];') + '\n' + bloco('const VOICES = {', '};') + '\n' + bloco('const TAPEDATA = {', '\n};') + '\n' + bloco('const RADIO_NEW = [', '\n];') + '\n' + bloco('const RADIO_LINES = [', '\n];') + '\n' + bloco('const FINAL_FALAS = {', '\n};') + '\n' + bloco('const FINAL_SFX = {', '\n};') + '\nreturn { INTRO_LINES, PROLOGO, TAPEDATA, RADIO_LINES, FINAL_FALAS, FINAL_SFX };')();

/* ---------- elenco: vozes multilíngues (eleven_multilingual_v2) ---------- */
const ELENCO = {
  felipe: { id: 'cjVigY5qzO86Huf0OWal', s: [0.42, 0.8, 0.3] },          // pai, 45 anos, cansado
  annah: { id: 'cgSgspJ2msm6clMCkdW9', s: [0.3, 0.78, 0.45] },          // 17 anos, frágil, sussurrada
  nayara: { id: 'EXAVITQu4vr4xnSDxMaL', s: [0.5, 0.75, 0.2] },
  radio: { id: 'nPczCjzI2devNBz1zQrb', s: [0.6, 0.8, 0.15] },           // locutor de rádio
  V: { id: 'JBFqnCBsd6RMkjVDRZzb', s: [0.45, 0.85, 0.35] },              // Dr. Varela
  T: { id: 'bIHbv24MWmeRgasZH58o', s: [0.32, 0.78, 0.5] },              // Tomás
  C: { id: 'XrExE9yKIg1WjnnlVkGX', s: [0.38, 0.8, 0.4] },               // Celeste
  O: { id: 'pqHfZKP75CvOlQylNhV4', s: [0.5, 0.8, 0.25] },               // vigia Osmar
  P: { id: 'onwK4e9ZLuTAKqWW03F9', s: [0.55, 0.8, 0.2] },               // pai do Tomás
  pol1: { id: 'CwhRBWXzGAHq8TQ4Fs17', s: [0.5, 0.8, 0.3] },             // policial da viatura 12 (Roger)
  pol2: { id: 'N2lVS1w4EtoT3dr4eOWO', s: [0.4, 0.8, 0.4] },             // outro policial, nervoso (Callum)
  pol3: { id: 'iP95p4xoKVk53GoZ742B', s: [0.6, 0.8, 0.15] }             // a central (Chris)
};
const FALA_PRO = { FELIPE: 'felipe', ANNAH: 'annah', 'ANNAH (CAIXA POSTAL)': 'annah', NAYARA: 'nayara', 'RÁDIO': 'radio' };
// ambiente gravado por baixo de cada fita (efeitos sonoros gerados)
const AMBIENTE = {
  1: 'rain against old hospital windows at night, distant thunder, fluorescent light buzzing, empty room tone',
  2: 'quiet 1980s doctor office, wall clock ticking, faint air conditioner hum, chair creak',
  3: 'sealed pitch black isolation cell, heavy silence, faint ventilation hum, distant metal door',
  4: 'old asylum corridor at night, slow water dripping, low electrical hum, distant footsteps',
  5: 'small office at night, rain on window, clock ticking slowly, man breathing heavily',
  6: 'loud electrical arc lamps buzzing and crackling, transformer hum rising, sparks',
  7: 'underground stone tunnel room, water dripping, distant hollow echoes',
  8: 'muffled cassette recorder inside a padded dark cell, tape mechanism whirring, faint knocking',
  9: 'old analog telephone line, static crackle, faint hum',
  10: 'silent office at three in the morning, rain, ticking clock, distant thunder'
};
const SOLTAS = [
  // (as visões da Annah e o telefonema foram tirados do jogo)
];

/* ---------- direção de atuação (eleven_v3: marcações de emoção só para a voz; as legendas continuam limpas) ---------- */
const DIRECAO = {
  narr0: '[tired, voice trembling]', narr1: '[quietly, worried]', narr3: '[softly, remembering]', narr4: '[guilty, voice breaking]', narr5: '[tense, short breaths]', narr6: '[determined but scared]', narr7: '[sighs] [whispering, afraid]',
  pro_01: '[cheerful, calling from another room]', pro_02: '[warm, distracted, cooking]', pro_03: '[affectionate, in a hurry]', pro_04: '[worried sigh]', pro_05: '[bright, recorded voicemail]', pro_06: '[anxious, trying to stay calm]', pro_07: '[casual]', pro_08: '[nervous, talking fast]', pro_09: '[confused, hesitant]', pro_10: '[concerned]', pro_11: '[voice cracking, scared]', pro_12: '[serious news anchor]', pro_13: '[serious news anchor]', pro_14: '[whispers, terrified]',
  radio0: '[surprised, whispering, emotional]', radio1: '[calm, eerily peaceful]', radio2: '[dreamy whisper]', radio3: '[softly, pleading]', radio4: '[whispers, distant]', radio5: '[sad, quiet]', radio6: '[panicked, begging, crying]', radio7: '[crying, shaken]', radio8: '[crying softly, exhausted]', radio9: '[whispers]', radio10: '[scared whisper]', radio11: '[cold, distant]', radio12: '[sad, serious]', radio13: '[quiet, resigned]', radio14: '[urgent, frightened]', radio15: '[amazed, tearful]', radio16: '[crying, ashamed]', radio17: '[flat, empty, unsettling]', radio18: '[panicked whisper]',
  voz_annah1: '[whispers]', voz_annah2: '[whispering, eerie]', voz_annah3: '[pleading whisper]', voz_annah_tel: '[desperate, crying]',
  fita6_1: '[screaming in pain]', fita6_2: '[shouting, panicked]', fita6_4: '[sobbing, weak]', fita6_5: '[screaming]', fita7_1: '[crying]', fita7_3: '[crying softly]', fita5_0: '[guilty, whispering]', fita5_1: '[guilty, whispering]'
};
const POR_VOZ = { V: '[cold, clinical]', T: '[frightened, young]', C: '[sorrowful]', O: '[nervous, old man]', P: '[cold, dismissive]' };
const TEXTO_V3 = { narr2: '[shouting desperately] Annah! [pause] [voice breaking, desperate] Filha, cadê você? [shouting] É o pai!' };
for (const n of [0, 1, 2, 3, 4]) DIRECAO['fita10_' + n] = '[exhausted, slow, slurred]';

/* ---------- lista de trabalhos ---------- */
const jobs = [];
ctx.INTRO_LINES.forEach((t, i) => jobs.push({ g: 'narracao', nome: 'narr' + i, voz: 'felipe', t, proc: 'narr' }));
ctx.PROLOGO.filter(p => p[0] === 'fala').forEach(p => jobs.push({ g: 'narracao', nome: p[1], voz: FALA_PRO[p[2]], t: p[3], proc: 'narr' }));
ctx.RADIO_LINES.forEach((t, i) => jobs.push({ g: 'altofalante', nome: 'radio' + i, voz: 'annah', t, proc: 'voz' }));
for (const n in ctx.TAPEDATA) ctx.TAPEDATA[n].lines.forEach(([w, t], i) => jobs.push({ g: 'fitas', nome: `fita${n}_${i}`, voz: w, t, proc: 'fita', fita: n }));
SOLTAS.forEach(([nome, g, voz, t]) => jobs.push({ g, nome, voz, t, proc: 'voz' }));
for (const [k, [, voz, dir, t]] of Object.entries(ctx.FINAL_FALAS)) jobs.push({ g: 'narracao', grupo: 'final', nome: 'fin_' + k, voz, t, dir, proc: voz === 'felipe' ? 'narr' : 'policia' });
const lista = jobs.filter(j => !GRUPO || j.g === GRUPO || j.grupo === GRUPO);
if (LISTAR) { for (const j of lista) console.log(j.g.padEnd(12), j.nome.padEnd(14), j.voz.padEnd(7), j.t); console.log(lista.length, 'falas ·', lista.reduce((a, j) => a + j.t.length, 0), 'caracteres'); process.exit(0); }
if (!KEY && !arg('sem-gravar')) { console.error('Defina a chave na variável XI (ela não é salva em lugar nenhum).'); process.exit(1); }

/* ---------- ElevenLabs ---------- */
async function api(url, body, out) {
  for (let tent = 0; tent < 4; tent++) {
    const r = await fetch('https://api.elevenlabs.io' + url, { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', accept: 'audio/mpeg' }, body: JSON.stringify(body) });
    if (r.ok) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); return; }
    const txt = await r.text(); if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 3000 * (tent + 1))); continue; }
    throw new Error(r.status + ' ' + txt.slice(0, 300));
  }
  throw new Error('falhou depois de 4 tentativas: ' + url);
}
const MODELO = arg('modelo') || 'eleven_v4', EXPRESSIVO = /^eleven_v[34]/.test(MODELO);
const tts = (j, out) => {
  const v = ELENCO[j.voz];
  if (!EXPRESSIVO) return api(`/v1/text-to-speech/${v.id}?output_format=mp3_44100_128`, { text: j.t, model_id: MODELO, voice_settings: { stability: v.s[0], similarity_boost: v.s[1], style: v.s[2], use_speaker_boost: true } }, out);
  const texto = TEXTO_V3[j.nome] || ((j.dir || DIRECAO[j.nome] || POR_VOZ[j.voz] || '') + ' ' + j.t).trim();
  return api(`/v1/text-to-speech/${v.id}?output_format=mp3_44100_128`, { text: texto, model_id: MODELO, language_code: 'pt', voice_settings: { stability: ['radio', 'V', 'P', 'pol3'].includes(j.voz) ? 0.5 : 0.0, similarity_boost: 0.8 } }, out);
};
const efeito = (texto, out) => api('/v1/sound-generation', { text: texto, duration_seconds: 22, prompt_influence: 0.45 }, out);

/* ---------- tratamento (ffmpeg) ---------- */
const ff = a => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' });
const LIMPA = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse';
function processar(j, raw) {
  const out = path.join(JOGO, j.g, j.nome + '.mp3');
  if (j.proc === 'narr') ff(['-i', raw, '-af', `${LIMPA},acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150,loudnorm=I=-16:TP=-1.5`, '-ac', '1', '-ar', '44100', '-b:a', '64k', out]);
  else if (j.proc === 'policia') ff(['-i', raw, '-af', `${LIMPA},highpass=f=380,lowpass=f=3000,acompressor=threshold=-28dB:ratio=6:attack=3:release=80,acrusher=bits=10:mix=0.22,loudnorm=I=-15:TP=-1.5`, '-ac', '1', '-ar', '44100', '-b:a', '64k', out]);
  else if (j.proc === 'voz') ff(['-i', raw, '-af', `${LIMPA},loudnorm=I=-16:TP=-1.5`, '-ac', '1', '-ar', '44100', '-b:a', '64k', out]);
  else {
    // fita: microfone barato dos anos 80 (banda estreita, compressão, sala pequena) + ambiente da gravação por baixo
    const amb = path.join(RAW, 'ambiente', `fita${j.fita}.mp3`);
    const voz = `${LIMPA},highpass=f=120,lowpass=f=6200,acompressor=threshold=-24dB:ratio=3.5:attack=6:release=140,aecho=0.85:0.45:23|47:0.2|0.1,loudnorm=I=-17:TP=-2,apad=pad_dur=0.35`;
    if (fs.existsSync(amb)) ff(['-i', raw, '-stream_loop', '-1', '-i', amb, '-filter_complex', `[0:a]${voz}[v];[1:a]highpass=f=80,lowpass=f=5000,volume=0.16[b];[v][b]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,afade=t=in:d=0.08`, '-ac', '1', '-ar', '44100', '-b:a', '80k', out]);
    else ff(['-i', raw, '-af', voz, '-ac', '1', '-ar', '44100', '-b:a', '80k', out]);
  }
  return out;
}

(async () => {
  let feitos = 0, pulados = 0;
  if ((!GRUPO || GRUPO === 'fitas') && !arg('sem-gravar')) for (const n in AMBIENTE) {
    const a = path.join(RAW, 'ambiente', `fita${n}.mp3`); if (fs.existsSync(a) && !REFAZER) continue;
    process.stdout.write(`ambiente fita ${n}… `); await efeito(AMBIENTE[n], a); console.log('ok');
  }
  if ((!GRUPO || GRUPO === 'final') && !arg('sem-gravar')) for (const [k, txt] of Object.entries(ctx.FINAL_SFX)) {
    const a = path.join(RAW, 'efeitos', k + '.mp3'); if (!fs.existsSync(a) || REFAZER) { process.stdout.write(`${k}… `); await efeito(txt, a); console.log('ok'); feitos++; }
    ff(['-i', a, '-af', 'loudnorm=I=-18:TP=-1.5', '-ac', '2', '-ar', '44100', '-b:a', '96k', path.join(JOGO, 'terror', k + '.mp3')]);
  }
  for (const j of lista) {
    const raw = path.join(RAW, j.g, j.nome + '.mp3');
    if (!fs.existsSync(raw) && arg('sem-gravar')) { pulados++; continue; }
    if (!fs.existsSync(raw) || REFAZER) { process.stdout.write(`${j.nome} (${j.voz})… `); await tts(j, raw); feitos++; console.log('ok'); } else pulados++;
    processar(j, raw);
  }
  console.log(`pronto: ${feitos} gravadas, ${pulados} já existiam. Rode o build para embutir no index.html.`);
})().catch(e => { console.error('ERRO:', e.message); process.exit(1); });
