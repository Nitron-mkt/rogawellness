import { backend, uid } from './backend'
import { addDays } from './dates'
import { LESSON_CHECKLIST } from './history'
import { AB_TEMPLATE, CHECKLIST_TEMPLATE, CONTENT_TEMPLATE, RUN_TEMPLATE } from './templates'
import { EVENT_TABLES, type EventRow, type TableName } from './types'

const LESSON_BLOCK: Record<string, string> = {
  'Gestão': 'Estratégia & Financeiro', 'Compras': 'Estratégia & Financeiro', 'A&B': 'A&B',
  'Comunicação': 'Comunicação & Conteúdo', 'Equipamentos': 'Local & Infraestrutura', 'Infraestrutura': 'Local & Infraestrutura',
  'Ingressos e Vendas': 'Ingressos & Experiência', 'Patrocínio': 'Patrocínio & Ativações',
  'Programação': 'Programação & Professores', 'Recepção e Operação': 'Operação do dia',
}

export interface NewEditionInput {
  name: string; edition: string; date: string | null; venue: string; capacity: number | null; ticket_goal: number | null
  templates: { checklist: boolean; lessons: boolean; run: boolean; ab: boolean; contents: boolean }
  copyFrom?: string | null
}

/** Cria uma edição e aplica os modelos (checklist + lições do piloto, tempo e movimento, A&B, conteúdos) */
export async function createEdition(input: NewEditionInput): Promise<EventRow> {
  const [ev] = await backend.insert('events', [{
    name: input.name, edition: input.edition, date: input.date, venue: input.venue, capacity: input.capacity,
    ticket_goal: input.ticket_goal, start_time: '07:00', end_time: '18:00', status: 'planejamento', notes: null, position: Date.now() / 1e9,
  }])
  const event_id = ev.id
  const due = (off: number) => (input.date ? addDays(input.date, off) : null)

  if (input.copyFrom) {
    await copyEdition(input.copyFrom, event_id, input.date)
    return ev
  }

  if (input.templates.checklist) {
    const blocks = CHECKLIST_TEMPLATE.map((b, i) => ({ id: uid(), event_id, name: b.name, color: b.color, description: b.description, owner: null, position: i }))
    await backend.insert('blocks', blocks)
    const items = CHECKLIST_TEMPLATE.flatMap((b, bi) =>
      b.items.map((it, i) => ({
        event_id, block_id: blocks[bi].id, title: it.t, owner: null, due_date: due(it.offset), status: 'todo' as const,
        priority: it.p ?? 'media', phase: it.phase ?? (it.offset === 0 ? 'dia' : it.offset > 0 ? 'pos' : 'pre'), notes: null as string | null, feedback_id: null, position: i,
      })),
    )
    if (input.templates.lessons) {
      LESSON_CHECKLIST.forEach((l, i) => {
        const b = blocks.find((x) => x.name === (LESSON_BLOCK[l.bloco] ?? 'Operação do dia')) ?? blocks[0]
        items.push({ event_id, block_id: b.id, title: l.item, owner: null, due_date: due(-21), status: 'todo', priority: 'alta', phase: 'pre', notes: 'Lição do piloto (26/09) — ata de 29/09' as string | null, feedback_id: null, position: 100 + i })
      })
    }
    await backend.insert('checklist_items', items)
  }
  if (input.templates.run)
    await backend.insert('run_of_show', RUN_TEMPLATE.map((r, i) => ({
      event_id, start_time: r.s, end_time: r.e, title: r.t, location: r.loc, kind: r.k as never, owner: null, team: null, description: null, person_id: null, status: 'planejado' as const, position: i,
    })))
  if (input.templates.ab)
    await backend.insert('ab_items', AB_TEMPLATE.map((a, i) => ({
      event_id, moment: a.m, item: a.i, supplier: null, quantity: input.capacity, unit: 'pessoas', unit_cost: null, serve_time: null, location: null, dietary: a.dietary ?? null, status: 'cotando' as const, owner: null, sponsor_id: null, notes: null, position: i,
    })))
  if (input.templates.contents)
    await backend.insert('contents', CONTENT_TEMPLATE.map((c, i) => ({
      event_id, phase: c.ph, date: due(c.off), time: null, channel: c.ch, format: null, title: c.t, description: null, owner: null, person_id: null, status: 'ideia' as const, link: null, position: i,
    })))
  return ev
}

/** Duplica tudo de uma edição para outra, deslocando as datas pela diferença entre os dias do evento */
async function copyEdition(fromId: string, toId: string, newDate: string | null) {
  const evs = await backend.list('events')
  const src = evs.find((e) => e.id === fromId)
  const shift = src?.date && newDate ? Math.round((Date.parse(newDate) - Date.parse(src.date)) / 86400000) : 0
  const mv = (d: unknown) => (typeof d === 'string' && d ? addDays(d, shift) : d ?? null)
  const idMap = new Map<string, string>()
  const order: TableName[] = ['blocks', 'people', ...EVENT_TABLES.filter((t) => t !== 'blocks' && t !== 'people')]
  for (const t of order) {
    const rows = (await backend.list(t, fromId)) as unknown as Record<string, unknown>[]
    if (!rows.length) continue
    const copy = rows.map((r) => {
      const nid = uid()
      idMap.set(r.id as string, nid)
      const n: Record<string, unknown> = { ...r, id: nid, event_id: toId }
      delete n.created_at; delete n.updated_at
      for (const k of ['block_id', 'sponsor_id', 'person_id']) if (n[k]) n[k] = idMap.get(n[k] as string) ?? null
      for (const k of ['due_date', 'date', 'start_date', 'end_date']) if (k in n) n[k] = mv(n[k])
      if (t === 'checklist_items') n.status = 'todo'
      if (t === 'run_of_show') n.status = 'planejado'
      if (t === 'people') { n.ghl_contact_id = null; n.ghl_opportunity_id = null; n.ghl_synced_at = null }
      return n
    })
    await backend.insert(t, copy as never)
  }
}
