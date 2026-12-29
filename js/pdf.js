/* Cordas 3D CCB — PDF da partitura, gerado no próprio navegador, sem
   biblioteca externa: PDF vetorial A4 com a pauta da voz e do instrumento
   escolhidos (clave de Sol no violino, Dó na viola, Fá no violoncelo),
   armadura, DIAGRAMA DO ESPELHO sob cada nota (mesma tabela place() de
   js/music.js que anima o 3D, em preto e branco como o PDF do Sax):
   pensado para o leigo VER onde o dedo vai — 4 cordas nomeadas, bolinha
   preta grande com o número do dedo dentro (círculo vazado com 0 = corda
   solta) e, embaixo, a leitura em palavras ("corda Ré / dedo 2").
   Arcada sobre a nota, nome da nota e letra. Sem trava por enquanto — o
   Pro/preço deste aplicativo ainda não foi aprovado; a estrutura permite
   travar depois igual ao Sax. Limites honestos: notação simples (sem
   ligaduras de frase desenhadas, hastes sem feixe), uma voz por vez. */
(function () {
  'use strict';
  const PT = ['Dó', 'Dó#', 'Ré', 'Mib', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Sib', 'Si'];
  const STEPS = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5, 6, 6], STEPS_F = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
  const INSNAME = { violino: 'violino', viola: 'viola', violoncelo: 'violoncelo' };
  /* passo diatônico da linha de baixo da pauta por clave:
     Sol: Mi4=30 · Dó (alto): Fá3=24 · Fá: Sol2=18 */
  const BASESTEP = { sol: 30, do: 24, fa: 18 };

  function win(s) {
    return String(s || '')
      .replace(/♯/g, '#').replace(/♭/g, 'b').replace(/♮/g, '')
      .replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
      .replace(/…/g, '...').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
  }
  const esc = s => win(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  function textW(s, size, bold) {
    let w = 0;
    for (const ch of win(s)) {
      if ('ilj.,:;!|\' '.includes(ch)) w += 278;
      else if ('mwMW'.includes(ch)) w += 889;
      else if (ch >= 'A' && ch <= 'Z') w += 667;
      else if (ch >= '0' && ch <= '9') w += 556;
      else w += 500;
    }
    return w * size / 1000 * (bold ? 1.04 : 1);
  }

  function generate(song, meta) {
    const PW = 595, PH = 842, MX = 42, CW = PW - MX * 2;
    const ins = song.ins || song.sax || 'violino';
    const I = CordasMusic.INS[ins], clefKind = I.clef, baseStep = BASESTEP[clefKind];
    const flat = song.fifths < 0, sig = Math.abs(song.fifths);
    const altered = (flat ? [6, 2, 5, 1, 4, 0, 3] : [3, 0, 4, 1, 5, 2, 6]).slice(0, sig);
    const noteName = w => {
      let n = PT[((w % 12) + 12) % 12];
      if (flat) n = ({ 'Dó#': 'Réb', 'Fá#': 'Solb', 'Sol#': 'Láb' })[n] || n;
      return n;
    };
    const barBeats = song.barBeats && song.barBeats.length > 1
      ? song.barBeats : [0, Math.max(4, ...song.notes.map(n => (n.q || 0) + n.beats))];
    const measures = [];
    for (let i = 0; i < barBeats.length - 1; i++) {
      const from = barBeats[i], to = barBeats[i + 1];
      if (to - from < 0.01) continue;
      measures.push({ from, beats: to - from, notes: song.notes.filter(n => (n.q || 0) >= from - 1e-6 && (n.q || 0) < to - 1e-6) });
    }
    if (!measures.length) measures.push({ from: 0, beats: 4, notes: song.notes });

    /* Compasso muito denso (mais de 9 notas) é partido em trechos que
       cabem num sistema sem apertar os diagramas; a barra de compasso só
       aparece no fim de verdade do compasso. */
    const segments = [];
    for (const m of measures) {
      if (m.notes.length <= 9) { segments.push({ ...m, endBar: true }); continue; }
      for (let i = 0; i < m.notes.length; i += 9) {
        const chunk = m.notes.slice(i, i + 9);
        const from = i === 0 ? m.from : (chunk[0].q || 0);
        const to = i + 9 < m.notes.length ? (m.notes[i + 9].q || 0) : m.from + m.beats;
        segments.push({ from, beats: Math.max(0.5, to - from), notes: chunk, endBar: i + 9 >= m.notes.length });
      }
    }

    const HEAD = 34 + sig * 8;
    const systems = []; let cur = [], curW = 0;
    for (const m of segments) {
      const w = Math.max(64, m.beats * 30, m.notes.length * 46);
      if (cur.length && HEAD + curW + w > CW) { systems.push(cur); cur = []; curW = 0; }
      cur.push({ ...m, w }); curW += w;
    }
    if (cur.length) systems.push(cur);

    const GAP = 7, STAFF = GAP * 4, SYS_H = 178;
    const pages = [[]]; let y = PH - 262;
    const newPage = () => { pages.push([]); y = PH - 64; };

    const line = (c, x1, y1, x2, y2, w) => c.push(`${w || 0.7} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S`);
    const text = (c, s, x, yy, size, bold, align, white) => {
      const w = textW(s, size, bold);
      const tx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      c.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${white ? '1 1 1' : '0 0 0'} rg ${tx.toFixed(1)} ${yy.toFixed(1)} Td (${esc(s)}) Tj ET`);
    };
    function circle(c, cx, cy, r, fill) {
      const k = 0.5523 * r;
      c.push(`${(cx - r).toFixed(1)} ${cy.toFixed(1)} m ` +
        `${(cx - r).toFixed(1)} ${(cy + k).toFixed(1)} ${(cx - k).toFixed(1)} ${(cy + r).toFixed(1)} ${cx.toFixed(1)} ${(cy + r).toFixed(1)} c ` +
        `${(cx + k).toFixed(1)} ${(cy + r).toFixed(1)} ${(cx + r).toFixed(1)} ${(cy + k).toFixed(1)} ${(cx + r).toFixed(1)} ${cy.toFixed(1)} c ` +
        `${(cx + r).toFixed(1)} ${(cy - k).toFixed(1)} ${(cx + k).toFixed(1)} ${(cy - r).toFixed(1)} ${cx.toFixed(1)} ${(cy - r).toFixed(1)} c ` +
        `${(cx - k).toFixed(1)} ${(cy - r).toFixed(1)} ${(cx - r).toFixed(1)} ${(cy - k).toFixed(1)} ${(cx - r).toFixed(1)} ${cy.toFixed(1)} c ` +
        (fill ? 'f' : 'S'));
    }
    function clefG(c, x, bottom) {
      const s = GAP / 8, X = v => (x + v * s).toFixed(1), Y = v => (bottom + GAP + v * s).toFixed(1);
      c.push('1.3 w 0 0 0 RG',
        `${X(1)} ${Y(-14)} m ${X(-8)} ${Y(-14)} ${X(-12)} ${Y(-6)} ${X(-10)} ${Y(1)} c ` +
        `${X(-8)} ${Y(9)} ${X(8)} ${Y(10)} ${X(11)} ${Y(1)} c ${X(13)} ${Y(-8)} ${X(0)} ${Y(-11)} ${X(-4)} ${Y(-5)} c ` +
        `${X(-7)} ${Y(1)} ${X(-2)} ${Y(5)} ${X(3)} ${Y(4)} c S`,
        `${X(1)} ${Y(-14)} m ${X(13)} ${Y(-14)} ${X(20)} ${Y(-1)} ${X(9)} ${Y(8)} c ` +
        `${X(-4)} ${Y(18)} ${X(-6)} ${Y(24)} ${X(2)} ${Y(30)} c ${X(8)} ${Y(36)} ${X(-6)} ${Y(36)} ${X(-3)} ${Y(24)} c ` +
        `${X(7)} ${Y(-24)} l ${X(9)} ${Y(-34)} ${X(-8)} ${Y(-34)} ${X(-8)} ${Y(-27)} c S`);
    }
    function clefC(c, x, bottom) {
      /* clave de Dó: barra dupla + dois arcos apontando a linha do meio */
      const mid = bottom + 2 * GAP;
      c.push('0 0 0 rg', `${(x - 9).toFixed(1)} ${bottom.toFixed(1)} ${(3.4).toFixed(1)} ${STAFF.toFixed(1)} re f`,
        `${(x - 4).toFixed(1)} ${bottom.toFixed(1)} 1.2 ${STAFF.toFixed(1)} re f`);
      for (const d of [-1, 1]) {
        c.push('1.6 w 0 0 0 RG',
          `${(x - 2).toFixed(1)} ${mid.toFixed(1)} m ${(x + 8).toFixed(1)} ${(mid + d * 12).toFixed(1)} ` +
          `${(x + 12).toFixed(1)} ${(mid + d * 13).toFixed(1)} ${(x + 13).toFixed(1)} ${(mid + d * 7).toFixed(1)} c S`);
      }
      c.push('0 0 0 rg', `${(x - 1).toFixed(1)} ${(mid - 1.6).toFixed(1)} 3.2 3.2 re f`);
    }
    function clefF(c, x, bottom) {
      /* clave de Fá: ponto na 4ª linha, curva e dois pontos */
      const fy = bottom + 3 * GAP;
      c.push('0 0 0 rg', `${(x - 2.6).toFixed(1)} ${(fy - 2.6).toFixed(1)} 5.2 5.2 re f`);
      c.push('1.8 w 0 0 0 RG',
        `${(x - 1).toFixed(1)} ${(fy + 9).toFixed(1)} m ${(x + 12).toFixed(1)} ${(fy + 10).toFixed(1)} ` +
        `${(x + 16).toFixed(1)} ${(fy + 2).toFixed(1)} ${(x + 13).toFixed(1)} ${(fy - 8).toFixed(1)} c ` +
        `${(x + 10).toFixed(1)} ${(fy - 18).toFixed(1)} ${(x + 2).toFixed(1)} ${(fy - 24).toFixed(1)} ${(x - 6).toFixed(1)} ${(fy - 28).toFixed(1)} c S`);
      c.push('0 0 0 rg',
        `${(x + 19).toFixed(1)} ${(fy + GAP / 2 - 1.7).toFixed(1)} 3.4 3.4 re f`,
        `${(x + 19).toFixed(1)} ${(fy - GAP / 2 - 1.7).toFixed(1)} 3.4 3.4 re f`);
    }
    function noteHead(c, x, yy, hollow) {
      const rx = 4.6, ry = 3.4, k = 0.5523;
      c.push(`${(x - rx).toFixed(1)} ${yy.toFixed(1)} m ` +
        `${(x - rx).toFixed(1)} ${(yy + ry * k).toFixed(1)} ${(x - rx * k).toFixed(1)} ${(yy + ry).toFixed(1)} ${x.toFixed(1)} ${(yy + ry).toFixed(1)} c ` +
        `${(x + rx * k).toFixed(1)} ${(yy + ry).toFixed(1)} ${(x + rx).toFixed(1)} ${(yy + ry * k).toFixed(1)} ${(x + rx).toFixed(1)} ${yy.toFixed(1)} c ` +
        `${(x + rx).toFixed(1)} ${(yy - ry * k).toFixed(1)} ${(x + rx * k).toFixed(1)} ${(yy - ry).toFixed(1)} ${x.toFixed(1)} ${(yy - ry).toFixed(1)} c ` +
        `${(x - rx * k).toFixed(1)} ${(yy - ry).toFixed(1)} ${(x - rx).toFixed(1)} ${(yy - ry * k).toFixed(1)} ${(x - rx).toFixed(1)} ${yy.toFixed(1)} c ` +
        (hollow ? '1.1 w S' : 'f'));
    }
    /* Diagrama do espelho, preto e branco e grande (38×56 pt na escala 1):
       4 cordas verticais nomeadas (grave à esquerda, aguda à direita),
       pestana grossa no topo, linhas claras de posição e a bolinha onde o
       dedo aperta — preta, com o número do dedo em branco dentro; corda
       solta é círculo vazado com 0 junto à pestana. A altura da bolinha é
       proporcional à distância da pestana (s semitons, escala física da
       corda), então dá para comparar uma nota com a seguinte. */
    const STR_X = [-13.5, -4.5, 4.5, 13.5];
    const fingerY = (nutY, s, sc) =>
      nutY - (6 + 32 * (1 - Math.pow(2, -Math.min(s, 9) / 12)) / (1 - Math.pow(2, -8 / 12))) * sc;
    function fingerboard(c, px, top, pl, sc) {
      const nutY = top - 11 * sc, botY = top - 56 * sc, half = 17.5 * sc;
      for (let i = 0; i < 4; i++) { /* nome cabe na largura da corda, sem encostar no vizinho */
        const size = Math.min(6.4, 8.6 / (textW(I.names[i], 10, true) / 10)) * sc;
        text(c, I.names[i], px + STR_X[i] * sc, top - 6 * sc, size, true, 'center');
      }
      c.push('0 0 0 RG 0.94 0.94 0.94 rg 0.8 w ' +
        `${(px - half).toFixed(1)} ${botY.toFixed(1)} ${(2 * half).toFixed(1)} ${(nutY - botY).toFixed(1)} re B`);
      for (let s = 1; s <= 7; s++) { /* marcações de posição */
        const yy = fingerY(nutY, s, sc);
        c.push(`0.78 0.78 0.78 RG 0.5 w ${(px - half + 1.5 * sc).toFixed(1)} ${yy.toFixed(1)} m ` +
          `${(px + half - 1.5 * sc).toFixed(1)} ${yy.toFixed(1)} l S`);
      }
      c.push('0 0 0 RG 0 0 0 rg');
      for (let i = 0; i < 4; i++)
        line(c, px + STR_X[i] * sc, nutY, px + STR_X[i] * sc, botY, (1.15 - i * 0.2) * sc);
      line(c, px - half, nutY, px + half, nutY, 2.4 * sc);   /* pestana */
      line(c, px - half, botY, px + half, botY, 1 * sc);     /* fim do espelho */
      const bx = px + STR_X[pl.i] * sc, by = fingerY(nutY, pl.s, sc), r = 6.3 * sc;
      if (pl.f === 0) {
        c.push('1 1 1 rg');
        circle(c, bx, by, r, true); /* fundo branco: a pestana não atravessa o 0 */
        c.push(`0 0 0 RG ${(1.5 * sc).toFixed(2)} w`);
        circle(c, bx, by, r, false);
        text(c, '0', bx, by - 3 * sc, 8.5 * sc, true, 'center');
      } else {
        c.push('0 0 0 rg 0 0 0 RG');
        circle(c, bx, by, r, true);
        text(c, String(pl.f), bx, by - 3 * sc, 8.5 * sc, true, 'center', true);
      }
      c.push('0 0 0 RG 0 0 0 rg');
    }
    /* sob cada nota: o diagrama e, embaixo, a leitura em palavras */
    function fingering(c, px, top, n) {
      const pl = CordasMusic.place(n.w, ins, flat);
      fingerboard(c, px, top, pl, 1);
      text(c, 'corda ' + I.names[pl.i], px, top - 67, 8, true, 'center');
      text(c, pl.f === 0 ? 'solta' : 'dedo ' + pl.f, px, top - 78, 8, true, 'center');
      return pl;
    }
    function bowingMark(c, px, yy, dir) {
      c.push('1.1 w 0 0 0 RG');
      if (dir > 0) { /* arco para baixo: ⊓ */
        c.push(`${(px - 5).toFixed(1)} ${(yy - 5).toFixed(1)} m ${(px - 5).toFixed(1)} ${(yy + 4).toFixed(1)} l ` +
          `${(px + 5).toFixed(1)} ${(yy + 4).toFixed(1)} l ${(px + 5).toFixed(1)} ${(yy - 5).toFixed(1)} l S`);
      } else {       /* arco para cima: ∨ */
        c.push(`${(px - 5).toFixed(1)} ${(yy + 4).toFixed(1)} m ${px.toFixed(1)} ${(yy - 5).toFixed(1)} l ` +
          `${(px + 5).toFixed(1)} ${(yy + 4).toFixed(1)} l S`);
      }
    }

    for (const sys of systems) {
      if (y < 216) newPage(); /* letra do sistema acima do rodapé */
      const c = pages[pages.length - 1];
      const bottom = y - STAFF - 22;
      const stepY = st => bottom + (st - baseStep) * GAP / 2;
      const scale = (CW - HEAD) / Math.max(1, sys.reduce((s, m) => s + m.w, 0));
      c.push('0 0 0 RG 0 0 0 rg');
      for (let l = 0; l < 5; l++) line(c, MX, bottom + l * GAP, MX + CW, bottom + l * GAP, 0.6);
      line(c, MX, bottom, MX, bottom + STAFF, 1.1);
      if (clefKind === 'sol') clefG(c, MX + 13, bottom);
      else if (clefKind === 'do') clefC(c, MX + 13, bottom);
      else clefF(c, MX + 10, bottom);
      /* armadura: passos diatônicos dos acidentes por clave */
      const orderG = flat ? [34, 37, 33, 36, 32, 35, 31] : [38, 35, 39, 36, 33, 37, 34];
      const order = orderG.map(s => s + (clefKind === 'do' ? -7 : clefKind === 'fa' ? -14 : 0));
      for (let s = 0; s < sig; s++)
        text(c, flat ? 'b' : '#', MX + 27 + s * 8, stepY(order[s]) - 3.5, 11, false, 'center');
      let x = MX + HEAD;
      for (const m of sys) {
        const mw = m.w * scale, x0 = x + 22, x1 = x + mw - 22;
        /* centros das notas: pelo ritmo, mas nunca a menos de 44 pt um do
           outro (o diagrama tem 38 pt de largura) nem fora do compasso */
        const pxs = m.notes.map(n => {
          const frac = m.beats ? ((n.q || 0) - m.from) / m.beats : 0;
          return m.notes.length === 1 ? (x0 + x1) / 2 : x0 + frac * Math.max(8, x1 - x0);
        });
        for (let i = 1; i < pxs.length; i++) pxs[i] = Math.max(pxs[i], pxs[i - 1] + 44);
        for (let i = pxs.length - 1; i >= 0; i--)
          pxs[i] = Math.min(pxs[i], i === pxs.length - 1 ? x1 : pxs[i + 1] - 44);
        m.notes.forEach((n, ni) => {
          const px = pxs[ni];
          const table = flat ? STEPS_F : STEPS, letter = table[((n.w % 12) + 12) % 12];
          const step = Math.floor(n.w / 12 - 1) * 7 + letter, py = stepY(step);
          for (let st = baseStep - 2; st >= step; st -= 2) line(c, px - 7, stepY(st), px + 7, stepY(st), 0.7);
          for (let st = baseStep + 10; st <= step; st += 2) line(c, px - 7, stepY(st), px + 7, stepY(st), 0.7);
          const natural = [0, 2, 4, 5, 7, 9, 11][letter];
          const alt = ((((n.w % 12) + 12) % 12) - natural + 18) % 12 - 6;
          const keyAlt = altered.includes(letter) ? (flat ? -1 : 1) : 0;
          if (alt !== keyAlt) text(c, alt > 0 ? '#' : alt < 0 ? 'b' : 'n', px - 10, py - 3.5, 10, false, 'center');
          noteHead(c, px, py, n.beats >= 1.9);
          const up = step < baseStep + 4, sx = up ? px + 4.3 : px - 4.3;
          const ey = up ? py + 24 : Math.max(py - 24, bottom - 4); /* haste não invade o diagrama */
          line(c, sx, py, sx, ey, 0.9);
          const flags = n.beats < 0.3 ? 2 : n.beats < 0.8 ? 1 : 0;
          for (let f = 0; f < flags; f++) {
            const fy = ey + (up ? -f * 6 : f * 6);
            c.push(`0.9 w ${sx.toFixed(1)} ${fy.toFixed(1)} m ${(sx + 7).toFixed(1)} ${(fy + (up ? -3 : 3)).toFixed(1)} ${(sx + 6).toFixed(1)} ${(fy + (up ? -10 : 10)).toFixed(1)} ${(sx + 1).toFixed(1)} ${(fy + (up ? -13 : 13)).toFixed(1)} c S`);
          }
          if ([0.75, 1.5, 3].some(d => Math.abs(n.beats - d) < 0.05))
            c.push(`${(px + 8.5).toFixed(1)} ${(py + 2).toFixed(1)} m ${(px + 10.2).toFixed(1)} ${(py + 2).toFixed(1)} l 1.7 w S`);
          if (!n.slurred && n.dir) bowingMark(c, px, bottom + STAFF + 13, n.dir);
          fingering(c, px, bottom - 9, n);
          text(c, noteName(n.w), px, bottom - 101, 8, true, 'center');
          if (n.lyr) text(c, n.lyr, px, bottom - 113, 7.5, false, 'center');
        });
        x += mw;
        if (m.endBar) line(c, x, bottom, x, bottom + STAFF, 0.8);
      }
      y -= SYS_H;
    }
    const head = [];
    text(head, meta.title || 'Sem título', PW / 2, PH - 52, 19, true, 'center');
    const sub = [meta.credit, 'Partitura para ' + INSNAME[ins] + ' - voz ' + song.voice]
      .filter(Boolean).join('  ·  ');
    text(head, sub, PW / 2, PH - 70, 10.5, false, 'center');
    /* legenda grande da digitação e das arcadas (1ª página), com dois
       diagramas de exemplo no mesmo desenho usado sob as notas */
    const lx = MX, ly = PH - 94;
    text(head, 'Como ler a digitação (embaixo de cada nota):', lx, ly, 11, true, 'left');
    const exTop = ly - 12, exScale = 1.35;
    fingerboard(head, lx + 30, exTop, { i: 2, s: 4, f: 2 }, exScale);
    fingerboard(head, lx + 92, exTop, { i: 1, s: 0, f: 0 }, exScale);
    text(head, 'dedo apertado', lx + 30, exTop - 56 * exScale - 12, 8, true, 'center');
    text(head, 'corda solta', lx + 92, exTop - 56 * exScale - 12, 8, true, 'center');
    const tx = lx + 132;
    text(head, 'Bolinha preta: aperte a corda bem ali. O número dentro é o dedo', tx, ly - 24, 9.5, false, 'left');
    text(head, '(1 = indicador, 2 = médio, 3 = anelar, 4 = mindinho).', tx, ly - 38, 9.5, false, 'left');
    text(head, 'Círculo com 0: corda solta, não aperte nada.', tx, ly - 54, 9.5, false, 'left');
    text(head, 'Cordas do ' + INSNAME[ins] + ', da grave para a aguda: ' + I.names.join(' - '), tx, ly - 70, 9.5, false, 'left');
    text(head, '(os nomes estão escritos em cima de cada desenho).', tx, ly - 84, 9.5, false, 'left');
    text(head, 'Embaixo de cada desenho vem escrito, por exemplo:', tx, ly - 100, 9.5, false, 'left');
    text(head, '"corda ' + I.names[2] + ' / dedo 2".', tx, ly - 114, 9.5, true, 'left');
    bowingMark(head, lx + 6, ly - 130, 1);
    text(head, '= arco para baixo (talão para a ponta)', lx + 16, ly - 133, 9.5, false, 'left');
    bowingMark(head, lx + 262, ly - 130, -1);
    text(head, '= arco para cima (ponta para o talão)', lx + 272, ly - 133, 9.5, false, 'left');
    text(head, 'Nota sem sinal de arco: continua na mesma arcada (legato).', lx, ly - 148, 9.5, false, 'left');
    pages[0] = head.concat(pages[0]);
    pages.forEach((c, i) => {
      text(c, 'Cordas 3D CCB', MX, 34, 8.5, false, 'left');
      text(c, 'página ' + (i + 1) + ' de ' + pages.length, PW - MX, 34, 8.5, false, 'right');
    });

    const objs = [];
    const addObj = body => { objs.push(body); return objs.length; };
    const font1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const font2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const pageIds = [];
    for (const c of pages) {
      const stream = c.join('\n');
      const contentId = addObj('<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
      pageIds.push(addObj('<< /Type /Page /Parent PAGES /MediaBox [0 0 ' + PW + ' ' + PH + '] ' +
        '/Resources << /Font << /F1 ' + font1 + ' 0 R /F2 ' + font2 + ' 0 R >> >> /Contents ' + contentId + ' 0 R >>'));
    }
    const pagesId = addObj('<< /Type /Pages /Kids [' + pageIds.map(id => id + ' 0 R').join(' ') + '] /Count ' + pageIds.length + ' >>');
    const catalogId = addObj('<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>');
    for (const id of pageIds) objs[id - 1] = objs[id - 1].replace('PAGES', pagesId + ' 0 R');

    let pdf = '%PDF-1.4\n';
    const offsets = [];
    objs.forEach((body, i) => {
      offsets.push(pdf.length);
      pdf += (i + 1) + ' 0 obj\n' + body + '\nendobj\n';
    });
    const xref = pdf.length;
    pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    for (const off of offsets) pdf += String(off).padStart(10, '0') + ' 00000 n \n';
    pdf += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + catalogId + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xFF;
    return new Blob([bytes], { type: 'application/pdf' });
  }

  window.CordasPdf = { generate };
})();
