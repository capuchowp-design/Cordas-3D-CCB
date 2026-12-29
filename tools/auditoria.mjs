/* Auditoria musical do Cordas 3D CCB: 480 hinos × 4 vozes × 3 instrumentos.
   Confere, para cada combinação, a oitava escolhida (regra de iniciante:
   caber entre a corda mais grave solta e o teto confortável), a corda/dedo
   de cada nota, nenhuma nota cortada/clampada e o esticamento máximo das
   gravações reais por instrumento.
   Uso: node tools/auditoria.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
globalThis.window = globalThis;
for (const f of ['js/xml.js', 'js/mxl.js', 'js/music.js'])
  eval(fs.readFileSync(path.join(root, f), 'utf8'));

const { INS, VOICES, BASE, chooseOctave, foldNote, place } = globalThis.CordasMusic;
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'hinos/index.json'), 'utf8'));
const SAMPLES = {};
for (const ins of Object.keys(INS))
  SAMPLES[ins] = JSON.parse(fs.readFileSync(path.join(root, 'samples', ins, 'index.json'), 'utf8')).notas.map(n => n.midi);
const stretch = (ins, m) => Math.min(...SAMPLES[ins].map(x => Math.abs(m - x)));

const stats = {};
let combos = 0, notas = 0, fora = 0, semDedo = 0, dobradas = 0, combosDobradas = 0, ajustadas = 0;
const especiais = [];

for (const h of catalog) {
  const buf = fs.readFileSync(path.join(root, 'hinos', h.file));
  const sc = DH.mxl.parseScore(DH.xml.loadMusicXML(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)));
  const lines = DH.mxl.extractVoices(sc);
  for (const [voice, key] of Object.entries(VOICES)) {
    const ps = lines[key].map(n => n.p);
    if (!ps.length) { especiais.push(`hino ${h.n}: voz ${voice} vazia`); continue; }
    for (const ins of Object.keys(INS)) {
      combos++;
      const I = INS[ins];
      const sel = chooseOctave(ps, ins, 0, voice);
      const k = ins + '|' + voice;
      const st = stats[k] = stats[k] || { combos: 0, oct: {}, lo: 999, hi: 0, dobradas: 0, stretchMax: 0 };
      st.combos++;
      st.oct[sel.shift] = (st.oct[sel.shift] || 0) + 1;
      if (sel.shift !== BASE[ins][voice]) ajustadas++;
      let dobrou = 0;
      for (const p of ps) {
        notas++;
        const wRaw = p + sel.shift;
        const w = foldNote(wRaw, ins);
        if (w !== wRaw) { dobradas++; dobrou++; st.dobradas++; }
        if (w < I.open[0] || w > I.comfort || w > I.max) {
          fora++;
          if (especiais.length < 20) especiais.push(`hino ${h.n} ${ins}/${voice}: nota ${w} fora da faixa`);
        }
        const pl = place(w, ins, sc.fifths < 0);
        if (!pl || pl.i < 0 || pl.i > 3 || pl.f < 0 || pl.f > 4 || pl.s < 0) {
          semDedo++;
          if (especiais.length < 20) especiais.push(`hino ${h.n} ${ins}/${voice}: nota ${w} sem corda/dedo`);
        }
        st.lo = Math.min(st.lo, w); st.hi = Math.max(st.hi, w);
        st.stretchMax = Math.max(st.stretchMax, stretch(ins, w));
      }
      if (dobrou) {
        combosDobradas++;
        if (especiais.length < 20)
          especiais.push(`hino ${h.n} ${ins}/${voice}: ${dobrou} nota(s) extrema(s) dobrada(s) de oitava`);
      }
    }
  }
}

console.log(`Combinações: ${combos} (480 hinos × 4 vozes × 3 instrumentos)`);
console.log(`Notas conferidas: ${notas}`);
console.log(`Fora da faixa confortável: ${fora} · sem corda/dedo: ${semDedo}`);
console.log(`Oitava ajustada além da base do modelo: ${ajustadas} combinações`);
console.log(`Notas extremas dobradas de oitava: ${dobradas} em ${combosDobradas} combinações`);
for (const [k, st] of Object.entries(stats))
  console.log(`${k.padEnd(22)} faixa ${st.lo}–${st.hi} · oitavas ${JSON.stringify(st.oct)} · dobradas ${st.dobradas} · esticamento máx. do sample ${st.stretchMax} semitom(ns)`);
if (especiais.length) { console.log('Casos especiais:'); for (const e of especiais) console.log(' -', e); }
process.exit(fora || semDedo ? 1 : 0);
