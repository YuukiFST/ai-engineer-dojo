# Arquitetura

PWA estática em HTML, CSS e JavaScript (módulos ES), sem dependências em produção e sem etapa de build.
A única dependência de desenvolvimento é o executor dos testes E2E.

| Arquivo | Papel |
| --- | --- |
| `index.html` | Casca da página; carrega `js/app.js` |
| `js/app.js` | Estado da tela e da lição (vidas, combo), eventos, atalhos de teclado, import/export |
| `js/router.js` | URL de cada tela (`#/revisar`, `#/perfil`, `#/guia/<id>`, `#/estudar/<id>/<card>`, `#/licao/<id>`) e botão voltar |
| `js/offline.js` | Registro do service worker e troca de versão |
| `js/backup.js` | Exportação e resumo do progresso |
| `js/views/*.js` | Funções puras que geram o HTML: base e navegação (`ui`), trilha (`path`), lição (`lesson`), estudo (`study`), diagramas SVG (`diagram`, e `diagram-vertical` para o celular), diálogo de confirmação (`dialog`), aviso curto (`toast`), busca do guia (`library-filter`), demais telas (`screens`) |
| `js/lessons.js` | Divide cada trilha em unidades e lições de 4 perguntas e calcula o desbloqueio |
| `js/sound.js` | Sons de acerto, erro e fim de lição, sintetizados com Web Audio |
| `js/srs.js` | Repetição espaçada (caixas de Leitner), montagem da lição, XP e sequência |
| `js/storage.js` | Leitura, validação e gravação do progresso no `localStorage` |
| `js/rich-text.js` | Subconjunto de Markdown usado nas respostas |
| `js/questions/*.js` | Banco de perguntas e cards de estudo (`study`), um arquivo por trilha; a ordem das unidades fica em `index.js` |
| `sw.js` | Service worker: guarda cada versão inteira num cache próprio e serve só dela; a versão nova é baixada em segundo plano e vale na abertura seguinte. Não é registrado em `localhost` |
| `fonts/` | Nunito (subconjunto latino, licença OFL em `fonts/OFL.txt`) |
| `catalogo.html`, `js/catalog.js` | Catálogo de estados para desenvolvimento |
| `e2e/` | Testes E2E; `e2e/ui-playbook/page-check.js` é cópia do ui-playbook do dono (commit `332c2af`) |
| `scripts/validate-questions.mjs` | Valida perguntas, cards de estudo e diagramas |
| `scripts/offline-files.mjs` | Gera (`npm run offline`) e confere a lista e a versão dos arquivos offline em `sw.js` |
| `scripts/make-icons.ps1` | Gera os ícones a partir de `icons/logo-source.png` (System.Drawing do Windows) |

## Progresso

Uma chave no `localStorage` (`dojo-ai-engineer:v1`) guarda:

- `lessons`: lições concluídas, com número de conclusões e data;
- `study`: unidades cujos cards de estudo foram lidos até o fim (`{ [topicId]: true }`);
- `cards`: por pergunta, `box` (0 a 5), `due` (data `AAAA-MM-DD`), `reviews` e `lapses`;
- `stats`: XP total, sequência de dias e XP do dia;
- `settings`: meta diária e sons.

Decisões visuais: [DESIGN.md](../DESIGN.md).

O arquivo exportado é esse mesmo JSON; a leitura e a importação passam por `parseProgress`, que rejeita formatos inválidos e descarta datas e níveis impossíveis.

Um acerto só sobe a caixa quando a revisão já venceu; repetir a lição no mesmo dia rende XP, mas não adia a revisão.

Com duas abas abertas, a que grava avisa a outra pelo evento `storage`.
