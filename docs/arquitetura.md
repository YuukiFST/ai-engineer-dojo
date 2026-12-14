# Arquitetura

PWA estática em HTML, CSS e JavaScript (módulos ES), sem dependências e sem etapa de build.

| Arquivo | Papel |
| --- | --- |
| `index.html` | Casca da página; carrega `js/app.js` |
| `js/app.js` | Estado da tela e da lição (vidas, combo), eventos, atalhos de teclado, import/export |
| `js/views/*.js` | Funções puras que geram o HTML: base e navegação (`ui`), trilha (`path`), lição (`lesson`), demais telas (`screens`) |
| `js/lessons.js` | Divide cada trilha em unidades e lições de 4 perguntas e calcula o desbloqueio |
| `js/sound.js` | Sons de acerto, erro e fim de lição, sintetizados com Web Audio |
| `js/srs.js` | Repetição espaçada (caixas de Leitner), montagem da lição, XP e sequência |
| `js/storage.js` | Leitura, validação e gravação do progresso no `localStorage` |
| `js/rich-text.js` | Subconjunto de Markdown usado nas respostas |
| `js/questions/*.js` | Banco de perguntas, um arquivo por trilha |
| `sw.js` | Service worker network-first: conteúdo novo online, cópia em cache offline |
| `scripts/validate-questions.mjs` | Valida o formato do banco de perguntas |
| `scripts/make-icons.ps1` | Gera os ícones a partir de `icons/logo-source.png` (System.Drawing do Windows) |

## Progresso

Uma chave no `localStorage` (`dojo-ai-engineer:v1`) guarda:

- `lessons`: lições concluídas, com número de conclusões e data;
- `cards`: por pergunta, `box` (0 a 5), `due` (data `AAAA-MM-DD`), `reviews` e `lapses`;
- `stats`: XP total, sequência de dias e XP do dia;
- `settings`: meta diária e sons.

Decisões visuais: [DESIGN.md](../DESIGN.md).

O arquivo exportado é esse mesmo JSON; a importação passa por `parseProgress`, que rejeita formatos inválidos.
