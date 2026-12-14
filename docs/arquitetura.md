# Arquitetura

PWA estática em HTML, CSS e JavaScript (módulos ES), sem dependências e sem etapa de build.

| Arquivo | Papel |
| --- | --- |
| `index.html` | Casca da página; carrega `js/app.js` |
| `js/app.js` | Estado da tela e da lição (vidas, combo), eventos, atalhos de teclado, import/export |
| `js/views/*.js` | Funções puras que geram o HTML: base e navegação (`ui`), trilha (`path`), lição (`lesson`), estudo (`study`), diagramas SVG (`diagram`), diálogo de confirmação (`dialog`), demais telas (`screens`) |
| `js/lessons.js` | Divide cada trilha em unidades e lições de 4 perguntas e calcula o desbloqueio |
| `js/sound.js` | Sons de acerto, erro e fim de lição, sintetizados com Web Audio |
| `js/srs.js` | Repetição espaçada (caixas de Leitner), montagem da lição, XP e sequência |
| `js/storage.js` | Leitura, validação e gravação do progresso no `localStorage` |
| `js/rich-text.js` | Subconjunto de Markdown usado nas respostas |
| `js/questions/*.js` | Banco de perguntas e cards de estudo (`study`), um arquivo por trilha; a ordem das unidades fica em `index.js` |
| `sw.js` | Service worker network-first: conteúdo novo online, cópia em cache offline |
| `scripts/validate-questions.mjs` | Valida perguntas, cards de estudo e diagramas |
| `scripts/make-icons.ps1` | Gera os ícones a partir de `icons/logo-source.png` (System.Drawing do Windows) |

## Progresso

Uma chave no `localStorage` (`dojo-ai-engineer:v1`) guarda:

- `lessons`: lições concluídas, com número de conclusões e data;
- `study`: unidades cujos cards de estudo foram lidos até o fim (`{ [topicId]: true }`);
- `cards`: por pergunta, `box` (0 a 5), `due` (data `AAAA-MM-DD`), `reviews` e `lapses`;
- `stats`: XP total, sequência de dias e XP do dia;
- `settings`: meta diária e sons.

Decisões visuais: [DESIGN.md](../DESIGN.md).

O arquivo exportado é esse mesmo JSON; a importação passa por `parseProgress`, que rejeita formatos inválidos.
