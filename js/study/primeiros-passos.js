export const primeirosPassosStudy = {
  lessonTitles: ['O que é um LLM', 'Como ele vira um produto'],
  glossary: {
    'ai engineer': 'Pessoa que constrói produtos usando modelos de IA já prontos: escolhe, conecta, testa e coloca no ar.',
    'inteligência artificial': 'Programas que fazem tarefas que pareciam exigir uma pessoa, como entender um texto ou reconhecer uma foto.',
  },
  cards: [
    {
      id: 'est-inicio-o-que-e',
      title: 'Aprender com exemplos, em vez de regras',
      intro: [
        'Um programa comum segue regras que alguém escreveu. Um **modelo** aprende sozinho, vendo exemplos. É a diferença entre dar uma receita e deixar alguém provar mil bolos até acertar o ponto.',
      ],
      visual: {
        kind: 'compare',
        columns: [
          { title: 'Programa com regras', lines: ['Alguém escreve:', '', '“Se tiver a palavra GRÁTIS, é spam.”', '', 'O golpista escreve “GR4TIS” e passa.'] },
          { title: 'Modelo treinado', tone: 'accent', lines: ['Alguém mostra milhares de e-mails, marcados “spam” ou “normal”.', '', 'O modelo descobre sozinho os sinais que se repetem.'] },
        ],
        caption: 'Dois jeitos de fazer um filtro de spam.',
      },
      body: [
        'O período em que o modelo vê exemplos e se ajusta chama-se [[treino]]. Depois dele, o modelo pronto é usado com casos novos.',
        '',
        'Neste app você vai aprender sobre um tipo específico: os modelos que aprenderam lendo **texto**.',
      ],
      takeaway: 'Um modelo aprende padrões a partir de exemplos.',
      teaches: ['inicio-modelo'],
    },
    {
      id: 'est-inicio-llm',
      title: 'O que é um LLM',
      intro: [
        'LLM é a sigla em inglês para “modelo de linguagem grande”. Ele leu uma quantidade enorme de texto e ficou muito bom em uma coisa: **continuar** o que está escrito.',
      ],
      visual: { kind: 'lab', lab: 'primeira-resposta', caption: 'As porcentagens são ilustrativas. Um modelo real escolhe entre dezenas ou centenas de milhares de opções a cada passo.' },
      body: [
        'ChatGPT, Claude e Gemini são aplicativos construídos em volta de LLMs.',
        '',
        'Quando você faz uma pergunta, o modelo não procura a resposta pronta em algum lugar. Ele escreve a continuação mais plausível, um pedacinho de cada vez. Cada pedacinho se chama [[token]].',
      ],
      check: {
        prompt: 'O que um LLM faz quando você envia uma pergunta?',
        options: ['Copia a resposta de um site', 'Escreve a continuação mais plausível', 'Procura a frase pronta entre os textos que leu'],
        correct: 1,
        why: 'Ele gera texto novo, pedaço por pedaço, com base nos padrões que aprendeu.',
      },
      takeaway: 'Um LLM escreve a continuação mais provável, pedaço por pedaço.',
      teaches: ['inicio-llm', 'inicio-geracao'],
    },
    {
      id: 'est-inicio-erros',
      title: 'Ele pode errar com voz de quem sabe',
      intro: [
        'Como o modelo busca o que **soa** certo, às vezes ele inventa. E inventa com a mesma segurança de quando acerta, como aquele amigo que nunca admite que não sabe.',
      ],
      visual: {
        kind: 'chat',
        messages: [
          { role: 'user', text: 'Que horas a padaria da minha rua abre?' },
          { role: 'model', text: 'A padaria abre às 6h, de segunda a sábado.', tone: 'bad', note: 'Inventou: ele não sabe qual é a sua rua' },
        ],
        caption: 'A frase é bem escrita e específica. Nada nela avisa que é falsa.',
      },
      body: [
        'Isso se chama [[alucinação]]. O modelo também não sabe:',
        '- o que aconteceu depois que o treino terminou;',
        '- o que está nos documentos da sua empresa;',
        '- dados do momento, como o preço de hoje.',
        '',
        'A solução é entregar essa informação junto com a pergunta. Boa parte deste curso ensina a fazer isso bem.',
      ],
      check: {
        prompt: 'O modelo deu uma resposta clara e segura. Ela está certa?',
        options: ['Sim, se estiver bem escrita', 'Talvez, é preciso conferir'],
        correct: 1,
        why: 'Escrever bem é o que ele faz de melhor. Isso não prova que o fato é verdadeiro.',
      },
      takeaway: 'Texto confiante não é prova de texto correto.',
      teaches: ['inicio-erro'],
    },
    {
      id: 'est-inicio-prompt',
      title: 'Prompt: o pedido que você faz',
      intro: [
        'Tudo o que você manda para o modelo é o [[prompt]]. Pense num colega ótimo que chegou hoje: ele é capaz, mas só sabe o que você contar.',
      ],
      visual: {
        kind: 'compare',
        columns: [
          { title: 'Pedido vago', tone: 'bad', lines: ['“Escreva um e-mail para o cliente.”', '', 'Qual cliente? Sobre o quê? Em que tom?'] },
          { title: 'Pedido claro', tone: 'good', lines: ['“Escreva um e-mail de 5 linhas para a Ana, avisando que a entrega atrasou 2 dias. Tom cordial. Ofereça frete grátis.”'] },
        ],
        caption: 'O mesmo modelo, dois pedidos. O segundo não deixa nada para adivinhar.',
      },
      body: [
        'Um bom prompt costuma dizer:',
        '1. **O que fazer**, com um verbo claro.',
        '2. **O que saber**, com os dados necessários.',
        '3. **Como entregar**, com tamanho, tom e formato.',
      ],
      takeaway: 'O modelo só sabe o que aprendeu e o que você contar.',
      teaches: ['inicio-prompt'],
    },
    {
      id: 'est-inicio-api',
      title: 'Como um aplicativo conversa com o modelo',
      intro: [
        'O modelo roda em computadores potentes de uma empresa. Seu aplicativo fala com ele pela internet, por uma [[api|API]]. É como o garçom: leva o pedido à cozinha e traz o prato.',
      ],
      visual: {
        kind: 'diagram',
        alt: 'A pessoa escreve no aplicativo; o aplicativo monta o pedido e envia ao modelo pela API; a resposta volta pelo mesmo caminho',
        width: 320,
        height: 268,
        boxes: [
          { id: 'pessoa', x: 80, y: 8, w: 160, h: 48, label: 'Pessoa', tone: 'neutral' },
          { id: 'app', x: 80, y: 110, w: 160, h: 48, label: 'Seu aplicativo', tone: 'accent' },
          { id: 'modelo', x: 80, y: 212, w: 160, h: 48, label: 'Modelo', tone: 'primary' },
        ],
        arrows: [
          { from: 'pessoa', to: 'app', label: 'pergunta' },
          { from: 'app', to: 'pessoa', label: 'resposta' },
          { from: 'app', to: 'modelo', label: 'pedido' },
          { from: 'modelo', to: 'app', label: 'texto' },
        ],
        steps: [
          { show: ['pessoa', 'app'], arrows: ['pessoa>app'], text: 'Ana escreve: “Onde está meu pedido?”' },
          { show: ['app'], text: 'O aplicativo junta as instruções da loja e os dados do pedido da Ana.' },
          { show: ['app', 'modelo'], arrows: ['app>modelo', 'modelo>app'], text: 'Ele envia tudo pela API. O modelo lê e devolve um texto.' },
          { show: ['pessoa', 'app'], arrows: ['app>pessoa'], text: 'O aplicativo confere a resposta e mostra para Ana: “Chega amanhã.”' },
        ],
        caption: 'O aplicativo fica no meio: decide o que o modelo vê e o que a pessoa recebe.',
      },
      body: [
        'Cada pedido custa um pouco de dinheiro e leva um pouco de tempo. O que você envia e o que recebe contam.',
        '',
        'O modelo não acessa seu banco de dados nem seus arquivos por conta própria. Ele só vê o que o aplicativo envia.',
      ],
      check: {
        prompt: 'O modelo não sabe o status do pedido da Ana. Quem deve fornecer esse dado?',
        options: ['O seu aplicativo, junto com a pergunta', 'O modelo, procurando no seu sistema'],
        correct: 0,
        why: 'O modelo só vê o que chega no pedido. O aplicativo busca o dado e envia.',
      },
      takeaway: 'O aplicativo monta o pedido, e o modelo responde ao que recebeu.',
      teaches: ['inicio-api', 'inicio-dados'],
    },
    {
      id: 'est-inicio-ai-engineer',
      title: 'O que faz uma pessoa AI engineer',
      intro: [
        'Criar um LLM do zero custa caríssimo, e poucas empresas fazem isso. A maioria usa modelos prontos. Quem transforma um modelo pronto em produto confiável é a pessoa [[ai engineer|AI engineer]].',
      ],
      visual: {
        kind: 'timeline',
        items: [
          { title: 'Pedir bem', text: 'Escrever prompts claros e escolher o que o modelo precisa ler.' },
          { title: 'Conectar', text: 'Ligar o modelo a documentos, buscas e ferramentas.' },
          { title: 'Medir', text: 'Testar com casos reais para saber se ele acerta.' },
          { title: 'Colocar no ar', text: 'Cuidar de custo, velocidade, segurança e falhas.' },
        ],
        caption: 'É também o caminho deste app: cada etapa vira algumas unidades da trilha.',
      },
      body: [
        'Você não precisa de matemática avançada para começar. Precisa entender como o modelo se comporta e onde ele falha.',
        '',
        '**Como usar o app:** leia os cards da unidade, faça as lições e volte em Revisar. Palavras sublinhadas mostram a explicação ao toque. A parte “Para a entrevista” pode ficar para uma segunda leitura.',
      ],
      takeaway: 'AI engineer faz um modelo pronto virar um produto confiável.',
      teaches: ['inicio-ai-engineer'],
    },
  ],
};
