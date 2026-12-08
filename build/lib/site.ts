/**
 * Dados do MISMECDF — fonte única usada no HTML, no JSON-LD, no llms.txt e no rodapé.
 * Fontes: site antigo (WordPress, dez/2026) e perfil no Google Maps (endereço, horário, avaliações).
 */

export const site = {
  url: 'https://mismecdf.com.br',
  lang: 'pt-BR',
  locale: 'pt_BR',
  shortName: 'MISMECDF',
  name: 'MISMECDF',
  legalName: 'Movimento Integrado de Saúde Comunitária do Distrito Federal',
  alternateNames: ['MISMEC-DF', 'MISMEC DF', 'MISMEC', 'Movimento Integrado de Saúde Comunitária do DF'],
  description:
    'ONG de Brasília que, desde 2002, forma terapeutas comunitários no Curso de Terapia Comunitária Integrativa (TCI) e realiza Rodas de TCI gratuitas, presenciais e on-line.',
  foundingDate: '2002-03-08',
  foundingDisplay: '8 de março de 2002',
  foundingYear: 2002,
  themeColor: '#1B2340',
  phone: { display: '(61) 99651-2782', e164: '+5561996512782', wa: '5561996512782' },
  address: {
    street: 'SEPS 705/905, Conjunto B, Loja T-09',
    building: 'Centro Empresarial Mont Blanc',
    district: 'Asa Sul',
    city: 'Brasília',
    region: 'DF',
    postalCode: '70390-055',
    country: 'BR',
    full: 'SEPS 705/905, Conjunto B, Loja T-09, Centro Empresarial Mont Blanc — Asa Sul, Brasília (DF), CEP 70390-055',
  },
  geo: { lat: -15.8052949, lng: -47.9020495 },
  maps: {
    place: 'https://www.google.com/maps?cid=1277962501183802576',
    directions: 'https://www.google.com/maps/dir/?api=1&destination=-15.8052949%2C-47.9020495',
    embed:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1556.85!2d-47.9030419!3d-15.8057454!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x935a3b51720608e9%3A0x11bc3c1fb7548cd0!2sMovimento%20Integrado%20de%20Sa%C3%BAde%20Comunit%C3%A1ria%20do%20Distrito%20Federal!5e0!3m2!1spt-BR!2sbr!4v1652313801719!5m2!1spt-BR!2sbr',
  },
  hours: {
    display: 'Segunda a sexta, das 14h às 18h',
    short: 'Seg. a sex., 14h–18h',
    spec: [{ days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '14:00', closes: '18:00' }],
  },
  social: {
    instagram: 'https://www.instagram.com/mismecdf/',
    facebook: 'https://www.facebook.com/mismecdf',
    youtube: 'https://www.youtube.com/@MismecOnline',
    youtubeDepoimentos: 'https://www.youtube.com/@mismecdf1',
  },
  google: { rating: 5, count: 7, url: 'https://www.google.com/maps?cid=1277962501183802576' },
  analytics: { gtm: 'GTM-KM53V49' },
  credits: { name: 'P12 Digital', url: 'https://p12digital.com.br/' },
  abratecom: 'https://www.abratecom.org.br/',
  /** Números do site antigo (atualizados pela equipe em 2025). */
  stats: { turmas: 32, terapeutas: 1700, rodas: 36000, participantes: 640000 },
} as const;

export type WaTopic = 'geral' | 'curso' | 'roda' | 'instituicao' | 'voluntario' | 'parceria';

export const waMessages: Record<WaTopic, string> = {
  geral: 'Olá! Vim pelo site do MISMECDF e gostaria de mais informações.',
  curso: 'Olá! Vim pelo site e quero saber sobre o Curso de Terapia Comunitária Integrativa: próxima turma, investimento e inscrição.',
  roda: 'Olá! Vim pelo site e quero participar de uma Roda de Terapia Comunitária Integrativa. Quais são os próximos encontros?',
  instituicao: 'Olá! Vim pelo site e gostaria de levar uma Roda de Terapia Comunitária Integrativa para a minha instituição.',
  voluntario: 'Olá! Vim pelo site e quero ajudar o MISMECDF como voluntário(a) ou associado(a).',
  parceria: 'Olá! Vim pelo site e gostaria de conversar sobre uma parceria com o MISMECDF.',
};

export function waLink(message: string = waMessages.geral) {
  return `https://wa.me/${site.phone.wa}?text=${encodeURIComponent(message)}`;
}

export type NavLink = { label: string; href: string; short?: string };

export const nav: NavLink[] = [
  { label: 'Quem somos', href: '/quem-somos/' },
  { label: 'O que é TCI', href: '/o-que-e-terapia-comunitaria-integrativa/' },
  { label: 'Curso de TCI', href: '/curso-de-terapia-comunitaria-integrativa/' },
  { label: 'Rodas de TCI', href: '/rodas-de-terapia-comunitaria-integrativa/' },
  { label: 'Seja voluntário', href: '/seja-voluntario/' },
  { label: 'Contato', href: '/contato/' },
];

export const team = [
  { name: 'Talita de Cássia Raminelli da Silva', role: 'Presidente', img: 'equipe/talita-de-cassia-raminelli-da-silva.png' },
  { name: 'Ana Paula Barbosa França', role: 'Vice-presidente', img: 'equipe/ana-paula-barbosa-franca.png' },
  { name: 'Fátima Neri Dias', role: 'Secretária executiva', img: 'equipe/fatima-neri-dias.png' },
  { name: 'Mércia Ramos Lorentz', role: 'Conselho fiscal', img: 'equipe/mercia-ramos-lorentz.png' },
  { name: 'Domingos de Brito Filho', role: 'Conselho fiscal', img: 'equipe/domingos-de-brito-filho.png' },
];
export const teamTerm = 'Gestão 2025–2027';

export const partners = [
  { name: 'UNIEURO — Centro Universitário Euro-Americano', img: 'parceiros/unieuro-centro-universitario.png' },
  { name: 'OIM — Organização Internacional para as Migrações (Agência da ONU para as Migrações)', img: 'parceiros/oim-organizacao-internacional-para-as-migracoes.png' },
  { name: 'Clínica Flor da Manhã', img: 'parceiros/clinica-flor-da-manha.png' },
  { name: 'APSBRA — Associação Brasileira de Psiquiatria Social', img: 'parceiros/apsbra-associacao-brasileira-de-psiquiatria-social.png' },
  { name: 'Conselho de Saúde do Distrito Federal', img: 'parceiros/conselho-de-saude-do-df.png' },
  { name: 'Time Kobra', img: 'parceiros/time-kobra.png' },
  { name: 'RES — Rede de Experiências e Saberes', img: 'parceiros/res-rede-de-experiencias-e-saberes.png' },
];

/** Avaliações públicas do Google Maps (perfil do MISMECDF, nota 5,0). */
export const reviews = [
  {
    author: 'Renata França',
    when: 'Avaliação no Google',
    text: 'Participei da Roda de Terapia em comemoração aos 20 anos do MISMEC no Parque da Cidade e amei. Muito bom se sentir em um espaço seguro e acolhedor, podendo confiar em ouvir e ser ouvido, além de ser um ambiente leve, divertido e confortável!',
  },
  {
    author: 'Núcleo de Educação Permanente SRSCE',
    when: 'Avaliação no Google',
    text: 'O MISMEC é uma instituição séria, que faz trabalho voluntário lindo à comunidade. Além disso é um pólo formador de terapeutas comunitários integrativos reconhecido pela ABRATECOM. Em uma palavra descrevo a instituição como puro amor.',
  },
  {
    author: 'Ana Paula França',
    when: 'Avaliação no Google',
    text: 'O MISMECDF foi um divisor de águas na minha vida. Com uma excelente equipe profissional de formadores, terapeutas, secretaria, direção. Acolhimento maravilhoso de toda a equipe, foi uma experiência gratificante e transformadora. Parabéns à equipe MISMECDF!',
  },
  { author: 'Thaís Barbosa', when: 'Avaliação no Google', text: 'Recebi um atendimento humanizado e acolhedor. Todos deveriam conhecer o MISMECDF.' },
  { author: 'Ana Cristina da Silva Barbosa', when: 'Avaliação no Google', text: 'Foi ótima, foi o melhor lugar, muito bem acolhida.' },
];

export const videos = [
  { id: 'lOcm-I1fJxo', title: 'Curso de TCI — avaliação sobre o curso do MISMECDF', uploadDate: '2022-06-02T16:10:37-07:00', duration: 'PT49S' },
  { id: 'aS9yFHgQFYo', title: 'Curso de TCI on-line — depoimento sobre o curso do MISMECDF', uploadDate: '2022-06-02T16:20:23-07:00', duration: 'PT42S' },
  { id: 'o9-RMAA-aq4', title: 'Curso de TCI — avaliação de uma terapeuta formada pelo MISMECDF', uploadDate: '2022-06-02T16:32:37-07:00', duration: 'PT46S' },
];

/** Os cinco pilares teóricos da TCI. */
export const pillars = [
  {
    key: 'sistemico',
    name: 'Pensamento sistêmico',
    text: 'Cada pessoa faz parte de sistemas — família, comunidade, trabalho. O sofrimento é olhado no contexto em que acontece, e as saídas também nascem desse contexto.',
  },
  {
    key: 'comunicacao',
    name: 'Teoria da comunicação',
    text: 'Todo comportamento comunica. Dar palavra ao que dói transforma o sintoma em comunicação, e a comunicação em vínculo.',
  },
  {
    key: 'antropologia',
    name: 'Antropologia cultural',
    text: 'A cultura de cada grupo é fonte de identidade e de recursos: valores, saberes populares, músicas e provérbios ajudam a atravessar as dificuldades.',
  },
  {
    key: 'freire',
    name: 'Pedagogia de Paulo Freire',
    text: 'Ninguém sabe tudo e ninguém ignora tudo. Na roda, todo mundo aprende e ensina a partir da própria experiência de vida.',
  },
  {
    key: 'resiliencia',
    name: 'Resiliência',
    text: 'As dores e as superações viram saber. A roda reconhece as competências que cada pessoa desenvolveu para enfrentar as adversidades.',
  },
];

/** Etapas de uma Roda de TCI. */
export const rodaSteps = [
  { name: 'Acolhimento', text: 'O terapeuta dá as boas-vindas, celebra conquistas e aniversários, lembra as combinações da roda e propõe uma dinâmica para o grupo se aquecer.' },
  { name: 'Escolha do tema', text: 'Quem quiser conta, em poucas palavras, algo que está preocupando. O grupo escolhe junto o tema que será aprofundado naquele encontro.' },
  { name: 'Contextualização', text: 'A pessoa do tema escolhido fala mais sobre a situação, e o grupo faz perguntas para compreender melhor, sem julgar.' },
  { name: 'Problematização', text: 'O terapeuta lança uma pergunta para todos, o “mote”, e cada participante partilha como viveu algo parecido e o que fez para superar.' },
  { name: 'Encerramento', text: 'Em círculo, o grupo reconhece a coragem de quem falou e cada pessoa diz o que aprendeu e o que leva da roda para a vida.' },
];

export const rodaRules = [
  'Fazer silêncio enquanto o outro fala.',
  'Falar da própria experiência, na primeira pessoa.',
  'Não dar conselhos, não fazer sermões e não julgar.',
  'Trazer músicas, provérbios, poesias e histórias que tenham a ver com o tema.',
];

export const courseStages = [
  { name: 'Módulos teóricos e intervisões', hours: 130, mode: 'On-line', text: 'Fundamentos da TCI, seus pilares teóricos e encontros de intervisão, em que os alunos refletem juntos sobre a prática.' },
  { name: 'Vivências terapêuticas', hours: 50, mode: 'On-line', text: 'O aluno vive a roda por dentro: vivências que trabalham a própria história antes de cuidar da história dos outros.' },
  { name: 'Estágio prático', hours: 60, mode: 'On-line e presencial', text: 'Condução de 30 Rodas de TCI, sendo até 15 on-line e 15 presenciais, com acompanhamento da equipe formadora.' },
];
export const course = {
  name: 'Curso de Capacitação em Terapia Comunitária Integrativa (TCI)',
  hours: 240,
  months: 10,
  mode: 'Híbrido (on-line e presencial)',
  audience: 'Pessoas maiores de 18 anos, de qualquer escolaridade',
};

export type Faq = { q: string; a: string };

export const faqs: Record<string, Faq[]> = {
  tci: [
    {
      q: 'O que é Terapia Comunitária Integrativa (TCI)?',
      a: 'É uma prática de cuidado em grupo criada nos anos 1980 pelo psiquiatra Adalberto Barreto, na Comunidade do Pirambu, em Fortaleza (CE). As pessoas se reúnem em roda para partilhar sofrimentos, conquistas e superações e, juntas, encontrar caminhos para lidar com o dia a dia. Desde 2017 a TCI faz parte da Política Nacional de Práticas Integrativas e Complementares do SUS (PNPIC).',
    },
    {
      q: 'A Roda de TCI substitui psicoterapia ou tratamento médico?',
      a: 'Não. A TCI é uma prática integrativa e complementar: um espaço de escuta, partilha e fortalecimento de vínculos que soma ao cuidado, sem substituir acompanhamento médico ou psicológico quando ele é necessário.',
    },
    {
      q: 'Quais são os pilares teóricos da TCI?',
      a: 'São cinco: pensamento sistêmico, teoria da comunicação, antropologia cultural, pedagogia de Paulo Freire e resiliência.',
    },
    {
      q: 'Quem criou a Terapia Comunitária Integrativa?',
      a: 'O Dr. Adalberto Barreto, psiquiatra, teólogo, terapeuta de família e professor da Universidade Federal do Ceará. A metodologia nasceu na década de 1980, na Comunidade do Pirambu, em Fortaleza.',
    },
  ],
  roda: [
    {
      q: 'Quanto custa participar de uma Roda de TCI?',
      a: 'Nada. As Rodas de TCI conduzidas pelo MISMECDF são gratuitas e abertas ao público em geral.',
    },
    {
      q: 'Posso participar de uma roda on-line?',
      a: 'Sim. Desde 2020 o MISMECDF também realiza rodas virtuais, o que permite a participação de pessoas de outros estados e países. Para saber os próximos horários, chame a equipe no WhatsApp.',
    },
    {
      q: 'Preciso falar na roda?',
      a: 'Não. Cada pessoa participa do jeito que se sentir à vontade. Ouvir a experiência dos outros também faz parte do cuidado.',
    },
    {
      q: 'Minha instituição pode receber uma Roda de TCI?',
      a: 'Sim. As rodas podem acontecer em hospitais, empresas, comunidades religiosas, escolas, instituições públicas e privadas, praças e parques. Fale com a equipe para combinar.',
    },
  ],
  curso: [
    {
      q: 'Preciso ter formação na área da saúde para fazer o curso de TCI?',
      a: 'Não. O curso é aberto a pessoas maiores de 18 anos, de qualquer escolaridade, interessadas em uma abordagem de saúde comunitária.',
    },
    {
      q: 'Quanto tempo dura o curso de Terapia Comunitária Integrativa?',
      a: 'São 240 horas-aula em até 10 meses: 130 h/a on-line de módulos teóricos e intervisões, 50 h/a on-line de vivências terapêuticas e 60 h/a de estágio prático, com a condução de 30 rodas (até 15 on-line e 15 presenciais).',
    },
    {
      q: 'O curso é on-line ou presencial?',
      a: 'Híbrido. As duas primeiras etapas são on-line, e o estágio prático combina rodas on-line e presenciais.',
    },
    {
      q: 'O curso é reconhecido?',
      a: 'O MISMECDF é filiado à ABRATECOM (Associação Brasileira de Terapia Comunitária), que credencia e certifica os cursos de capacitação ministrados pelos polos formadores no Brasil e no exterior.',
    },
    {
      q: 'Como faço para me inscrever na próxima turma?',
      a: 'Chame a equipe no WhatsApp (61) 99651-2782 ou envie uma mensagem pelo formulário de contato. Você recebe as datas da próxima turma, o investimento e as condições de ingresso.',
    },
  ],
  ong: [
    {
      q: 'Onde fica o MISMECDF?',
      a: `Na ${'SEPS 705/905, Conjunto B, Loja T-09, Centro Empresarial Mont Blanc — Asa Sul, Brasília (DF), CEP 70390-055'}. O atendimento é de segunda a sexta, das 14h às 18h.`,
    },
    {
      q: 'Como posso ajudar o MISMECDF?',
      a: 'Você pode ser voluntário, associado efetivo (com contribuição financeira anual e trabalho voluntário nas atividades) ou associado colaborador benemérito (pessoa física ou jurídica que apoia projetos da ONG). Também é possível propor parcerias institucionais.',
    },
    {
      q: 'O MISMECDF é uma ONG?',
      a: 'Sim. É uma organização não governamental, sem fins lucrativos, criada em 8 de março de 2002 em Brasília para disseminar a Terapia Comunitária Integrativa.',
    },
  ],
};
