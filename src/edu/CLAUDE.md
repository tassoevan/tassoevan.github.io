# Convenções de código em `src/edu/`

- **Código TypeScript sempre em inglês**: identificadores, nomes de arquivos, chaves e valores
  de tipos e comentários (`Content`, `skills`, `thematicUnit`, `'matter-and-energy'`). Não use
  português no código.
- O português fica restrito ao que o público lê: rótulos e textos da interface (por exemplo,
  `STAGE_LABELS` e `THEMATIC_UNIT_LABELS`), dados dos conteúdos (`title`, `summary`) e o HTML.
  Siglas e códigos oficiais da BNCC (`EF`, `EM`, `EF06CI01`) são mantidos como estão.
- Classes Tailwind usando as cores do tema definidas em `src/edu/index.css` (paleta "educampo"),
  sem cores soltas.
- Links externos com `ExternalLink` (`src/components/ExternalLink.tsx`).
