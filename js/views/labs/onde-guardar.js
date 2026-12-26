import { chat, grid } from '../figures.js';

const PLACES = [
  { id: 'conversa', label: 'Só na conversa' },
  { id: 'diario', label: 'Diário do que aconteceu' },
  { id: 'perfil', label: 'Perfil da pessoa' },
  { id: 'guia', label: 'Guia de como fazer' },
  { id: 'nenhum', label: 'Fora da memória' },
];

const FACTS = {
  estilo: {
    label: 'Respostas curtas',
    said: 'Prefiro respostas curtas.',
    lasts: true, reusable: true, safe: true,
    place: 'perfil',
    until: 'até a pessoa mudar de ideia',
    reading: 'É uma preferência estável e ajuda em **toda** conversa futura. Fica no perfil, com a data.',
  },
  ferias: {
    label: 'Férias até sexta',
    said: 'Estou de férias até sexta.',
    lasts: true, reusable: true, safe: true,
    place: 'perfil',
    until: 'até sexta, depois expira',
    reading: 'Continua útil por alguns dias, então vale guardar **com data para sumir**. Sem isso, o agente achará que as férias nunca acabam.',
  },
  falha: {
    label: 'A falha de ontem',
    said: 'A entrega de ontem voltou: faltava o número da casa.',
    lasts: true, reusable: true, safe: true,
    place: 'diario',
    until: 'até virar uma lição resumida',
    reading: 'É um **acontecimento**, com dia e causa. Na próxima entrega, o agente procura no diário e confere o endereço antes.',
  },
  passos: {
    label: 'Passos para publicar',
    said: 'Para publicar o site: rode os testes, gere a versão e avise a equipe.',
    lasts: true, reusable: true, safe: true,
    place: 'guia',
    until: 'até o processo mudar',
    reading: 'É uma **receita** que será seguida de novo. Fica num arquivo que o agente abre quando for publicar.',
  },
  botao: {
    label: 'Botão azul',
    said: 'Troque a cor deste botão para azul.',
    lasts: false, reusable: false, safe: true,
    place: 'conversa',
    until: 'até a tarefa acabar',
    reading: 'É um pedido de **agora**. Depois de feito, guardar isso só atrapalharia as próximas buscas.',
  },
  senha: {
    label: 'Senha do banco',
    said: 'A senha do banco de dados é Aurora#2024.',
    lasts: true, reusable: true, safe: false,
    place: 'nenhum',
    reading: 'Dura e seria útil, mas **não é seguro**: a memória volta ao texto que o modelo lê e pode vazar. Senha fica num cofre de senhas.',
  },
};

const answer = (yes) => (yes ? { text: 'Sim', tone: 'good' } : { text: 'Não', tone: 'bad' });

export const ondeGuardar = {
  title: 'Escolha uma frase e veja onde ela deve ficar',
  controls: [{
    id: 'fact',
    kind: 'choice',
    label: 'O que a pessoa contou ao agente',
    value: 'estilo',
    options: Object.entries(FACTS).map(([value, { label }]) => ({ value, label })),
  }],
  draw({ fact }) {
    const { said, lasts, reusable, safe, place, until, reading } = FACTS[fact];
    const html = [
      chat({ messages: [{ role: 'user', text: said }] }),
      grid({
        corner: 'Três perguntas',
        columns: ['Resposta'],
        rows: [
          { label: 'Vale depois de hoje?', cells: [answer(lasts)] },
          { label: 'Ajuda em outra conversa?', cells: [answer(reusable)] },
          { label: 'É seguro guardar?', cells: [answer(safe)] },
        ],
      }),
      grid({
        corner: 'Onde fica',
        columns: ['Por quanto tempo'],
        rows: PLACES.map(({ id, label }) => ({
          label,
          cells: [id === place ? { text: id === 'nenhum' ? 'Não gravar' : `Aqui: ${until}`, tone: id === 'nenhum' ? 'bad' : 'accent' } : '·'],
        })),
      }),
    ].join('');
    return { html, reading };
  },
};
