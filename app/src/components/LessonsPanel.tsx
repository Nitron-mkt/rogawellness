import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Lightbulb, Plus, Check } from 'lucide-react'
import { useStore } from '../lib/store'
import { FEEDBACK_KIND, optOf } from '../lib/meta'
import type { Feedback } from '../lib/types'
import { Badge, Button, Card, cx } from './ui'
import { addDays } from '../lib/dates'

/** Transforma um feedback em tarefa no checklist da edição atual e marca como endereçado */
export function useFeedbackToTask() {
  const { cache, insert, update, event } = useStore()
  return async (f: Feedback) => {
    const areaToBlock: Record<string, string> = {
      'A&B': 'A&B', 'Patrocínio': 'Patrocínio', 'Programação': 'Programação', 'Operação': 'Operação', 'Comunicação': 'Comunicação',
      'Ingressos': 'Ingressos', 'Infraestrutura': 'Infraestrutura', 'Experiência': 'Ingressos', 'Conteúdo': 'Comunicação',
    }
    const key = areaToBlock[f.area] ?? 'Operação'
    let block = cache.blocks.find((b) => b.name.includes(key)) ?? cache.blocks[0]
    if (!block) [block] = await insert('blocks', { name: 'Lições aplicadas', color: 'amber', description: 'Tarefas criadas a partir de feedbacks', owner: null })
    await insert('checklist_items', {
      block_id: block.id, title: f.action || f.description, status: 'todo', priority: f.severity === 'alta' ? 'alta' : 'media', phase: 'pre',
      due_date: event?.date ? addDays(event.date, -21) : null, notes: `Lição (${f.edition}): ${f.description}`, feedback_id: f.id, owner: null,
    })
    await update('feedbacks', f.id, { status: 'enderecado', addressed_event_id: event?.id ?? null })
  }
}

/** Caixa "Para não errar de novo": lições de edições anteriores relevantes para a tela atual */
export function LessonsPanel({ areas, defaultOpen = true }: { areas: string[]; defaultOpen?: boolean }) {
  const { cache } = useStore()
  const toTask = useFeedbackToTask()
  const [open, setOpen] = useState(defaultOpen)
  const list = cache.feedbacks.filter((f) => areas.includes(f.area) && f.status !== 'descartado')
  if (!list.length) return null
  const pending = list.filter((f) => f.status === 'aberto' && f.kind !== 'acerto')
  return (
    <Card className="mb-5 overflow-hidden border-amber-300/60 bg-gradient-to-br from-amber-50/80 to-card dark:from-amber-950/20">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="grid size-8 place-items-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"><Lightbulb className="size-4" /></span>
        <div className="flex-1">
          <div className="font-medium">Para não errar de novo · {areas.join(', ')}</div>
          <div className="text-xs text-muted">{list.length} lições das edições anteriores · {pending.length} ainda sem ação nesta edição</div>
        </div>
        <ChevronDown className={cx('size-4 text-muted transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="grid gap-2 px-4 pb-4 md:grid-cols-2">
          {list.slice(0, 8).map((f) => {
            const k = optOf(FEEDBACK_KIND, f.kind)
            return (
              <div key={f.id} className="flex gap-3 rounded-xl border border-line bg-card p-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5"><Badge tone={k.tone}>{k.label}</Badge><span className="text-[11px] text-muted">{f.edition}</span></div>
                  <div className="text-sm">{f.description}</div>
                  {f.action && <div className="mt-1 text-xs text-muted">→ {f.action}</div>}
                </div>
                {f.status === 'enderecado' ? (
                  <Badge tone="green" className="self-start"><Check className="size-3" /> virou tarefa</Badge>
                ) : f.kind !== 'acerto' ? (
                  <Button size="sm" variant="outline" className="self-start" icon={<Plus className="size-3.5" />} onClick={() => toTask(f)}>Tarefa</Button>
                ) : null}
              </div>
            )
          })}
          {list.length > 8 && <Link to="/feedbacks" className="text-sm font-medium text-brand-2 hover:underline">Ver todas as {list.length} lições →</Link>}
        </div>
      )}
    </Card>
  )
}
