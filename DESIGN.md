# Design

App de treino gamificado, mobile-first, só tema escuro.
As decisões abaixo são intencionais; mantenha-as ao mexer nas telas.

## Identidade

- **Mascote:** o robô azul e verde de `icons/logo-source.png`. Aparece na pergunta (balão de fala), no fim de lição e no perfil.
- **Fonte:** Nunito (600 a 900), arredondada e pesada. Rótulos de botão em caixa alta com espaçamento de 0.06em.
- **Fundo quase preto** (`#0d1117`, paleta escura do GitHub), por preferência do dono.

## Tokens (`css/styles.css`, bloco `:root`)

| Papel | Valor |
|---|---|
| Fundo / superfície / superfície elevada | `#0d1117` / `#161b22` / `#1c2330` |
| Borda / borda forte | `#30363d` / `#3d4550` |
| Ação principal | `#2f81f7`, sombra `#1a5bbf` |
| Acerto / erro / parcial | `#3fb950` / `#f85149` / `#e3b341` |
| Sequência / vidas | `#ff9f1a` / `#ff4b6e` |
| Raios | 12px (botões pequenos), 16px (botões, cards, opções), 24px (telas de resultado) |

Cada unidade da trilha tem uma cor de destaque (`UNIT_ACCENTS` em `js/lessons.js`), usada no banner e nos nós. O texto sobre essas cores é escuro (`#0d1117`) para manter o contraste.

## Componentes

- **Botões "pressionáveis":** borda inferior sólida de 4px (`box-shadow: 0 4px 0 <sombra>`); ao pressionar, descem 4px e a sombra some. Vale para botões, nós da trilha (8px), opções e cards clicáveis.
- **Contornos com `inset box-shadow`,** não `border`, para que itens contornados e preenchidos tenham o mesmo tamanho.
- **Rodapé da lição:** uma barra fixa que vira o painel de feedback (verde, amarelo ou vermelho) depois de verificar.
- **Navegação:** barra inferior no celular e trilho lateral a partir de 900px.
- **Nó "Estudar":** abre cada unidade; superfície elevada com o ícone de livro na cor da unidade, e fundo tingido depois de lido.
- **Diagramas de estudo:** SVG gerado de uma especificação declarativa (`js/views/diagram.js`), nunca imagem. Boxes com raio 10, fundo misturado com a cor do tom e contorno de 2px; setas cinza (`--text-muted`) cortadas na borda dos boxes; rótulo de seta acima da linha nas horizontais e ao lado nas verticais. Abaixo de 520px o quadro vai de borda a borda e a fonte do SVG sobe um passo (13 para 15) para continuar legível na escala menor, sem rolagem horizontal.

## Movimento

- Curva padrão `cubic-bezier(0.2, 0.8, 0, 1)`; resposta ao toque em 120ms.
- Só três animações: o balão "Começar" flutuando, o painel de feedback subindo e o mascote surgindo no fim da lição. Todas são desligadas com `prefers-reduced-motion`.
