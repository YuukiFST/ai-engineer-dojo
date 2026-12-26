export const fundamentosStudy = {
  lessonTitles: [
    'Atenção, memória e velocidade',
    'Tokens e contexto',
    'Sentido, escrita e conversa',
    'Treino e ajustes',
  ],
  glossary: {
    'token de fim': 'Sinal especial que o modelo escreve quando acha que a resposta terminou.',
    max_tokens: 'Limite de tamanho da resposta, em tokens. Ao chegar nele, o texto é cortado onde estiver.',
    'lost in the middle': 'Tendência do modelo de aproveitar pior o que está no meio de um texto longo do que o que está no começo ou no fim.',
  },
  cards: [
    {
      id: 'est-fund-tokens',
      title: 'O modelo lê pedaços, não palavras',
      intro: [
        'Antes de ler seu texto, o modelo o corta em pedaços chamados [[token|tokens]]. Pense em peças de montar: palavras comuns são uma peça só; palavras raras precisam de várias.',
      ],
      visual: {
        kind: 'tokens',
        rows: [
          { label: 'Palavras comuns: 1 peça cada', items: [{ text: 'O', id: 46 }, { text: ' gato', id: 9122 }, { text: ' dorme', id: 30517 }] },
          { label: 'Palavra rara: várias peças', items: [{ text: 'in', id: 258 }, { text: 'const', id: 1041 }, { text: 'itucional', id: 77410 }] },
        ],
        caption: 'Corte ilustrativo. Cada peça tem um número, e é esse número que o modelo recebe.',
      },
      body: [
        'Quase tudo se mede em tokens:',
        '- **Preço:** você paga pelos tokens que envia e pelos que recebe.',
        '- **Tempo:** cada token da resposta leva um tempinho para ser escrito.',
        '- **Limite:** o modelo só lê uma quantidade máxima de tokens por vez.',
        '',
        'O mesmo texto em português costuma gastar mais tokens que em inglês.',
      ],
      deeper: [
        'O programa que corta o texto é o **tokenizador**. O método mais comum, **BPE** (Byte Pair Encoding), junta os pares de letras que mais aparecem até formar um vocabulário de dezenas ou centenas de milhares de peças.',
        '',
        '- Em inglês, 1 token ≈ 4 caracteres. É só uma estimativa: conte com o tokenizador do próprio modelo.',
        '- Como o modelo vê peças, e não letras, ele erra em tarefas como contar letras de uma palavra.',
        '- JSON, código e números longos gastam mais tokens do que parecem.',
      ],
      check: {
        prompt: 'Você paga a API por qual medida?',
        options: ['Número de letras', 'Número de tokens', 'Número de perguntas'],
        correct: 1,
        why: 'Entrada e saída são contadas em tokens. Uma única pergunta longa pode custar mais que dez curtas.',
      },
      takeaway: 'Token é a unidade de preço, de tempo e de limite do modelo.',
      teaches: ['fund-tokenizacao'],
    },
    {
      id: 'est-fund-embeddings',
      title: 'Como números guardam sentido',
      intro: [
        'O computador só faz contas. Para trabalhar com sentido, cada texto vira uma lista de números, o [[embedding]]. É como um endereço num mapa: textos de sentido parecido moram perto.',
      ],
      visual: {
        kind: 'bars',
        max: 1,
        items: [
          { label: '“O cachorro não para de latir”', value: 1, display: 'a frase', tone: 'primary' },
          { label: '“O cão está latindo”', value: 0.91, display: 'muito perto', tone: 'good' },
          { label: '“Meu gato fugiu”', value: 0.62, display: 'meio perto', tone: 'warn' },
          { label: '“Como pagar o IPTU”', value: 0.12, display: 'longe', tone: 'neutral' },
        ],
        caption: 'Proximidade com a frase “O cachorro não para de latir”. Valores ilustrativos: note que “cão” e “cachorro” ficam perto mesmo sendo palavras diferentes.',
      },
      body: [
        'Isso permite **buscar por sentido**, e não só por palavra igual. Quem procura “cachorro” encontra textos que dizem “cão”.',
        '',
        'Existe um cuidado: só compare listas criadas pelo mesmo modelo. Cada modelo desenha seu próprio mapa.',
      ],
      deeper: [
        'Um **modelo de embedding** resume um texto inteiro em um [[vetor]] de centenas ou milhares de números. A proximidade costuma ser medida pela **similaridade de cosseno**, que compara a direção dos dois vetores.',
        '',
        'Perto não significa verdadeiro nem idêntico: “o pagamento foi aprovado” e “o pagamento não foi aprovado” podem ficar bem próximos. Por isso buscas importantes combinam sentido, palavra exata e uma segunda checagem.',
      ],
      takeaway: 'Embedding é o endereço do texto num mapa de sentidos.',
      teaches: ['fund-embeddings'],
    },
    {
      id: 'est-fund-proximo-token',
      title: 'Escrever é adivinhar a próxima peça',
      intro: [
        'Um [[llm|LLM]] faz uma coisa só, muitas vezes: olha o texto até aqui e adivinha a próxima peça. Lembra o teclado do celular sugerindo a próxima palavra, só que muito melhor treinado.',
      ],
      visual: {
        kind: 'diagram',
        alt: 'Ciclo de geração: o texto até aqui entra no modelo, que dá chances para cada token, um token é escolhido e volta para o fim do texto',
        width: 320,
        height: 214,
        boxes: [
          { id: 'texto', x: 4, y: 8, w: 124, h: 64, label: 'Texto\naté aqui', tone: 'neutral' },
          { id: 'modelo', x: 192, y: 8, w: 124, h: 64, label: 'Modelo', tone: 'primary' },
          { id: 'chances', x: 192, y: 142, w: 124, h: 64, label: 'Chance de\ncada token', tone: 'accent' },
          { id: 'escolha', x: 4, y: 142, w: 124, h: 64, label: 'Escolhe um', tone: 'warn' },
        ],
        arrows: [
          { from: 'texto', to: 'modelo', label: 'lê' },
          { from: 'modelo', to: 'chances', label: 'calcula' },
          { from: 'chances', to: 'escolha', label: 'sorteia' },
          { from: 'escolha', to: 'texto', label: 'junta' },
        ],
        steps: [
          { show: ['texto', 'modelo'], text: 'O modelo lê tudo o que já existe: “O céu é”.' },
          { show: ['modelo', 'chances'], text: 'Ele dá uma chance a cada peça possível: “azul” 80%, “lindo” 12%, “verde” 1%…' },
          { show: ['chances', 'escolha'], text: 'Uma peça é escolhida: “azul”.' },
          { show: ['escolha', 'texto'], text: 'Ela entra no fim do texto, “O céu é azul”, e tudo recomeça até a resposta acabar.' },
        ],
        caption: 'Toque em “Próximo passo” para acompanhar uma volta do ciclo.',
      },
      body: [
        'O modelo **não consulta uma lista de fatos**. O que ele sabe está espalhado nos seus números internos, os [[parâmetros]], ajustados durante o [[treino]].',
        '',
        'A escrita para quando ele produz um [[token de fim]] ou atinge o limite de tamanho que você definiu, o [[max_tokens]]. Se um texto chega cortado no meio, esse limite é o primeiro suspeito.',
      ],
      deeper: [
        'O nome técnico é geração **autorregressiva**. A cada volta o modelo produz um [[logit]] por token do vocabulário, e a [[softmax]] transforma essas notas em probabilidades.',
        '',
        '- A geração também para numa **stop sequence**, um texto que você escolhe como sinal de fim.',
        '- A API informa o motivo da parada. Em Chat Completions, `finish_reason: "length"` quer dizer que o limite cortou a resposta.',
      ],
      check: {
        prompt: 'A resposta do modelo parou no meio de uma frase. O que conferir primeiro?',
        options: ['Se o limite de max_tokens foi atingido', 'Se o modelo conhece o assunto', 'Se a internet caiu'],
        correct: 0,
        why: 'O corte no meio é o sinal típico de limite de saída atingido. A API informa o motivo da parada.',
      },
      takeaway: 'Gerar texto é repetir “qual é a próxima peça?” até chegar ao fim.',
      teaches: ['fund-proximo-token', 'fund-max-tokens'],
    },
    {
      id: 'est-fund-temperature',
      title: 'Temperature: quanto arriscar',
      intro: [
        'Na hora de escolher a próxima peça, o modelo pode ir no seguro ou arriscar. Quem controla isso é a [[temperature]], um botão que você ajusta em cada **chamada**, ou seja, em cada pedido enviado ao modelo.',
      ],
      visual: { kind: 'lab', lab: 'temperatura', caption: 'As notas das palavras são ilustrativas; a conta é a mesma que os modelos usam.' },
      body: [
        '- **Baixa, perto de 0:** para copiar dados de um contrato, classificar ou preencher um formato.',
        '- **Alta, de 1 para cima:** para criar nomes, ideias e textos variados.',
        '',
        'Temperature baixa deixa a resposta mais **repetível**, não mais **verdadeira**. E nem em 0 o **provedor**, a empresa que oferece o modelo, garante resposta sempre idêntica.',
      ],
      deeper: [
        'A temperature divide os [[logit|logits]] antes da [[softmax]]. Outro ajuste, o **top-p**, sorteia só entre as peças mais prováveis cuja soma chega a *p*.',
        '',
        'Com temperature 0 ainda há variação porque o servidor atende vários pedidos juntos em GPUs, e a ordem das contas muda pequenos arredondamentos. Alguns modelos recentes nem aceitam esse ajuste: confira a documentação.',
        '',
        '`max_tokens` se escolhe pela tarefa: folga suficiente para a maior resposta válida. Ele corta o texto; não faz o modelo resumir.',
      ],
      check: {
        prompt: 'Você quer extrair o CPF de um documento. Qual ajuste faz sentido?',
        options: ['Temperature baixa', 'Temperature alta'],
        correct: 0,
        why: 'Existe uma única resposta certa, então não há motivo para arriscar.',
      },
      takeaway: 'Baixa para tarefas com resposta certa, alta para ideias.',
      teaches: ['fund-temperatura', 'fund-parametros-tarefa'],
    },
    {
      id: 'est-fund-atencao',
      title: 'Atenção: qual palavra importa para qual',
      intro: [
        'Em “O cachorro não atravessou a rua porque **ele** estava cansado”, você sabe que “ele” é o cachorro. O modelo descobre isso com a [[atenção]]: para cada palavra, ele mede quanto as outras ajudam a entendê-la.',
      ],
      visual: {
        kind: 'bars',
        max: 1,
        items: [
          { label: 'cachorro', value: 0.72, display: '72%' },
          { label: 'atravessou', value: 0.14, display: '14%' },
          { label: 'rua', value: 0.1, display: '10%' },
          { label: 'porque', value: 0.04, display: '4%' },
        ],
        caption: 'Quanto cada palavra pesa para entender “ele” (valores ilustrativos). O peso maior vai para “cachorro”. Só entram palavras que vieram antes de “ele”.',
      },
      body: [
        'Nos LLMs de chat, cada palavra só olha para **trás**, para as que vieram antes dela.',
        '',
        'Isso tem uma consequência valiosa. O que ele já calculou sobre as palavras anteriores **não muda** quando chega uma nova. Dá para guardar e reaproveitar, e é daí que vem boa parte da economia dos próximos cards.',
      ],
      deeper: [
        'Cada token gera três [[vetor|vetores]]: **Query** (o que procuro), **Key** (o que ofereço) e **Value** (o conteúdo que entrego). O peso entre dois tokens é a [[softmax]] de `Q·K / √d`, e a saída é a média dos Values com esses pesos.',
        '',
        'Olhar só para trás chama-se **máscara causal**. Como Keys e Values de um prefixo nunca mudam, o provedor pode guardá-los entre chamadas: isso é o [[prompt caching]]. Mudar um token do começo invalida o que vem depois dele, então o que é fixo vai primeiro e o que varia, no fim.',
      ],
      takeaway: 'Atenção mede quanto cada palavra importa para entender outra.',
      teaches: ['fund-atencao-cache'],
    },
    {
      id: 'est-fund-prefill-decode',
      title: 'Primeiro ler tudo, depois escrever aos poucos',
      intro: [
        'Responder tem duas fases, como numa prova: primeiro você lê o enunciado inteiro, depois escreve palavra por palavra. No modelo, a leitura se chama [[prefill]] e a escrita, [[decode]].',
      ],
      visual: {
        kind: 'timeline',
        items: [
          { title: 'Leitura (prefill)', text: 'Lê o prompt inteiro de uma vez. Prompt maior, espera maior até a primeira palavra.', tone: 'warn' },
          { title: 'Primeira palavra aparece', text: 'O tempo até aqui é o TTFT, que o usuário sente como “demorou para começar”.', tone: 'primary' },
          { title: 'Escrita (decode)', text: 'Uma peça de cada vez. Resposta maior, mais tempo até o fim.', tone: 'good' },
        ],
        caption: 'Resposta demorou para começar? Olhe o tamanho do prompt. Demorou para terminar? Olhe o tamanho da resposta.',
      },
      body: [
        'Para não reler o texto a cada peça nova, o modelo guarda anotações do que já leu: o [[kv cache|KV cache]].',
        '',
        'Essas anotações ocupam memória da [[gpu|GPU]], e cada token a mais aumenta a pilha. Por isso, com conversas longas, cabem menos pessoas ao mesmo tempo na mesma placa.',
      ],
      deeper: [
        'O prefill processa os tokens em paralelo e é limitado por **capacidade de cálculo**. O decode gera um por vez e costuma ser limitado pela **velocidade de leitura da memória**.',
        '',
        'O KV cache guarda as Keys e os Values de cada camada e cresce de forma linear com o contexto. Para reduzir o custo: **GQA** (grupos de cabeças de atenção dividem as mesmas Keys e Values), quantizar o cache, limitar a janela de atenção e paginar a memória (**PagedAttention**).',
      ],
      check: {
        prompt: 'O chat demora 8 segundos para começar a escrever, depois vai rápido. O suspeito é…',
        options: ['Uma resposta longa', 'Um prompt longo'],
        correct: 1,
        why: 'A espera antes da primeira palavra vem da fase de leitura, que cresce com o prompt.',
      },
      takeaway: 'Prompt grande atrasa o começo; resposta grande atrasa o fim.',
      teaches: ['fund-prefill-decode', 'fund-kv-memoria'],
    },
    {
      id: 'est-fund-memoria-chat',
      title: 'O modelo esquece tudo entre mensagens',
      intro: [
        'O chat parece lembrar da conversa, mas o modelo não guarda nada. A cada mensagem, o aplicativo reenvia a conversa **inteira**, como quem conta a história do começo para alguém sem memória.',
      ],
      visual: {
        kind: 'chat',
        messages: [
          { role: 'user', text: 'Meu nome é Ana.', note: 'Chamada 1 envia só esta mensagem' },
          { role: 'model', text: 'Prazer, Ana!' },
          { role: 'user', text: 'Qual é o meu nome?', note: 'Chamada 2 reenvia as três mensagens' },
          { role: 'model', text: 'Seu nome é Ana.', tone: 'good', note: 'Acertou porque o nome veio junto na chamada 2' },
        ],
        caption: 'Se o aplicativo mandasse só a última pergunta, o modelo não teria como saber o nome.',
      },
      body: [
        'Quem guarda o histórico é o **seu programa**. Duas consequências:',
        '- Conversa longa custa mais a cada mensagem, porque tudo volta a ser enviado.',
        '- Uma hora a conversa não cabe mais, e você precisa resumir ou cortar o começo.',
      ],
      deeper: [
        'O termo técnico é **stateless** (sem estado). Algumas APIs oferecem guardar a conversa do lado do servidor, mas o histórico continua entrando no contexto e contando tokens.',
        '',
        'O começo repetido é um bom candidato a [[prompt caching]], que barateia o reenvio sem mudar o comportamento.',
      ],
      takeaway: 'A memória do chat é o seu programa reenviando a conversa.',
      teaches: ['fund-stateless'],
    },
    {
      id: 'est-fund-janela',
      title: 'Caber não é o mesmo que ser bem lido',
      intro: [
        'A [[janela de contexto]] é a mesa de trabalho do modelo: tudo o que ele usa para responder precisa caber nela. Uma mesa enorme e cheia de papéis inúteis atrapalha mais do que ajuda.',
      ],
      visual: {
        kind: 'bars',
        max: 1,
        items: [
          { label: 'Começo do texto', value: 0.9, display: 'bem usado', tone: 'good' },
          { label: 'Meio do texto', value: 0.45, display: 'pior usado', tone: 'bad' },
          { label: 'Fim do texto', value: 0.85, display: 'bem usado', tone: 'good' },
        ],
        caption: 'O modelo tende a aproveitar pior o que está no meio de um texto longo. Desenho ilustrativo: o tamanho do efeito varia entre modelos.',
      },
      body: [
        'Mesmo que o modelo aceite 1 milhão de tokens, encher a janela tem preço:',
        '- **Custa mais** em cada chamada.',
        '- **Demora mais** para começar a responder.',
        '- **Erra mais**, porque trechos inúteis distraem.',
        '',
        'Envie o que ajuda, e ponha o mais importante no começo ou no fim.',
      ],
      deeper: [
        'O efeito do meio chama-se [[lost in the middle]]. A perda geral de qualidade conforme o texto cresce é conhecida como **context rot**.',
        '',
        'A alternativa a “colocar tudo” é buscar só os trechos relevantes ([[rag|RAG]]), resumir o histórico e deixar que o modelo peça mais dados quando precisar. Meça com [[eval|evals]] nos tamanhos que você vai usar de verdade.',
      ],
      check: {
        prompt: 'Onde colocar a instrução mais importante de um prompt muito longo?',
        options: ['No meio, entre os documentos', 'No começo ou no fim'],
        correct: 1,
        why: 'São as regiões que o modelo tende a aproveitar melhor.',
      },
      takeaway: 'Mande só o que ajuda, com o essencial nas pontas.',
      teaches: ['fund-lost-middle', 'fund-janela-contexto'],
    },
    {
      id: 'est-fund-treino',
      title: 'Como nasce um assistente',
      intro: [
        'O modelo é treinado em etapas, como uma pessoa que primeiro lê uma biblioteca inteira e só depois aprende a atender clientes.',
      ],
      visual: {
        kind: 'chat',
        messages: [
          { role: 'user', text: 'Qual a capital da França?' },
          { role: 'model', text: 'Qual a capital da Alemanha? Qual a capital da Itália?', tone: 'warn', note: 'Modelo base: só leu a biblioteca, então continua a lista' },
          { role: 'model', text: 'A capital da França é Paris.', tone: 'good', note: 'Depois de treinado para conversar: responde' },
        ],
        caption: 'A mesma pergunta, antes e depois de aprender a conversar.',
      },
      body: [
        '1. **Ler muito (pré-treino):** aprende a continuar textos. Daqui vem quase todo o conhecimento.',
        '2. **Ver exemplos ([[sft|SFT]]):** estuda pares de pergunta e boa resposta. Aprende a seguir instruções.',
        '3. **Receber preferências ([[rlhf|RLHF]]):** pessoas comparam respostas, e ele aprende a dar as preferidas.',
      ],
      deeper: [
        'O resultado da etapa 1 é o **modelo base**, que completa texto em vez de responder. O **DPO** faz a etapa 3 direto sobre pares de resposta preferida e rejeitada, sem treinar um modelo de recompensa à parte.',
        '',
        'As etapas 2 e 3 moldam sobretudo o **comportamento**. Modelos de raciocínio somam reinforcement learning com recompensas que dá para conferir, como testes de código e respostas de matemática.',
      ],
      takeaway: 'Ler dá conhecimento; exemplos e preferências dão bons modos.',
      teaches: ['fund-pretreino-instrucao', 'fund-modelo-base'],
    },
    {
      id: 'est-fund-alucinacao',
      title: 'Por que ele inventa com tanta confiança',
      intro: [
        'O modelo foi treinado para escrever o que **soa provável**, não para conferir se é verdade. Quando não sabe, ele pode inventar algo convincente. Isso se chama [[alucinação]].',
      ],
      visual: {
        kind: 'compare',
        columns: [
          { title: 'Só pergunta', tone: 'bad', lines: ['“Qual o prazo de troca da loja?”', '', 'Resposta: “30 dias.”', '', 'Parece certo, mas ele nunca viu a política da loja.'] },
          { title: 'Pergunta com a fonte', tone: 'good', lines: ['“Use só o texto abaixo. Se não estiver nele, diga que não sabe.”', '', 'Resposta: “7 dias, segundo a seção 3.”', '', 'Dá para conferir.'] },
        ],
        caption: 'O tom confiante é igual nos dois casos. O que muda é ter onde conferir.',
      },
      body: [
        'O risco cresce com dados internos da sua empresa, assuntos raros e tudo o que aconteceu depois do [[corte de conhecimento]].',
        '',
        '1. **Dê a fonte:** documentos, busca ou ferramentas.',
        '2. **Permita “não sei”:** diga que admitir falta de informação é aceitável.',
        '3. **Confira:** faça o seu programa checar citações e dados importantes.',
      ],
      deeper: [
        'Dar a fonte e amarrar a resposta a ela chama-se [[grounding]]. Para fatos que mudam, como a versão atual de uma biblioteca, a correção é uma busca em tempo real, e não um prompt mais enfático.',
        '',
        'Grounding reduz o problema, mas não zera: o modelo ainda pode interpretar mal o trecho. Meça com [[eval|evals]] de fidelidade à fonte e exija citações que o código consiga localizar.',
      ],
      check: {
        prompt: 'O modelo informou, seguro, o preço antigo de um celular. O que resolve?',
        options: ['Pedir que tenha mais certeza', 'Dar acesso a uma busca com o dado atual'],
        correct: 1,
        why: 'O dado novo não está no treino. Nenhuma instrução cria essa informação; uma busca, sim.',
      },
      takeaway: 'Dê a fonte, permita “não sei” e confira.',
      teaches: ['fund-alucinacao', 'fund-corte-conhecimento'],
    },
  ],
};
