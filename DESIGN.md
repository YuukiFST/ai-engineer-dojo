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

- **Botões "pressionáveis":** borda inferior sólida de 4px (`box-shadow: 0 4px 0 <sombra>`); ao pressionar, descem 4px e a sombra some. Vale para botões, nós da trilha (8px), opções e cards clicáveis. Controles discretos (itens de navegação, botões de ícone, link de voltar, `summary`) respondem com `scale: 0.96` em 120ms.
- **Hover** só sob `(hover: hover) and (pointer: fine)`: clareia levemente a superfície.
- **Contornos com `inset box-shadow`,** não `border`, para que itens contornados e preenchidos tenham o mesmo tamanho.
- **Ícones de status** (sequência, XP, meta, recorde, lições, dominadas) são SVG de `ICONS` em `js/views/ui.js`, não emoji. Emoji ficam só como ícone de unidade e no 💡 do card de estudo. Cada emoji de unidade é único.
- **Números** passam por `formatNumber` (`Intl.NumberFormat('pt-BR')`).
- **Rodapé da lição:** uma barra fixa que vira o painel de feedback (verde, amarelo ou vermelho) depois de verificar. O texto do painel rola dentro dele, recebe foco pelo teclado e mostra uma sombra embaixo enquanto há mais texto. Um botão sozinho fica à direita, no mesmo lugar do principal quando há dois.
- **Diálogo de confirmação:** `confirmDialog()` em `js/views/dialog.js`, um `<dialog>` nativo. Título é a ação ("Apagar todo o progresso?"), o texto diz o que muda, os dois botões nomeiam os dois resultados, e o botão seguro recebe o foco. Nunca use `window.confirm` ou `alert`.
- **Navegação:** barra inferior no celular (itens dividem a largura, até 140px) e trilho lateral a partir de 900px. A partir de 1200px, uma terceira coluna (`.side-panel`) mostra sequência, XP e a meta do dia, e a barra superior some; os números não se repetem na tela de perfil.
- **Guia de respostas:** campo de busca que filtra as perguntas sem acento/maiúsculas, nível escrito ("Nível 2/5") ao lado do ponto colorido, e o link de voltar leva para onde o guia foi aberto (Trilha ou Revisar).
- **Nó "Estudar":** abre cada unidade; superfície elevada com o ícone de livro na cor da unidade; quando é o próximo passo fica preenchido com a cor da unidade; depois de lido, fundo tingido.
- **Diagramas de estudo:** SVG gerado de uma especificação declarativa (`js/views/diagram.js`), nunca imagem, sem moldura própria. Boxes com raio 10, fundo misturado com a cor do tom e contorno de 2px; setas cinza (`--text-muted`) que param 4 unidades antes da borda; rótulo de seta acima da linha nas horizontais e ao lado nas verticais; rótulos de grupo sem caixa alta. Abaixo de 520px a fonte do SVG sobe (rótulos 19px, notas 16px, setas 12,5px) e `fitDiagramText()` reduz, por tipo de texto, para o maior tamanho em que tudo cabe. O tamanho é calculado numa medição só, porque o Chrome não atualiza `getBBox()` de texto SVG logo depois de mudar a fonte.
- **Diagramas verticais:** `verticalSpec()` (`js/views/diagram-vertical.js`) gira a mesma especificação para telas de até 520px, com 360 de largura e fonte 14px. Devolve `null` quando girar não ajuda ou seria enganoso (seta cruzando uma box, moldura cobrindo box alheia), e o original fica. Legendas não citam direção ("depois dele", não "à direita dele").
- **Aviso curto:** `showToast()` (`js/views/toast.js`), uma linha de status acima da barra inferior, por 4 segundos. Tocar numa lição bloqueada diz qual lição a libera.
- **Catálogo de estados:** `catalogo.html` mostra todas as telas e estados. Uma tela ou estado novo entra em `STATES` (`js/catalog.js`), e os testes passam a cobri-lo.

## Foco e teclado

- Depois de uma ação dentro da mesma tela, o foco volta ao mesmo controle (`focusSelector()` em `js/app.js`). Ao trocar de tela, o foco vai para o título (`tabindex="-1"`, sem anel) e o `document.title` muda.
- Depois de verificar uma resposta, o foco vai para o título do resultado, para o leitor de tela anunciá-lo.
- Nas opções de múltipla escolha, as setas movem a seleção; os números de 1 a 9 escolhem direto.
- O botão voltar do navegador volta para a tela que abriu a atual e, dentro de uma lição, pergunta antes de sair. Lições e cards de estudo terminados não deixam entradas no histórico.
- Enter num controle focado mantém o significado dele; só fora de controles o Enter aciona o botão principal do rodapé.
- Marcar um ponto-chave ou escolher uma opção atualiza só aquele elemento, para não fechar o painel "Resposta modelo" aberto.

## Movimento

- Curva padrão `cubic-bezier(0.2, 0.8, 0, 1)`; resposta ao toque em 120ms.
- Animações: o balão "Começar" flutuando, o painel de feedback subindo, o mascote surgindo no fim da lição e o diálogo surgindo (160ms). A barra de progresso da lição enche a partir da largura anterior. Tudo é desligado com `prefers-reduced-motion`.
- Sons curtos com pico de ganho 0.08.

## Pendências

- 38 dos 79 diagramas não têm versão vertical (tabelas, ciclos de duas colunas, notas presas a um ponto) e aparecem no celular com o desenho original reduzido.
- Conferido só em emulação do Chrome, ainda não num celular real.
- A medição de alinhamento fino (1px) não foi refeita depois da última revisão.
