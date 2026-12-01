export type ID = string

export interface Base {
  id: ID
  created_at?: string
  updated_at?: string
  position?: number
}

export interface EventRow extends Base {
  name: string
  edition: string
  date: string | null
  start_time: string | null
  end_time: string | null
  venue: string | null
  capacity: number | null
  ticket_goal: number | null
  status: 'planejamento' | 'ativo' | 'encerrado'
  notes: string | null
}

export interface Block extends Base {
  event_id: ID
  name: string
  color: string
  owner: string | null
  description: string | null
}

export type ItemStatus = 'todo' | 'doing' | 'done' | 'blocked'
export type Priority = 'baixa' | 'media' | 'alta' | 'critica'
export type Phase = 'pre' | 'dia' | 'pos'

export interface ChecklistItem extends Base {
  event_id: ID
  block_id: ID
  title: string
  owner: string | null
  due_date: string | null
  status: ItemStatus
  priority: Priority
  phase: Phase
  notes: string | null
  feedback_id: ID | null
}

export interface ABItem extends Base {
  event_id: ID
  moment: string
  item: string
  supplier: string | null
  quantity: number | null
  unit: string | null
  unit_cost: number | null
  serve_time: string | null
  location: string | null
  dietary: string | null
  status: 'cotando' | 'aprovado' | 'pedido' | 'confirmado' | 'entregue'
  owner: string | null
  sponsor_id: ID | null
  notes: string | null
}

export interface Activation extends Base {
  event_id: ID
  sponsor_id: ID | null
  title: string
  what_we_do: string | null
  location: string | null
  start_time: string | null
  end_time: string | null
  deliverables: string | null
  materials: string | null
  kpi: string | null
  owner: string | null
  status: 'ideia' | 'alinhando' | 'aprovada' | 'producao' | 'pronta' | 'executada'
  notes: string | null
}

export interface RunItem extends Base {
  event_id: ID
  start_time: string
  end_time: string | null
  title: string
  location: string | null
  kind: 'aula' | 'refeicao' | 'ativacao' | 'operacao' | 'palco' | 'transicao' | 'conteudo'
  owner: string | null
  team: string | null
  description: string | null
  person_id: ID | null
  status: 'planejado' | 'ao_vivo' | 'feito' | 'atrasado'
}

export interface Content extends Base {
  event_id: ID
  phase: Phase
  date: string | null
  time: string | null
  channel: string
  format: string | null
  title: string
  description: string | null
  owner: string | null
  person_id: ID | null
  status: 'ideia' | 'roteiro' | 'producao' | 'aprovacao' | 'agendado' | 'publicado'
  link: string | null
}

export type PersonType = 'influenciador' | 'patrocinador' | 'professor' | 'convidado'

export interface Person extends Base {
  event_id: ID
  type: PersonType
  name: string
  handle: string | null
  company: string | null
  email: string | null
  phone: string | null
  stage_id: ID | null
  value: number | null
  followers: number | null
  modality: string | null
  quota: string | null
  owner: string | null
  notes: string | null
  ghl_contact_id: string | null
  ghl_opportunity_id: string | null
  ghl_synced_at: string | null
}

export interface Stage extends Base {
  type: PersonType
  name: string
  color: string
  is_won: boolean
  is_lost: boolean
  ghl_pipeline_id: string | null
  ghl_stage_id: string | null
}

export interface Deliverable extends Base {
  event_id: ID
  person_id: ID | null
  title: string
  start_date: string
  end_date: string
  status: 'planejado' | 'andamento' | 'entregue' | 'atrasado'
  owner: string | null
  notes: string | null
}

export interface Feedback extends Base {
  edition: string
  area: string
  kind: 'erro' | 'acerto' | 'sugestao'
  severity: 'baixa' | 'media' | 'alta'
  description: string
  action: string | null
  source: string | null
  status: 'aberto' | 'enderecado' | 'descartado'
  addressed_event_id: ID | null
}

export interface Member extends Base {
  email: string
  name: string
  role: 'admin' | 'editor' | 'leitor'
}

export interface Tables {
  events: EventRow
  blocks: Block
  checklist_items: ChecklistItem
  ab_items: ABItem
  activations: Activation
  run_of_show: RunItem
  contents: Content
  people: Person
  pipeline_stages: Stage
  deliverables: Deliverable
  feedbacks: Feedback
  members: Member
}
export type TableName = keyof Tables

/** Tabelas que pertencem a uma edição (filtradas por event_id) */
export const EVENT_TABLES: TableName[] = [
  'blocks', 'checklist_items', 'ab_items', 'activations', 'run_of_show', 'contents', 'people', 'deliverables',
]
export const GLOBAL_TABLES: TableName[] = ['events', 'pipeline_stages', 'feedbacks', 'members']
