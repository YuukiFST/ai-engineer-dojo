# AI Engineer Dojo

Treino diário de perguntas de entrevista para AI Engineer, no estilo Duolingo: lições curtas, XP, sequência de dias e repetição espaçada para as perguntas que você erra.

Funciona no computador e no celular (instalável como app), offline, sem servidor, sem conta e sem custo.

**Acesse:** https://yuukifst.github.io/ai-engineer-dojo/

## Como funciona

- **Aprender antes de responder:** cada unidade abre com um nó "Estudar": cards curtos, escritos para quem nunca viu o assunto, que ensinam o que as lições vão cobrar. Cada card traz uma ideia, uma figura (conversa, comparação, diagrama passo a passo ou simulador que você mexe) e, à parte, o que uma entrevista cobra a mais. Ao terminar os cards, a primeira lição da unidade começa.
- **Do zero:** a unidade "Primeiros passos" explica o que é um LLM e como ele vira produto. Palavras técnicas dos cards são tocáveis e abrem a explicação; todas ficam no glossário, na aba Revisar.
- **Errou, viu a figura:** depois de cada resposta, "Ver explicação com figura" abre o card que ensina aquela pergunta.
- **Trilha:** cada assunto é uma unidade com lições de 4 perguntas, liberadas em sequência. Cada unidade tem um guia com todas as respostas modelo.
- **Vidas e combo:** 5 vidas por lição; cada erro custa uma, e a pergunta errada volta no fim da lição. Acertos seguidos formam combo.
- **Perguntas abertas:** você escreve a resposta (opcional), vê os pontos que o entrevistador espera e marca os que cobriu. 75% ou mais é acerto; entre 40% e 75%, parcial.
- **Múltipla escolha:** correção automática com explicação; as opções mudam de ordem a cada vez.
- **Revisão espaçada:** cada acerto empurra a próxima revisão (1, 3, 7, 16 e 35 dias); um erro volta para o começo. Acertar de novo antes da data não adianta a revisão. As revisões do dia ficam na aba Revisar.
- **Unidades:** 17 unidades, 264 perguntas e 151 cards de estudo: Primeiros passos, Fundamentos de LLM, Transformers por dentro, Prompt engineering, Custo/latência/cache, Inferência e serving, Tool calling, Harness e agentes, Agentes: padrões e frameworks, Engenharia de contexto, Memória e self-improvement, RAG, Evals, Classificadores no harness, Fine-tuning e alinhamento, System design com LLM e Produção/segurança.
- **Progresso:** salvo no navegador. Para continuar em outro aparelho, exporte e importe o arquivo na aba Perfil.

## Rodar localmente

Precisa de um servidor HTTP estático (módulos ES não carregam via `file://`):

```bash
python -m http.server 8080
# abra http://localhost:8080
```

## Publicação

O site é servido pelo GitHub Pages direto da branch `main` (pasta raiz), sem build: cada push em `main` atualiza https://yuukifst.github.io/ai-engineer-dojo/.
Quem já abriu o app baixa a versão nova em segundo plano e a vê na abertura seguinte.

Para instalar no celular, abra o link e use "Adicionar à tela inicial" (Android: menu do Chrome → Instalar app; iPhone: Safari → Compartilhar → Adicionar à Tela de Início).

## Adicionar perguntas

As perguntas ficam em `js/questions/<trilha>.js`. Copie uma existente:

```js
{
  id: 'evals-minha-pergunta',          // único
  type: 'open',                        // ou 'choice'
  prompt: 'Pergunta da entrevista?',
  keyPoints: ['Ponto 1', 'Ponto 2', 'Ponto 3'],
  answer: ['Parágrafo', '- item de lista', '**negrito** e `código`'],
  followUp: 'Pergunta de follow-up (opcional)',
}
```

Múltipla escolha usa `options`, `correct` (índice da opção certa) e `explanation` no lugar de `keyPoints`/`answer`.

Os cards de estudo ficam em `js/study/<trilha>.js`; campos, figuras, simuladores e limites de texto estão em [docs/estudos.md](docs/estudos.md).
Depois de editar, rode `npm run offline`, que atualiza a lista e a versão dos arquivos offline em `sw.js`, e `npm run check`, que valida:

- perguntas: ids e campos obrigatórios;
- estudos: campos, tamanho dos textos, figuras, simuladores, termos no glossário e cada pergunta ensinada por um card;
- múltipla escolha: a opção certa não pode se entregar pelo tamanho (até 1,25x a média das opções, e a mais longa em no máximo 35% das perguntas);
- `sw.js` em dia com os arquivos.

## Testes

```bash
npm ci
npx playwright install chromium
npm test
```

Rodam no Chromium: navegação, uso offline, checagens de interface em todos os estados do catálogo e o encaixe da figura de cada card em três larguras.
A CI roda `npm run check` e `npm test` em cada pull request e em cada push na `main`.

O catálogo de estados mostra todas as telas lado a lado: com o servidor local no ar, abra `http://localhost:8080/catalogo.html`.

Detalhes de arquitetura: [docs/arquitetura.md](docs/arquitetura.md). Decisões visuais: [DESIGN.md](DESIGN.md). Fontes de conteúdo e licenças: [docs/referencias.md](docs/referencias.md).
