import { useMemo, useState } from 'react'
import { ExternalLink, Lightbulb, ListPlus, Plus, Check } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Feedback } from '../lib/types'
import { FEEDBACK_AREAS, FEEDBACK_KIND, FEEDBACK_STATUS, SEVERITY, optOf } from '../lib/meta'
import { Badge, Button, Card, Empty, Label, Modal, OptPicker, PageHeader, SearchBox, Segmented, Select, Textarea, cx } from '../components/ui'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { useFeedbackToTask } from '../components/LessonsPanel'
import { useUrlActions } from '../components/CommandPalette'

const FIELDS: Field[] = [
  { key: 'description', label: 'O que aconteceu', type: 'textarea', required: true },
  { key: 'action', label: 'O que fazer na próxima', type: 'textarea' },
  { key: 'edition', label: 'Edição', type: 'text', span: 1, required: true },
  { key: 'area', label: 'Área', type: 'select', options: FEEDBACK_AREAS, span: 1, required: true },
  { key: 'kind', label: 'Tipo', type: 'opt', options: FEEDBACK_KIND, span: 1 },
  { key: 'severity', label: 'Impacto', type: 'opt', options: SEVERITY, span: 1 },
  { key: 'status', label: 'Status', type: 'opt', options: FEEDBACK_STATUS, span: 1 },
  { key: 'source', label: 'Fonte (link da ata, pesquisa…)', type: 'url' },
]

export default function Feedbacks() {
  const { cache, insert, update, remove, event } = useStore()
  const toTask = useFeedbackToTask()
  const ed = useEditor<Feedback>()
  const all = cache.feedbacks
  const editionName = event ? `${event.name} ${event.edition}` : ''
  const [area, setArea] = useState('')
  const [kind, setKind] = useState<'all' | Feedback['kind']>('all')
  const [status, setStatus] = useState('')
  const [edition, setEdition] = useState('')
  const [q, setQ] = useState('')
  const [bulk, setBulk] = useState(false)
  useUrlActions(all, ed.edit, () => ed.create({ edition: editionName, kind: 'erro', severity: 'media', status: 'aberto', area: 'Operação' }))

  const editions = [...new Set(all.map((f) => f.edition))]
  const list = all.filter((f) => (!area || f.area === area) && (kind === 'all' || f.kind === kind) && (!status || f.status === status) && (!edition || f.edition === edition) && (!q || `${f.description} ${f.action ?? ''}`.toLowerCase().includes(q.toLowerCase())))
  const byArea = useMemo(() => {
    const m = new Map<string, number>()
    all.filter((f) => f.kind !== 'acerto').forEach((f) => m.set(f.area, (m.get(f.area) ?? 0) + 1))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [all])
  const max = Math.max(1, ...byArea.map(([, n]) => n))
  const pending = all.filter((f) => f.status === 'aberto' && f.kind !== 'acerto').length
  const addressed = all.filter((f) => f.status === 'enderecado').length

  const save = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('feedbacks', ed.row.id, v as Partial<Feedback>)
    else await insert('feedbacks', { status: 'aberto', kind: 'erro', severity: 'media', ...v } as Partial<Feedback>)
  }

  return (
    <>
      <PageHeader
        eyebrow="Aprendizado"
        title="Feedbacks & lições"
        subtitle="Tudo o que deu certo e errado nas edições anteriores. Transforme cada lição em tarefa na edição atual para não repetir o erro."
        actions={<>
          <Button variant="outline" icon={<ListPlus className="size-4" />} onClick={() => setBulk(true)}>Rodada de feedback</Button>
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => ed.create({ edition: editionName, kind: 'erro', severity: 'media', status: 'aberto', area: 'Operação' })}>Feedback</Button>
        </>}
      />

      <div className="mb-5 grid gap-3 lg:grid-cols-[1fr_1fr_1.6fr]">
        <Card className="p-4">
          <div className="text-xs text-muted">Lições registradas</div>
          <div className="mt-2 font-display text-[28px] leading-none">{all.length}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">{FEEDBACK_KIND.map((k) => <Badge key={k.value} tone={k.tone}>{all.filter((f) => f.kind === k.value).length} {k.label.toLowerCase()}</Badge>)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-muted">Ainda sem ação</div>
          <div className={cx('mt-2 font-display text-[28px] leading-none', pending > 0 && 'text-amber-600')}>{pending}</div>
          <div className="mt-2 text-xs text-muted">{addressed} já viraram tarefa / foram endereçadas</div>
        </Card>
        <Card className="p-4">
          <div className="mb-2 text-xs text-muted">Onde mais erramos (erros + sugestões por área)</div>
          <div className="space-y-1.5">
            {byArea.slice(0, 5).map(([a, n]) => (
              <button key={a} onClick={() => setArea(area === a ? '' : a)} className="flex w-full items-center gap-2 text-left text-xs">
                <span className={cx('w-24 truncate', area === a && 'font-semibold')}>{a}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-sunk"><span className="tone-clay t-solid block h-full rounded-full" style={{ width: `${(n / max) * 100}%` }} /></span>
                <span className="w-5 text-right tabular-nums text-muted">{n}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented value={kind} onChange={setKind} options={[{ value: 'all', label: 'Todos' }, ...FEEDBACK_KIND.map((k) => ({ value: k.value as Feedback['kind'], label: k.label }))]} />
        <Select value={area} onChange={(e) => setArea(e.target.value)} className="w-auto"><option value="">Todas as áreas</option>{FEEDBACK_AREAS.map((a) => <option key={a}>{a}</option>)}</Select>
        <Select value={edition} onChange={(e) => setEdition(e.target.value)} className="w-auto"><option value="">Todas as edições</option>{editions.map((a) => <option key={a}>{a}</option>)}</Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto"><option value="">Qualquer status</option>{FEEDBACK_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</Select>
        <SearchBox value={q} onChange={setQ} className="ml-auto w-full sm:w-64" />
      </div>

      {list.length === 0 ? (
        <Empty icon={<Lightbulb className="size-5" />} title="Nenhum feedback com esses filtros" desc="Depois de cada edição, faça uma rodada de feedback com a equipe e registre aqui." action={<Button variant="primary" onClick={() => setBulk(true)}>Rodada de feedback</Button>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((f) => {
            const k = optOf(FEEDBACK_KIND, f.kind)
            return (
              <Card key={f.id} onClick={() => ed.edit(f)} className={cx(`tone-${k.tone}`, 'flex cursor-pointer flex-col border-l-4 t-border p-4 transition hover:shadow-md', f.status === 'descartado' && 'opacity-50')}>
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <Badge tone={k.tone}>{k.label}</Badge>
                  <Badge>{f.area}</Badge>
                  {f.severity === 'alta' && f.kind !== 'acerto' && <Badge tone="red">impacto alto</Badge>}
                </div>
                <p className="text-[14px] leading-snug">{f.description}</p>
                {f.action && <p className="mt-2 rounded-lg bg-sunk/70 px-2.5 py-1.5 text-sm"><span className="font-medium">Próxima vez:</span> {f.action}</p>}
                <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-muted" onClick={(e) => e.stopPropagation()}>
                  <span className="truncate">{f.edition}</span>
                  {f.source && <a href={f.source} target="_blank" rel="noreferrer" title="Abrir fonte" className="hover:text-ink"><ExternalLink className="size-3.5" /></a>}
                  <span className="ml-auto" />
                  {f.kind !== 'acerto' && f.status === 'aberto' ? (
                    <Button size="sm" variant="outline" icon={<Plus className="size-3.5" />} onClick={() => toTask(f)}>Virar tarefa</Button>
                  ) : f.status === 'enderecado' ? (
                    <Badge tone="green"><Check className="size-3" /> endereçado</Badge>
                  ) : (
                    <OptPicker size="sm" value={f.status} options={FEEDBACK_STATUS} onChange={(v) => update('feedbacks', f.id, { status: v as Feedback['status'] })} />
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <EntityDrawer open={ed.open} onClose={ed.close} title={ed.isNew ? 'Novo feedback' : 'Feedback'} fields={FIELDS} initial={ed.row as Record<string, unknown>} onSave={save} onDelete={ed.row?.id ? () => remove('feedbacks', ed.row!.id!) : undefined} />
      <BulkFeedback open={bulk} onClose={() => setBulk(false)} edition={editionName} />
    </>
  )
}

/** Rodada de feedback: cole uma linha por feedback, já classificando área e tipo */
function BulkFeedback({ open, onClose, edition }: { open: boolean; onClose: () => void; edition: string }) {
  const { insert } = useStore()
  const [text, setText] = useState('')
  const [area, setArea] = useState('Operação')
  const [kind, setKind] = useState<Feedback['kind']>('erro')
  const [ed, setEd] = useState(edition)
  const lines = text.split('\n').map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean)
  const submit = async () => {
    await insert('feedbacks', lines.map((l) => {
      const [desc, action] = l.split(/\s*(?:->|→|=>)\s*/)
      return { description: desc, action: action ?? null, edition: ed, area, kind, severity: 'media' as const, status: 'aberto' as const, source: null, addressed_event_id: null }
    }))
    setText(''); onClose()
  }
  return (
    <Modal open={open} onClose={onClose} title="Rodada de feedback" width={560} footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={!lines.length} onClick={submit}>Registrar {lines.length || ''}</Button></>}>
      <p className="mb-3 text-sm text-muted">Uma linha por feedback. Use <code className="rounded bg-sunk px-1">→</code> para separar o que aconteceu do que fazer na próxima.</p>
      <div className="mb-3 grid grid-cols-3 gap-2">
        <label><Label>Edição</Label><input value={ed} onChange={(e) => setEd(e.target.value)} className="h-9 w-full rounded-lg border border-line bg-card px-2 text-sm" /></label>
        <label><Label>Área</Label><Select value={area} onChange={(e) => setArea(e.target.value)}>{FEEDBACK_AREAS.map((a) => <option key={a}>{a}</option>)}</Select></label>
        <label><Label>Tipo</Label><Select value={kind} onChange={(e) => setKind(e.target.value as Feedback['kind'])}>{FEEDBACK_KIND.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</Select></label>
      </div>
      <Textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Almoço atrasou 40 min → alinhar horário por escrito com a cozinha\nFila no credenciamento → 2 pontos de check-in e lista impressa'} />
    </Modal>
  )
}
