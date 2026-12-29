/* Cordas 3D — regras musicais puras (sem DOM): cordas soltas, posição do
   dedo, oitava confortável para iniciante e arcadas do modelo de W.
   Compartilhado entre o aplicativo, o PDF e tools/auditoria.mjs.
   A função bowing é exatamente a do modelo encaminhado por ela: direção do
   arco, notas curtas com meio arco continuando de onde parou, respiro no
   início do compasso e legato nas ligaduras (s0/s1). */
(function (G) {
  'use strict';
  const INS = {
    violino:    { n: 'VIOLINO',    label: 'Violino',    open: [55, 62, 69, 76], max: 91, comfort: 84, col: [.36, .09, .018],  w: 1,    d: .8,  names: ['Sol', 'Ré', 'Lá', 'Mi'], clef: 'sol' },
    viola:      { n: 'VIOLA',      label: 'Viola',      open: [48, 55, 62, 69], max: 84, comfort: 77, col: [.30, .12, .035],  w: 1.07, d: 1,   names: ['Dó', 'Sol', 'Ré', 'Lá'], clef: 'do' },
    violoncelo: { n: 'VIOLONCELO', label: 'Violoncelo', open: [36, 43, 50, 57], max: 76, comfort: 65, col: [.24, .055, .02],  w: 1.1,  d: 1.9, names: ['Dó', 'Sol', 'Ré', 'Lá'], clef: 'fa' }
  };
  const VOICES = { soprano: 'S', contralto: 'A', tenor: 'T', baixo: 'B' };
  /* Oitava base por instrumento/voz, como no modelo dela. */
  const BASE = {
    violino:    { soprano: 0,   contralto: 0,   tenor: 12, baixo: 12 },
    viola:      { soprano: -12, contralto: 0,   tenor: 0,  baixo: 12 },
    violoncelo: { soprano: -12, contralto: -12, tenor: 0,  baixo: 0 }
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* Altura soada -> corda (i), semitons acima da corda solta (s) e dedo (f).
     Exatamente a tabela do modelo: 1ª posição até 7 semitons, depois o dedo
     segue o padrão das posições seguintes; violoncelo com sua tabela. */
  function place(w, ins, flat) {
    const o = INS[ins].open; let i = 3; while (i > 0 && w < o[i]) i--;
    const s = Math.max(0, w - o[i]);
    const tab = ins == 'violoncelo' ? [0, 1, 1, 2, 3, 4, 4, 4] : flat ? [0, 1, 2, 2, 3, 3, 4, 4] : [0, 1, 1, 2, 2, 3, 3, 4];
    return { i, s, f: s <= 7 ? tab[s] : [1, 1, 2, 2, 3, 3, 4][(s - 8) % 7] };
  }

  /* Oitava de execução: parte da oitava base do modelo e ajusta de 12 em 12
     para a faixa inteira caber entre a corda mais grave solta e o teto
     confortável do iniciante (3ª posição na corda aguda). Se a extensão da
     voz for larga demais para uma oitava só, as notas extremas dobram de
     oitava uma a uma (foldNote), com registro — nunca corte/clamp. */
  function chooseOctave(pitches, ins, transpose, voice) {
    const I = INS[ins], tr = transpose || 0;
    let oct = BASE[ins][voice] || 0;
    const lo = Math.min(...pitches) + tr, hi = Math.max(...pitches) + tr;
    while (lo + oct < I.open[0]) oct += 12;
    while (hi + oct > I.comfort && lo + oct - 12 >= I.open[0]) oct -= 12;
    let out = 0;
    for (const p of pitches) if (foldNote(p + tr + oct, ins) !== p + tr + oct) out++;
    return { shift: oct, out };
  }
  function foldNote(w, ins) {
    const I = INS[ins]; let f = w;
    while (f < I.open[0]) f += 12;
    while (f > I.comfort) f -= 12;
    return f;
  }

  const PT = ['Dó', 'Dó♯', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Si♭', 'Si'];
  function noteName(w, flat) {
    const n = PT[((w % 12) + 12) % 12];
    return flat ? ({ 'Dó♯': 'Ré♭', 'Fá♯': 'Sol♭', 'Sol♯': 'Lá♭' })[n] || n : n;
  }
  /* Armadura ao transpor o tom (instrumentos de corda não transõem). */
  function fifthsFor(concertFifths, transpose) {
    let f = concertFifths + [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5][(((transpose || 0) % 12) + 12) % 12];
    while (f > 6) f -= 12;
    while (f < -6) f += 12;
    return f;
  }

  /* Arcadas — exatamente como no modelo de W.
     short notes use half the bow and carry on from where it stopped */
  function bowing(notes, bars, pickup) {
    let p = pickup ? .6 : 0, d = pickup ? -1 : 1, slur = false, prev = null, bi = 0;
    for (const n of notes) {
      let down = false; while (bi < bars.length && bars[bi] <= n.t + .001) { down = true; bi++ }
      const breath = prev && n.t - prev.e > .12; if (!slur) { if (prev) d = -d; if (down && breath) d = 1 }
      const amt = slur || n.s0 ? .3 : n.beats < .75 ? .35 : n.beats < 1.5 ? .5 : n.beats < 2 ? .7 : .95;
      if (!slur && ((d > 0 && p > 1 - amt * .6) || (d < 0 && p < amt * .6))) d = -d;
      n.dir = d; n.slurred = slur; n.p0 = p; p = clamp(p + d * amt, 0, 1); n.p1 = p; if (n.s0) slur = true; if (n.s1) slur = false; prev = n;
    }
  }

  G.CordasMusic = { INS, VOICES, BASE, place, chooseOctave, foldNote, noteName, fifthsFor, bowing };
})(typeof window !== 'undefined' ? window : globalThis);
