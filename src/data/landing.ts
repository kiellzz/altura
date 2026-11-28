export type TipoUsuario = 'startup' | 'investidor'
export type StatusRodada = 'aberta' | 'encerrada' | 'cancelada'

export interface Segmento { id: number; nome: string }
export interface Startup { id: number; nome: string; descricao: string; segmento_id: number }
export interface Captacao {
  id: number
  startup_id: number
  valor_alvo: number
  valor_captado: number
  percentual_equity_oferecido: number
  status: StatusRodada
  data_inicio: string
  data_fim: string | null
}

export const navItems = [
  { label: 'Como funciona', href: '#como-funciona' },
  { label: 'Para startups', href: '#para-startups' },
  { label: 'Para investidores', href: '#para-investidores' },
  { label: 'Segmentos', href: '#segmentos' },
  { label: 'FAQ', href: '#faq' },
] as const

export const hero = {
  title: 'Grandes ideias merecem chegar mais alto',
  description: 'A Altura aproxima startups em captação e investidores. Apresente seus indicadores de tração, explore rodadas abertas e negocie propostas em um só lugar.',
  actions: [
    { label: 'Sou startup', helper: 'Apresente sua startup e sua rodada', href: '/cadastro/startup', type: 'startup' as TipoUsuario },
    { label: 'Sou investidor', helper: 'Explore rodadas abertas', href: '/cadastro/investidor', type: 'investidor' as TipoUsuario },
  ],
}

export const auth = {
  login: {
    eyebrow: 'Acesse sua conta',
    title: 'Entre para acompanhar suas conexões.',
    description: 'Visualize rodadas, propostas e conversas em um ambiente pensado para quem constrói e quem investe.',
    submitLabel: 'Entrar',
    alternateLabel: 'Ainda não tem conta?',
    alternateCta: 'Criar conta',
    alternateHref: '/cadastro',
    fields: [
      { id: 'email', label: 'E-mail', type: 'email', placeholder: 'voce@altura.com.br', autoComplete: 'email' },
      { id: 'password', label: 'Senha', type: 'password', placeholder: 'Sua senha', autoComplete: 'current-password' },
    ],
  },
  register: {
    eyebrow: 'Crie seu acesso',
    title: 'Comece pelo perfil certo para o seu momento.',
    description: 'Escolha como você quer usar a Altura e deixe a estrutura preparada para completar o cadastro depois.',
    submitLabel: 'Criar conta',
    alternateLabel: 'Já tem conta?',
    alternateCta: 'Entrar',
    alternateHref: '/login',
    roleLabel: 'Tipo de perfil',
    roles: [
      { type: 'startup' as TipoUsuario, label: 'Startup', description: 'Para apresentar sua tração, abrir rodadas e receber propostas.' },
      { type: 'investidor' as TipoUsuario, label: 'Investidor', description: 'Para descobrir startups em tração e enviar propostas.' },
    ],
    fields: [
      { id: 'email', label: 'E-mail', type: 'email', placeholder: 'voce@altura.com.br', autoComplete: 'email' },
      { id: 'password', label: 'Senha', type: 'password', placeholder: 'Crie uma senha', autoComplete: 'new-password' },
      { id: 'confirmPassword', label: 'Confirmar senha', type: 'password', placeholder: 'Repita a senha', autoComplete: 'new-password' },
    ],
  },
  sidePanel: {
    eyebrow: 'Altura',
    title: 'Uma entrada para dois fluxos de crescimento.',
    description: 'Tenha uma visão clara de projetos, rodadas e conexões que podem gerar novas oportunidades.',
    stats: [
      { label: 'Perfis', value: '2' },
      { label: 'Segmentos', value: '10+' },
      { label: 'Status', value: 'Match' },
    ],
  },
  backHome: 'Voltar para o início',
} as const

export const segmentos: Segmento[] = [
  { id: 1, nome: 'Finanças' }, { id: 2, nome: 'Saúde' }, { id: 3, nome: 'Educação' },
  { id: 4, nome: 'Agricultura' }, { id: 5, nome: 'Logística' }, { id: 6, nome: 'Energia e sustentabilidade' },
  { id: 7, nome: 'Alimentação' }, { id: 8, nome: 'Varejo' }, { id: 9, nome: 'Governo e impacto social' },
  { id: 10, nome: 'Software e serviços digitais' },
]

export const startupExemplo: Startup = {
  id: 1,
  nome: 'Aurora Pay',
  descricao: 'Plataforma fictícia de serviços financeiros.',
  segmento_id: 1,
}

export const captacaoExemplo: Captacao = {
  id: 1,
  startup_id: 1,
  valor_alvo: 500000,
  valor_captado: 180000,
  percentual_equity_oferecido: 7.5,
  status: 'aberta',
  data_inicio: '2026-09-01',
  data_fim: null,
}

export const tracaoExemplo = {
  mrr: 72000,
  receitaMensal: 85000,
  clientesAtivos: 68,
  crescimentoMensal: 18.5,
  evidencia: 'A base cresceu de 40 para 68 clientes pagantes nos últimos três meses.',
  localizacao: 'São Paulo · SP',
} as const

export const steps = [
  {
    number: '01',
    title: 'Monte seu perfil',
    description: 'Startups apresentam o negócio e informam indicadores de tração. Investidores registram sua tese, setores de interesse e faixa de investimento.',
  },
  {
    number: '02',
    title: 'Explore rodadas e conexões',
    description: 'Startups apresentam suas rodadas de captação. Investidores filtram oportunidades, comparam a afinidade com sua tese e podem enviar propostas.',
  },
  {
    number: '03',
    title: 'Negocie os termos',
    description: 'Na conversa, startups e investidores acompanham o histórico, trocam contrapropostas e podem aceitar ou recusar os termos recebidos.',
  },
] as const

export const audiences = [
  {
    type: 'startup' as TipoUsuario,
    eyebrow: 'Para startups',
    title: 'Mostre sua evolução e gerencie sua captação.',
    items: [
      'Informe indicadores no perfil e compartilhe marcos no Feed de Tração.',
      'Gerencie a rodada e acompanhe a meta, o valor registrado e a participação oferecida.',
      'Receba propostas e negocie os termos em uma conversa.',
      'Use a Altura Intelligence (BETA) para gerar um diagnóstico financeiro e estratégico assistido por IA.',
    ],
    cta: 'Cadastrar minha startup',
    href: '/cadastro/startup',
  },
  {
    type: 'investidor' as TipoUsuario,
    eyebrow: 'Para investidores',
    title: 'Explore rodadas de acordo com a sua tese.',
    items: [
      'Defina sua tese, seus setores de interesse e sua faixa de investimento no perfil.',
      'Filtre rodadas abertas por setor, valor, participação e pontuação de match.',
      'Consulte os indicadores informados pelas startups e acompanhe seus marcos no Feed de Tração.',
      'Envie propostas e acompanhe as respostas e contrapropostas na conversa.',
    ],
    cta: 'Cadastrar como investidor',
    href: '/cadastro/investidor',
  },
] as const

export const faqs = [
  { question: 'Quem pode se cadastrar?', answer: 'Startups com CNPJ e pelo menos um indicador positivo de tração, como clientes, receita ou pilotos ativos, e investidores com CPF. Cada conta tem um único perfil.' },
  { question: 'O que é a pontuação de match?', answer: 'É uma estimativa de afinidade entre a rodada e a tese do investidor, baseada em segmento, faixa de investimento, tração e localização. Ela ajuda a comparar oportunidades antes do envio de uma proposta.' },
  { question: 'O que preciso para cadastrar minha startup?', answer: 'Informe os dados do responsável e da empresa, incluindo CNPJ, setor e localização. Cadastre a meta e a participação oferecida na rodada, informe pelo menos um indicador positivo de tração e descreva a evidência. A própria startup fornece esses dados.' },
  { question: 'Como funciona o pagamento após o aceite?', answer: 'No momento, se trata apenas de uma simulação. O pagamento do aporte será adicionado futuramente, após o aceite da proposta. A simulação não movimenta dinheiro.' },
] as const

export const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
export const percentFormatter = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
