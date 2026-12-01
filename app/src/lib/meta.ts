// Rótulos, cores e opções usados em todo o app
export type Tone = 'neutral' | 'green' | 'amber' | 'red' | 'blue' | 'violet' | 'clay' | 'teal'

export interface Opt { value: string; label: string; tone: Tone }

const o = (value: string, label: string, tone: Tone): Opt => ({ value, label, tone })

export const ITEM_STATUS: Opt[] = [
  o('todo', 'A fazer', 'neutral'),
  o('doing', 'Em andamento', 'blue'),
  o('blocked', 'Travado', 'red'),
  o('done', 'Feito', 'green'),
]
export const PRIORITY: Opt[] = [
  o('baixa', 'Baixa', 'neutral'),
  o('media', 'Média', 'blue'),
  o('alta', 'Alta', 'amber'),
  o('critica', 'Crítica', 'red'),
]
export const PHASE: Opt[] = [
  o('pre', 'Pré-evento', 'violet'),
  o('dia', 'Dia do evento', 'clay'),
  o('pos', 'Pós-evento', 'teal'),
]
export const AB_STATUS: Opt[] = [
  o('cotando', 'Cotando', 'neutral'),
  o('aprovado', 'Aprovado', 'blue'),
  o('pedido', 'Pedido feito', 'violet'),
  o('confirmado', 'Confirmado', 'teal'),
  o('entregue', 'Entregue', 'green'),
]
export const AB_MOMENTS = [
  'Recepção / welcome drink', 'Café da manhã', 'Hidratação contínua', 'Pós-aula / recovery',
  'Almoço', 'Coffee break', 'Sunset / encerramento', 'Equipe e staff', 'Camarim professores',
]
export const ACTIVATION_STATUS: Opt[] = [
  o('ideia', 'Ideia', 'neutral'),
  o('alinhando', 'Alinhando c/ marca', 'amber'),
  o('aprovada', 'Aprovada', 'blue'),
  o('producao', 'Em produção', 'violet'),
  o('pronta', 'Pronta', 'teal'),
  o('executada', 'Executada', 'green'),
]
export const RUN_KIND: Opt[] = [
  o('aula', 'Aula / prática', 'green'),
  o('refeicao', 'A&B', 'amber'),
  o('ativacao', 'Ativação', 'violet'),
  o('palco', 'Palco / fala', 'clay'),
  o('operacao', 'Operação', 'neutral'),
  o('conteudo', 'Captação', 'blue'),
  o('transicao', 'Transição', 'teal'),
]
export const RUN_STATUS: Opt[] = [
  o('planejado', 'Planejado', 'neutral'),
  o('ao_vivo', 'Ao vivo', 'red'),
  o('feito', 'Feito', 'green'),
  o('atrasado', 'Atrasado', 'amber'),
]
export const CONTENT_STATUS: Opt[] = [
  o('ideia', 'Ideia', 'neutral'),
  o('roteiro', 'Roteiro', 'violet'),
  o('producao', 'Produção', 'blue'),
  o('aprovacao', 'Aprovação', 'amber'),
  o('agendado', 'Agendado', 'teal'),
  o('publicado', 'Publicado', 'green'),
]
export const CHANNELS = [
  'Instagram Feed', 'Instagram Reels', 'Instagram Stories', 'TikTok', 'WhatsApp', 'E-mail', 'Landing page', 'YouTube', 'Imprensa',
]
export const PERSON_TYPES: { value: 'influenciador' | 'patrocinador' | 'professor' | 'convidado'; label: string; plural: string; tone: Tone }[] = [
  { value: 'influenciador', label: 'Influenciador', plural: 'Influenciadores', tone: 'violet' },
  { value: 'patrocinador', label: 'Patrocinador', plural: 'Patrocinadores', tone: 'amber' },
  { value: 'professor', label: 'Professor', plural: 'Professores', tone: 'green' },
  { value: 'convidado', label: 'Convidado', plural: 'Convidados', tone: 'blue' },
]
export const DELIVERABLE_STATUS: Opt[] = [
  o('planejado', 'Planejado', 'neutral'),
  o('andamento', 'Em andamento', 'blue'),
  o('entregue', 'Entregue', 'green'),
  o('atrasado', 'Atrasado', 'red'),
]
export const FEEDBACK_KIND: Opt[] = [
  o('erro', 'Erro a evitar', 'red'),
  o('acerto', 'Acerto a repetir', 'green'),
  o('sugestao', 'Sugestão', 'blue'),
]
export const FEEDBACK_STATUS: Opt[] = [
  o('aberto', 'Não endereçado', 'amber'),
  o('enderecado', 'Endereçado', 'green'),
  o('descartado', 'Descartado', 'neutral'),
]
export const SEVERITY: Opt[] = [
  o('baixa', 'Baixa', 'neutral'),
  o('media', 'Média', 'amber'),
  o('alta', 'Alta', 'red'),
]
export const FEEDBACK_AREAS = [
  'A&B', 'Patrocínio', 'Programação', 'Operação', 'Comunicação', 'Ingressos', 'Infraestrutura', 'Experiência', 'Conteúdo', 'Outros',
]
export const BLOCK_COLORS = ['green', 'amber', 'violet', 'blue', 'clay', 'teal', 'red', 'neutral'] as const

export const optOf = (opts: Opt[], v: string | null | undefined): Opt =>
  opts.find((x) => x.value === v) ?? { value: v ?? '', label: v ?? '—', tone: 'neutral' }
