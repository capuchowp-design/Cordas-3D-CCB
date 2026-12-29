# Cordas 3D CCB

Aplicativo de estudo e gravação de hinos para **violino, viola e violoncelo**,
com os instrumentos em 3D e o arco animado mostrando as arcadas, a digitação
nas cordas e a partitura com a letra.

Feito a partir do modelo HTML de W, mantendo exatamente o visual dela, e
completado com a mesma base do Sax 3D CCB.

## O que tem

- **480 hinos** com busca por número, título ou autor (abre no Hino 001);
  também abre MXL/MusicXML seu.
- **3 instrumentos** (violino Sol–Ré–Lá–Mi, viola e violoncelo Dó–Sol–Ré–Lá)
  e **4 vozes** (soprano, contralto, tenor, baixo), com as claves certas:
  Sol, Dó e Fá.
- **Arcadas do modelo**: direção do arco, notas curtas com meio arco
  continuando de onde parou, respiro no início do compasso e legato nas
  ligaduras — na animação, no cartão da partitura e no PDF.
- **Um verso só com coro** como padrão (do jeito de gravar) ou hino inteiro,
  com casas/finais sem pular nota e letra completa.
- **Som real** de violino, viola e violoncelo (ver `CREDITS.md`), com botão
  para baixar e usar offline; sem os sons, usa o sintetizador do modelo.
- **Regra de iniciante**: a oitava é escolhida para caber nas cordas em
  posição confortável, sem superagudo; quando ajusta, o aplicativo avisa.
- **Gravação de vídeo vertical** automática do início, salvar/compartilhar,
  com a duração real corrigida nos metadados.
- **PDF da partitura** A4 com corda + dedo sob cada nota, arcada, nome da
  nota e letra, com legenda na primeira página.
- **PWA/offline**, modo leve para celular fraco, cor de destaque, capa com
  seu @, transpor tom, andamento, acompanhamento suave e áudio próprio
  opcional.

## Como rodar

Sirva a pasta com qualquer servidor estático, por exemplo:

```sh
python3 -m http.server 8000
```

e abra `http://localhost:8000/`. Para instalar como aplicativo e usar
offline, abra pelo navegador do celular e use "Instalar aplicativo" (ou o
botão dentro do app, quando aparecer).

## Auditoria musical

```sh
node tools/auditoria.mjs
```

Confere os 480 hinos × 4 vozes × 3 instrumentos: toda nota com corda/dedo
definidos, dentro da faixa confortável, sem nota cortada.

## Licenças dos sons

Ver `CREDITS.md` e `samples/*/LICENCA.txt`.
