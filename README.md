# AI Engineer Dojo

Treino diário de perguntas de entrevista para AI Engineer, no estilo Duolingo: lições curtas, XP, sequência de dias e repetição espaçada para as perguntas que você erra.

Funciona no computador e no celular (instalável como app), offline, sem servidor, sem conta e sem custo.

**Acesse:** https://yuukifst.github.io/ai-engineer-dojo/

## Como funciona

- **Trilha:** cada assunto é uma unidade com lições de 4 perguntas, liberadas em sequência. Cada unidade tem um guia com todas as respostas modelo.
- **Vidas e combo:** 5 vidas por lição; cada erro custa uma, e a pergunta errada volta no fim da lição. Acertos seguidos formam combo.
- **Perguntas abertas:** você escreve a resposta (opcional), vê os pontos que o entrevistador espera e marca os que cobriu. 75% ou mais é acerto; entre 40% e 75%, parcial.
- **Múltipla escolha:** correção automática com explicação; as opções mudam de ordem a cada vez.
- **Revisão espaçada:** cada acerto empurra a próxima revisão (1, 3, 7, 16 e 35 dias); um erro volta para o começo. As revisões do dia ficam na aba Revisar.
- **Unidades:** Fundamentos de LLM, Custo/latência/cache, Tool calling, Harness e agentes, Engenharia de contexto, Memória e self-improvement, Evals, Classificadores no harness, RAG e Produção/segurança.
- **Progresso:** salvo no navegador. Para continuar em outro aparelho, exporte e importe o arquivo na aba Perfil.

## Rodar localmente

Precisa de um servidor HTTP estático (módulos ES não carregam via `file://`):

```bash
python -m http.server 8080
# abra http://localhost:8080
```

## Publicação

O site é servido pelo GitHub Pages direto da branch `main` (pasta raiz), sem build: cada push em `main` atualiza https://yuukifst.github.io/ai-engineer-dojo/.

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
Depois de editar, rode `npm run check` (ou `node scripts/validate-questions.mjs`) para validar o banco.

Detalhes de arquitetura: [docs/arquitetura.md](docs/arquitetura.md). Decisões visuais: [DESIGN.md](DESIGN.md). Fontes de conteúdo e licenças: [docs/referencias.md](docs/referencias.md).
