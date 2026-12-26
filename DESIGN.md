# Design

App de treino gamificado, mobile-first, só tema escuro.
As decisões abaixo são intencionais; mantenha-as ao mexer nas telas.
A última revisão seguiu o ui-playbook do dono (todas as regras com veredito); o que ficou de fora está em "Pendências".

## Identidade

- **Mascote:** o robô azul e verde. A arte original é `icons/logo-source.png`; nas telas use `icons/mascot.webp`, um recorte de 400px com fundo transparente (sem o quadrado escuro do ícone). Aparece na pergunta (balão de fala), no fim de lição, no perfil e na marca do trilho lateral. Os ícones do PWA (`icon-*.png`) continuam com fundo.
- **Fonte:** Nunito (600 a 900, com itálico, servida de `fonts/`), arredondada e pesada. Rótulos de botão em caixa alta com espaçamento de 0.06em. Suavização `antialiased` no `body`.
- **Fundo quase preto** (`#0d1117`, paleta escura do GitHub), por preferência do dono.

## Tokens (`css/styles.css`, bloco `:root`)

| Papel | Valor |
|---|---|
| Fundo / superfície / superfície elevada | `#0d1117` / `#161b22` / `#1c2330` |
| Borda / borda forte | `#30363d` / `#3d4550` |
| Destaque principal (texto, contornos, seleção) | `--primary` `#2f81f7`, sombra `#1a5bbf` |
| Botão preenchido com texto branco | `--primary-fill` `#1f6feb` (4,6:1), `--danger-fill` `#da3633` (4,6:1) |
| Texto azul sobre `--primary-soft` | `--primary-text` `#58a6ff` (6,6:1); `--primary` ali fica em 4,4:1 |
| Texto sobre cor cheia | `--on-accent` escuro (cores de unidade, verde, amarelo), `--on-fill` branco (azul e vermelho de botão) |
| Fundos suaves | `--primary-soft` (azul 12%), `--success-soft`, `--warning-soft`, `--danger-soft` |
| Acerto / erro / parcial | `#3fb950` / `#f85149` / `#e3b341` |
| Sequência / vidas | `#ff9f1a` / `#ff4b6e` |
| Recuo interno comum | `--inset` 16px: padding de cards, linhas, opções, pontos-chave e painéis; títulos de seção começam nesse mesmo x |
| Barra superior | `--topbar-h` 60px, usado também pelo `top` do banner fixo da unidade |
| Margens laterais | `--gutter-left/right` = `max(16px, safe-area)` |
| Raios | 12px (botões pequenos), 16px (botões, cards, opções), 24px (telas de resultado e diálogo) |

Cada unidade da trilha tem uma cor de destaque (`UNIT_ACCENTS` em `js/lessons.js`), usada no banner e nos nós. O texto sobre essas cores é escuro (`#0d1117`), sem opacidade, para manter o contraste.
Não escreva cores soltas no CSS: use ou crie um token.

## Componentes

- **Botões "pressionáveis":** borda inferior sólida de 4px (`box-shadow: 0 4px 0 <sombra>`); ao pressionar, descem 4px e a sombra some. Vale para botões, nós da trilha (8px), opções e cards clicáveis. Controles discretos (itens de navegação, botões de ícone, link de voltar) respondem com `scale: 0.96` em 120ms. O `summary` de um painel ocupa a linha inteira, até a borda, e responde trocando o fundo.
- **Hover** só sob `(hover: hover) and (pointer: fine)`: clareia levemente a superfície.
- **Contornos com `inset box-shadow`,** não `border`, para que itens contornados e preenchidos tenham o mesmo tamanho.
- **Ícones de status** (sequência, XP, meta, recorde, lições, dominadas) são SVG de `ICONS` em `js/views/ui.js`, não emoji. Emoji ficam só como ícone de unidade. Cada emoji de unidade é único.
- **Números** passam por `formatNumber` (`Intl.NumberFormat('pt-BR')`).
- **Rodapé da lição:** uma barra fixa que vira o painel de feedback (verde, amarelo ou vermelho) depois de verificar. O texto do painel rola dentro dele, recebe foco pelo teclado e mostra uma sombra embaixo enquanto há mais texto. Um botão sozinho fica à direita, no mesmo lugar do principal quando há dois.
- **Diálogo de confirmação:** `confirmDialog()` em `js/views/dialog.js`, um `<dialog>` nativo. Título é a ação ("Apagar todo o progresso?"), o texto diz o que muda, os dois botões nomeiam os dois resultados, e o botão seguro recebe o foco. Os textos ficam em `js/views/confirmations.js`, usados pelo app e pelo catálogo. Apagar tudo oferece "Exportar antes" e fica desativado sem dados. Nunca use `window.confirm` ou `alert`.
- **Navegação:** barra inferior no celular (itens dividem a largura, até 140px) e trilho lateral a partir de 900px. A partir de 1200px, uma terceira coluna (`.side-panel`) mostra sequência, XP e a meta do dia, e a barra superior some; os números não se repetem na tela de perfil.
- **Guia de respostas:** campo de busca que filtra as perguntas sem acento/maiúsculas e diz quantas sobraram, nível escrito ("Nível 2/5") ao lado do ponto colorido, e o link de voltar leva para onde o guia foi aberto (Trilha ou Revisar).
- **Nó "Estudar":** abre cada unidade; superfície elevada com o ícone de livro na cor da unidade; quando é o próximo passo fica preenchido com a cor da unidade; depois de lido, fundo tingido.
- **Nome ao lado do nó:** cada nó da trilha mostra o que ensina, no lado livre da curva.
- **Card de estudo:** uma ideia por card, sempre na mesma ordem: título, abertura em palavras comuns (18px), figura, consequências, "Em uma frase", teste rápido e "Para a entrevista" (fechado). A figura carrega a explicação; o texto apoia. O formato e os limites estão em `docs/estudos.md`, e `npm run check` os cobra.
- **Figuras:** desenhadas de dados (`js/views/figures.js`, `js/views/visuals.js`), nunca imagem, dentro de um `figure.visual` com legenda. Cada uma recebe a cor pelo tom (`--tone`): `accent`, `primary`, `good`, `bad`, `warn`, `neutral`. A cor sempre vem com palavra ou ícone.
- **Diagramas:** SVG de especificação declarativa (`js/views/diagram.js`) com tela fixa de 320 de largura, a de um celular, e fonte 14px. No computador param em 440px. O texto nunca encolhe: se não cabe, o desenho está errado, e o teste acusa. Diagramas com ordem têm `steps`, que apagam (opacidade 0.35) o que ainda não entrou em cena.
- **Simuladores:** `js/views/labs/`, com a etiqueta "Experimente", controles em cima, figura no meio e, embaixo, uma frase que lê o resultado. O trilho do slider é preenchido com a cor da unidade e o anel de foco fica no botão.
- **Termos:** palavra com sublinhado pontilhado na cor da unidade; o toque abre um cartão (`popover`) com a explicação do glossário, e outro toque fecha. Nas perguntas e respostas, `js/term-links.js` marca sozinho a primeira menção. A lista completa fica em Revisar › Glossário.
- **Explicação na lição:** depois de verificar, "Ver explicação com figura" abre o card que ensina aquela pergunta sobre a lição, que continua no mesmo ponto.
- **Aviso curto:** `showToast()` (`js/views/toast.js`), uma linha de status acima da barra inferior, por 4 segundos, que param enquanto o ponteiro está sobre ele ou a aba está oculta. Tocar numa lição bloqueada diz qual lição a libera, e o nó treme.
- **Catálogo de estados:** `catalogo.html` mostra todas as telas e estados. Uma tela ou estado novo entra em `STATES` (`js/catalog.js`), e os testes passam a cobri-lo.

## Foco e teclado

- Depois de uma ação dentro da mesma tela, o foco volta ao mesmo controle (`focusSelector()` em `js/views/keep-state.js`). Ao trocar de tela, o foco vai para o título (`tabindex="-1"`, sem anel) e o `document.title` muda.
- Depois de verificar uma resposta, o foco vai para o título do resultado, para o leitor de tela anunciá-lo.
- Nas opções de múltipla escolha, as setas movem a seleção; os números de 1 a 9 escolhem direto.
- O botão voltar do navegador volta para a tela que abriu a atual e, dentro de uma lição, pergunta antes de sair. Lições e cards de estudo terminados não deixam entradas no histórico.
- Num simulador ou teste rápido, as setas mexem no controle; fora deles, trocam de card.
- Enter num controle focado mantém o significado dele; só fora de controles o Enter aciona o botão principal do rodapé.
- Marcar um ponto-chave ou escolher uma opção atualiza só aquele elemento, para não fechar o painel "Resposta modelo" aberto.

## Movimento

- Curva padrão `cubic-bezier(0.2, 0.8, 0, 1)`; resposta ao toque em 120ms.
- Animações: o balão "Começar" flutuando, o painel de feedback subindo, o mascote surgindo no fim da lição e o diálogo subindo (240ms) e saindo só com opacidade (140ms). A barra de progresso da lição enche a partir da largura anterior. Tudo é desligado com `prefers-reduced-motion`.
- Sons curtos com pico de ganho 0.08.

## Pendências

- **Escala de texto e de espaço:** há 15 tamanhos de fonte e espaços fora de 4/8/12/16/24/32. Reduzir muda todas as telas, então é decisão do dono.
- **Navegação com `<button>`:** não abre em outra aba com Ctrl+clique. Trocar por links mexe na navegação principal.
- **Aspas:** o banco de perguntas ainda usa aspas retas; os cards de estudo usam as curvas.
- Conferido só em emulação do Chrome, ainda não num celular real.
- A medição de alinhamento fino (1px) não foi refeita depois da última revisão.
