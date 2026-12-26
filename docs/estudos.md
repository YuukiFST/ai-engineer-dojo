# Como escrever os estudos

Os estudos de cada unidade ficam em `js/study/<unidade>.js`.
O leitor é uma pessoa curiosa que **nunca programou com IA**: ela precisa entender cada card na primeira leitura, sem pesquisar nada.
A profundidade de entrevista existe, mas fica separada, em `deeper`.
O modelo a seguir é `js/study/fundamentos.js`.

## Uma unidade

```js
export const ragStudy = {
  lessonTitles: ['Buscar antes de responder', '...'], // um por lição (4 perguntas cada, na ordem do banco), até 34 caracteres
  glossary: { 'termo em minúsculas': 'Explicação em até 32 palavras, sem usar outro termo difícil.' },
  cards: [ /* na ordem em que se aprende: do problema para a solução, do simples para o composto */ ],
};
```

## Um card ensina uma ideia

| Campo | O que é | Limite |
|---|---|---|
| `id` | único no app, `est-<unidade>-<ideia>` | |
| `title` | a ideia dita em linguagem comum ("O modelo esquece tudo entre mensagens") | 52 caracteres |
| `intro` | o que é e por que importa, com uma comparação do dia a dia; nenhum termo técnico sem explicação na mesma frase ou link de glossário | 60 palavras |
| `visual` | a figura que carrega a explicação (tabela abaixo) | |
| `body` | o que a pessoa faz com isso: consequências, exemplo concreto, lista curta | 110 palavras |
| `takeaway` | a frase para lembrar amanhã | 20 palavras |
| `check` | opcional (ao menos 3 por unidade): situação concreta com `prompt`, 2 ou 3 `options`, `correct` (índice) e `why` | |
| `deeper` | opcional: nomes técnicos, fórmulas, nuances e números que uma entrevista cobra | 150 palavras |
| `teaches` | ids das perguntas que o card prepara a pessoa para responder; cada pergunta da unidade aparece em exatamente um card | |

`intro`, `body` e `deeper` são listas de linhas: cada linha é um parágrafo ou item, `''` separa blocos.
Vale `**negrito**`, `` `código` ``, listas com `-` e `1.`, blocos entre crases triplas e `[[termo]]` ou `[[termo|outras palavras]]`, que vira uma palavra tocável com a explicação do glossário (`js/glossary-core.js` mais o `glossary` das unidades).

## Figuras (`visual`)

Toda figura leva `kind` e `caption` (o que notar, e "valores ilustrativos" quando os números forem inventados).
`tone` é `accent`, `primary`, `good`, `bad`, `warn` ou `neutral`.
A cor nunca é a única pista: diga também em palavras.

| `kind` | Quando usar | Dados |
|---|---|---|
| `chat` | mostrar o que se envia e o que volta | `messages: [{ role: 'system'\|'user'\|'model'\|'tool', text, note?, tone? }]`; `text` pode ser lista de linhas |
| `compare` | certo e errado, antes e depois, A ou B | `columns: [{ title, tone?, lines: [] }]` (2 ou 3) |
| `bars` | comparar quantidades | `items: [{ label, value, display?, tone? }], max?` |
| `stack` | partes que ocupam um todo | `parts: [{ label, size, tone?, note? }], capacity?` |
| `timeline` | etapas em ordem | `items: [{ title, text, tone? }]` |
| `grid` | cruzar duas dimensões; `heat` de 0 a 1 pinta mapa de calor | `corner?, columns: [], rows: [{ label, cells: [texto \| { text, tone?, heat? }] }]` (até 4 colunas curtas) |
| `tokens` | mostrar texto cortado em peças | `rows: [{ label?, items: [{ text, id? }] }]` |
| `diagram` | partes ligadas por setas | abaixo |
| `lab` | a pessoa mexe e vê o efeito | `lab: 'nome'` |

### Diagramas

`{ alt, width: 320, height, boxes: [{ id, x, y, w, h, label, tone? }], arrows?: [{ from, to, label?, dashed? }], groups?: [{ x, y, w, h, label }], notes?: [{ x, y, text, anchor?, tone? }], steps?: [{ show: [ids], arrows?: ['de>para'], text }] }`

A tela tem sempre 320 de largura, a de um celular: empilhe de cima para baixo ou use duas colunas.
O texto tem 14px, então uma box de 124 comporta uns 14 caracteres por linha; `\n` quebra a linha.
Deixe 56 de espaço entre boxes ligadas quando a seta tem rótulo.
`steps` conta o diagrama passo a passo, apagando o que ainda não entrou em cena: use sempre que o diagrama tiver uma ordem.
Cada passo acende as setas entre as boxes mostradas; `arrows` escolhe quais, quando só uma delas vale.
Ida e volta entre as mesmas boxes são duas setas, desenhadas lado a lado.

### Simuladores

Cada um é um arquivo em `js/views/labs/`, registrado em `labs/index.js`: `{ title, controls, draw(values) }`.
`draw` devolve `html`, montado com as funções de `js/views/figures.js`, e `reading`, uma frase que diz o que os números significam naquele ponto.
Os controles são `slider`, `choice` e `steps` (um botão que avança de 0 a `max`), documentados no topo de `labs/index.js`.
A conta é real; quando as entradas são inventadas, a legenda avisa.

## Conferir

`npm run check` valida tudo o que está acima; `node scripts/validate-study.mjs <unidade>` mostra só os erros de uma unidade.
O teste `e2e/ui-check.spec.js` abre cada card em três larguras.
