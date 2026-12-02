// Módulos do painel e quem pode ver cada um.
//
// Os perfis de cada módulo foram tirados das policies de RLS (SELECT) da
// tabela principal do módulo, consultadas no banco em 2026-12-02.
// Esconder um card é só conforto visual: quem protege os dados é o RLS.
// Se uma policy mudar no banco, atualize a lista aqui.

export const PERFIS = [
  'Direção',
  'Coordenação',
  'Psicologia',
  'Assistência Social',
  'Recepção',
  'Cuidador(a)',
]

const TODOS = PERFIS

// pronto: false → aparece como "Em breve".
// fontePorPerfil: quando um perfil vê o card mas não pode ler a tabela
// principal, indica de onde vêm os dados para ele (listas e seletores).
export const MODULOS = [
  {
    id: 'acolhidos',
    titulo: 'Acolhidos',
    descricao: 'Cadastro, entradas, saídas e prorrogações.',
    tabelas: ['acolhido', 'passagem', 'prorrogacao'],
    // Ficha completa (tabela acolhido): Direção, Coordenação, Psicologia,
    // Assistência Social e Recepção (RLS alterado em 2026-12-02).
    // Cuidador(a) continua vendo o card, mas lê só a view acolhido_resumo
    // (id, nome, foto_url, situacao). Isso vale para TODA lista ou seletor
    // de acolhido usado por esse perfil, inclusive em outros módulos
    // (atividades, ocorrências, passagem de turno). Use fonteAcolhidos(perfil).
    perfis: TODOS,
    fontePorPerfil: {
      'Cuidador(a)': { tabela: 'acolhido_resumo', colunas: 'id, nome, foto_url, situacao' },
    },
    pronto: false,
    icone: 'pessoas',
  },
  {
    id: 'triagem',
    titulo: 'Triagem',
    descricao: 'Registro do primeiro atendimento.',
    tabelas: ['triagem'],
    perfis: TODOS,
    pronto: false,
    icone: 'prancheta',
  },
  {
    id: 'quartos',
    titulo: 'Quartos e camas',
    descricao: 'Mapa de ocupação da casa.',
    tabelas: ['quarto', 'cama', 'ocupacao_cama'],
    perfis: TODOS,
    pronto: false,
    icone: 'cama',
  },
  {
    id: 'atividades',
    titulo: 'Atividades',
    descricao: 'Registro das atividades do dia.',
    tabelas: ['atividade', 'atividade_item'],
    perfis: TODOS,
    pronto: false,
    icone: 'check',
  },
  {
    id: 'ocorrencias',
    titulo: 'Ocorrências',
    descricao: 'Registro e acompanhamento de ocorrências.',
    tabelas: ['ocorrencia'],
    // Recepção não lê todas, mas registra e vê as que ela mesma registrou.
    perfis: TODOS,
    pronto: false,
    icone: 'alerta',
  },
  {
    id: 'turno',
    titulo: 'Passagem de turno',
    descricao: 'O que a próxima equipe precisa saber.',
    tabelas: ['troca_turno'],
    perfis: TODOS,
    pronto: false,
    icone: 'relogio',
  },
  {
    id: 'regras',
    titulo: 'Regras da casa',
    descricao: 'Regras vigentes e confirmação de leitura.',
    tabelas: ['regra', 'ciencia_regras'],
    perfis: TODOS,
    pronto: false,
    icone: 'livro',
  },
  {
    id: 'avisos',
    titulo: 'Avisos',
    descricao: 'Comunicados para a equipe.',
    tabelas: ['notificacao', 'notificacao_leitura'],
    perfis: TODOS,
    pronto: false,
    icone: 'sino',
  },
  {
    id: 'laudos',
    titulo: 'Laudos',
    descricao: 'Documentos técnicos dos acolhidos.',
    tabelas: ['laudo'],
    perfis: ['Direção', 'Coordenação', 'Psicologia', 'Assistência Social'],
    pronto: false,
    icone: 'documento',
  },
  {
    id: 'financeiro',
    titulo: 'Doações e boletos',
    descricao: 'Entradas e contas da casa.',
    tabelas: ['doacao', 'boleto'],
    perfis: ['Direção', 'Coordenação'],
    pronto: false,
    icone: 'moeda',
  },
  {
    id: 'equipe',
    titulo: 'Equipe',
    descricao: 'Cadastro de funcionários e acessos.',
    tabelas: ['funcionario'],
    // Os outros perfis só leem a própria linha.
    perfis: ['Direção'],
    pronto: false,
    icone: 'cracha',
  },
]

export const modulosDoPerfil = (perfil) => MODULOS.filter((m) => m.perfis.includes(perfil))

// De onde ler a lista de acolhidos para um perfil.
// Ex.: const { tabela, colunas } = fonteAcolhidos(perfil)
//      supabase.from(tabela).select(colunas)
export function fonteAcolhidos(perfil) {
  const acolhidos = MODULOS.find((m) => m.id === 'acolhidos')
  return acolhidos.fontePorPerfil?.[perfil] ?? { tabela: 'acolhido', colunas: '*' }
}
