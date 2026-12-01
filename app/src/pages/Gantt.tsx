import { useMemo, useRef, useState } from 'react'
import { GanttChart, Plus, Wand2, ZoomIn, ZoomOut, Megaphone } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Deliverable, Person, PersonType } from '../lib/types'
import { DELIVERABLE_STATUS, PERSON_TYPES, optOf } from '../lib/meta'
import { addDays, diffDays, fmtShort, monthLabel, parseISO, today, toISO, weekday } from '../lib/dates'
import { Avatar, Badge, Button, Card, Empty, PageHeader, Segmented, cx } from '../components/ui'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { useUrlActions } from '../components/CommandPalette'
import { useToast } from '../components/Toast'

const FIELDS: Field[] = [
  { key: 'title', label: 'Entrega', type: 'text', required: true, placeholder: 'ex.: Reels de divulgação' },
  { key: 'person_id', label: 'Pessoa / marca', type: 'person' },
  { key: 'start_date', label: 'Início', type: 'date', span: 1, required: true },
  { key: 'end_date', label: 'Fim / prazo', type: 'date', span: 1, required: true },
  { key: 'status', label: 'Status', type: 'opt', options: DELIVERABLE_STATUS, span: 1 },
  { key: 'owner', label: 'Quem acompanha', type: 'owner', span: 1 },
  { key: 'notes', label: 'Notas', type: 'textarea' },
]

/** Roteiros padrão por tipo (dias relativos ao evento) */
const PLAYBOOK: Record<PersonType, [string, number, number][]> = {
  influenciador: [['Briefing e acordo enviados', -35, -28], ['Conteúdo de divulgação (pré)', -21, -7], ['Cobertura no dia', 0, 0], ['Posts pós-evento + repost', 1, 4]],
  patrocinador: [['Contrato assinado', -60, -45], ['Aprovação de peças com logo', -30, -21], ['Produção da ativação', -14, -2], ['Montagem e ativação', -1, 0], ['Relatório de entrega', 3, 10]],
  professor: [['Contrato e cachê', -45, -30], ['Briefing da aula', -14, -10], ['Checagem de equipamentos', -3, -1], ['Aula no dia', 0, 0], ['Pagamento', 1, 5]],
  convidado: [['Convite', -30, -25], ['Confirmação', -14, -7], ['Guia do convidado', -4, -3], ['Presença', 0, 0], ['Agradecimento', 1, 3]],
}

const ZOOMS = [6, 14, 28]

export default function Gantt() {
  const { cache, insert, update, remove, event } = useStore()
  const toast = useToast()
  const ed = useEditor<Deliverable>()
  const [types, setTypes] = useState<PersonType[]>(['influenciador', 'patrocinador', 'professor', 'convidado'])
  const [zoom, setZoom] = useState<number | null>(null)
  const [showContents, setShowContents] = useState(false)
  const [onlyWith, setOnlyWith] = useState<'com' | 'todos'>('todos')
  const dels = cache.deliverables
  useUrlActions(dels, ed.edit, () => ed.create({ status: 'planejado', start_date: today(), end_date: addDays(today(), 7) }))

  const evDate = event?.date ?? null
  const range = useMemo(() => {
    const dates = [today(), ...dels.flatMap((d) => [d.start_date, d.end_date]), ...(evDate ? [addDays(evDate, -45), addDays(evDate, 14)] : [addDays(today(), 60)])]
    if (showContents) cache.contents.forEach((c) => c.date && dates.push(c.date))
    const s = dates.reduce((a, b) => (a < b ? a : b)), e = dates.reduce((a, b) => (a > b ? a : b))
    const start = addDays(s, -3)
    return { start, days: diffDays(e, start) + 8 }
  }, [dels, evDate, today, showContents, cache.contents]) // eslint-disable-line react-hooks/exhaustive-deps

  // zoom automático: cabe na tela quando o período é longo
  const autoZoom = range.days * ZOOMS[1] > 1150 ? 0 : 1
  const z = zoom ?? autoZoom
  const px = ZOOMS[z]
  const x = (d: string) => diffDays(d, range.start) * px
  const people = cache.people.filter((p) => types.includes(p.type))
  const rows = people
    .map((p) => ({ p, list: dels.filter((d) => d.person_id === p.id) }))
    .filter((r) => onlyWith === 'todos' || r.list.length)
  const orphan = dels.filter((d) => !d.person_id || !cache.people.some((p) => p.id === d.person_id))

  const save = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('deliverables', ed.row.id, v as Partial<Deliverable>)
    else await insert('deliverables', { status: 'planejado', ...v } as Partial<Deliverable>)
  }
  const applyPlaybook = async (p: Person) => {
    if (!evDate) { toast.error('Defina a data da edição primeiro', 'Os roteiros são calculados a partir do dia do evento.'); return }
    await insert('deliverables', PLAYBOOK[p.type].map(([t, a, b]) => ({ person_id: p.id, title: t, start_date: addDays(evDate, a), end_date: addDays(evDate, b), status: 'planejado' as const, owner: p.owner })))
    toast.show(`Roteiro padrão aplicado para ${p.name}`)
  }

  const days = Array.from({ length: range.days }, (_, i) => addDays(range.start, i))
  const LEFT = 240

  return (
    <>
      <PageHeader
        eyebrow="Parcerias"
        title="Gantt de entregas"
        subtitle="Acompanhe o que cada influenciador, patrocinador, professor e convidado precisa entregar, e quando. Arraste as barras para mudar datas; puxe a ponta para esticar."
        actions={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => ed.create({ status: 'planejado', start_date: today(), end_date: addDays(today(), 7) })}>Entrega</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {PERSON_TYPES.map((t) => (
          <button key={t.value} onClick={() => setTypes((l) => (l.includes(t.value) ? l.filter((x) => x !== t.value) : [...l, t.value]))} className={cx(`tone-${t.tone}`, 'rounded-full border px-3 py-1 text-sm transition', types.includes(t.value) ? 't-bg t-fg border-transparent font-medium' : 'border-line text-muted')}>
            {t.plural}
          </button>
        ))}
        <Segmented value={onlyWith} onChange={setOnlyWith} options={[{ value: 'todos', label: 'Todas as pessoas' }, { value: 'com', label: 'Só com entregas' }]} />
        <Button variant={showContents ? 'primary' : 'outline'} size="sm" icon={<Megaphone className="size-4" />} onClick={() => setShowContents(!showContents)}>Conteúdos</Button>
        <div className="ml-auto flex items-center gap-1">
          <Button size="icon" variant="outline" aria-label="Diminuir zoom" disabled={z === 0} onClick={() => setZoom(z - 1)}><ZoomOut className="size-4" /></Button>
          <Button size="icon" variant="outline" aria-label="Aumentar zoom" disabled={z === ZOOMS.length - 1} onClick={() => setZoom(z + 1)}><ZoomIn className="size-4" /></Button>
        </div>
      </div>

      {people.length === 0 && dels.length === 0 ? (
        <Empty icon={<GanttChart className="size-5" />} title="Nada para acompanhar ainda" desc="Cadastre pessoas no Pipeline; depois aplique o roteiro padrão de entregas para cada uma com um clique." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto scroll-thin">
            <div style={{ width: LEFT + range.days * px }} className="relative">
              {/* cabeçalho de datas */}
              <div className="sticky top-0 z-20 flex border-b border-line bg-card">
                <div className="sticky left-0 z-10 shrink-0 border-r border-line bg-card px-4 py-2 text-xs font-medium text-muted" style={{ width: LEFT }}>Pessoa · entrega</div>
                <div className="relative h-11">
                  {days.map((d) => {
                    const dt = parseISO(d)
                    const first = dt.getDate() === 1 || (d === range.start && dt.getDate() < 22)
                    const show = px >= 14 || dt.getDay() === 1
                    if (!first && !show && px < 14) return null
                    return (
                      <div key={d} className={cx('absolute top-0 h-full border-l', first ? 'border-line' : 'border-transparent')} style={{ left: x(d), width: px }}>
                        {first && <div className="absolute left-1 top-0.5 whitespace-nowrap text-[11px] font-semibold capitalize">{monthLabel(d)}</div>}
                        {show && <div className={cx('absolute bottom-1 w-full text-center text-[10px] tabular-nums', d === today() ? 'font-bold text-accent' : 'text-muted')}>{px >= 28 ? `${weekday(d)[0]}${dt.getDate()}` : dt.getDate()}</div>}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="relative">
                {/* fundo: fins de semana, hoje, dia do evento */}
                <div className="pointer-events-none absolute inset-y-0" style={{ left: LEFT, right: 0 }}>
                  {px >= 14 && days.filter((d) => [0, 6].includes(parseISO(d).getDay())).map((d) => <div key={d} className="absolute inset-y-0 bg-sunk/50" style={{ left: x(d), width: px }} />)}
                  <div className="absolute inset-y-0 z-10 w-0.5 bg-accent" style={{ left: x(today()) + px / 2 }}><span className="absolute -top-0 left-1 whitespace-nowrap rounded bg-accent px-1 text-[10px] font-semibold text-white">hoje</span></div>
                  {evDate && <div className="absolute inset-y-0 z-10 w-0.5 bg-brand" style={{ left: x(evDate) + px / 2 }}><span className="absolute top-4 left-1 whitespace-nowrap rounded bg-brand px-1 text-[10px] font-semibold text-paper">dia do evento</span></div>}
                </div>

                {showContents && (
                  <GanttRow left={LEFT} label={<span className="flex items-center gap-2 font-medium"><Megaphone className="size-4 text-muted" /> Calendário de conteúdo</span>}>
                    {cache.contents.filter((c) => c.date).map((c) => (
                      <div key={c.id} title={`${fmtShort(c.date)} · ${c.title}`} className="tone-blue t-solid absolute top-1/2 size-3 -translate-y-1/2 rotate-45 rounded-[3px]" style={{ left: x(c.date!) + px / 2 - 6 }} />
                    ))}
                  </GanttRow>
                )}

                {PERSON_TYPES.filter((t) => types.includes(t.value)).map((t) => {
                  const rs = rows.filter((r) => r.p.type === t.value)
                  if (!rs.length) return null
                  return (
                    <div key={t.value}>
                      <div className="sticky left-0 border-b border-line bg-sunk/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted" style={{ width: LEFT }}>{t.plural}</div>
                      {rs.map(({ p, list }) => (
                        <GanttRow
                          key={p.id}
                          left={LEFT}
                          label={
                            <div className="flex w-full items-center gap-2">
                              <Avatar name={p.name} size={22} />
                              <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                              {list.length === 0 && <button title="Aplicar roteiro padrão de entregas" onClick={() => applyPlaybook(p)} className="rounded p-1 text-muted hover:bg-sunk hover:text-ink"><Wand2 className="size-3.5" /></button>}
                              <button title="Nova entrega" onClick={() => ed.create({ person_id: p.id, status: 'planejado', start_date: today(), end_date: addDays(today(), 3), owner: p.owner })} className="rounded p-1 text-muted hover:bg-sunk hover:text-ink"><Plus className="size-3.5" /></button>
                            </div>
                          }
                          height={Math.max(40, list.length * 26 + 14)}
                        >
                          {list.sort((a, b) => a.start_date.localeCompare(b.start_date)).map((d, i) => <Bar key={d.id} d={d} top={7 + i * 26} x={x} px={px} onOpen={() => ed.edit(d)} />)}
                          {list.length === 0 && <div className="absolute inset-y-0 flex items-center text-xs text-muted" style={{ left: x(today()) + 12 }}>sem entregas · <button className="ml-1 underline" onClick={() => applyPlaybook(p)}>aplicar roteiro padrão</button></div>}
                        </GanttRow>
                      ))}
                    </div>
                  )
                })}
                {orphan.length > 0 && (
                  <GanttRow left={LEFT} label={<span className="text-sm text-muted">Outras entregas</span>} height={orphan.length * 26 + 14}>
                    {orphan.map((d, i) => <Bar key={d.id} d={d} top={7 + i * 26} x={x} px={px} onOpen={() => ed.edit(d)} />)}
                  </GanttRow>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 border-t border-line px-4 py-2.5 text-xs text-muted">
            {DELIVERABLE_STATUS.map((s) => <Badge key={s.value} tone={s.tone} dot>{s.label}</Badge>)}
            <span className="ml-auto">Dica: arraste a barra para mover · puxe a borda direita para mudar o prazo</span>
          </div>
        </Card>
      )}
      <EntityDrawer open={ed.open} onClose={ed.close} title={ed.isNew ? 'Nova entrega' : 'Entrega'} fields={FIELDS} initial={ed.row as Record<string, unknown>} onSave={save} onDelete={ed.row?.id ? () => remove('deliverables', ed.row!.id!) : undefined} />
    </>
  )
}

function GanttRow({ left, label, children, height = 40 }: { left: number; label: React.ReactNode; children: React.ReactNode; height?: number }) {
  return (
    <div className="flex border-b border-line/70 hover:bg-sunk/30">
      <div className="sticky left-0 z-10 flex shrink-0 items-center border-r border-line bg-card px-3" style={{ width: left, minHeight: height }}>{label}</div>
      <div className="relative flex-1" style={{ height }}>{children}</div>
    </div>
  )
}

function Bar({ d, top, x, px, onOpen }: { d: Deliverable; top: number; x: (s: string) => number; px: number; onOpen: () => void }) {
  const { update } = useStore()
  const [delta, setDelta] = useState<{ move: number; grow: number } | null>(null)
  const moved = useRef(false)
  const st = optOf(DELIVERABLE_STATUS, d.end_date < today() && d.status !== 'entregue' ? 'atrasado' : d.status)
  const left = x(d.start_date) + (delta?.move ?? 0) * px
  const width = Math.max(px, (diffDays(d.end_date, d.start_date) + 1 + (delta?.grow ?? 0)) * px)

  const startDrag = (e: React.PointerEvent, mode: 'move' | 'grow') => {
    e.stopPropagation()
    const sx = e.clientX
    moved.current = false
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const onMove = (ev: PointerEvent) => {
      const n = Math.round((ev.clientX - sx) / px)
      if (Math.abs(ev.clientX - sx) > 3) moved.current = true
      setDelta(mode === 'move' ? { move: n, grow: 0 } : { move: 0, grow: Math.max(-diffDays(d.end_date, d.start_date), n) })
    }
    const onUp = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      const n = Math.round((ev.clientX - sx) / px)
      setDelta(null)
      if (!moved.current || n === 0) return
      if (mode === 'move') update('deliverables', d.id, { start_date: addDays(d.start_date, n), end_date: addDays(d.end_date, n) })
      else update('deliverables', d.id, { end_date: toISO(new Date(Math.max(parseISO(d.start_date).getTime(), parseISO(addDays(d.end_date, n)).getTime()))) })
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
  }

  return (
    <div
      onPointerDown={(e) => startDrag(e, 'move')}
      onClick={() => { if (!moved.current) onOpen() }}
      title={`${d.title} · ${fmtShort(d.start_date)} → ${fmtShort(d.end_date)}${d.owner ? ` · ${d.owner}` : ''}`}
      className={cx(`tone-${st.tone}`, 't-bg group absolute flex h-[22px] cursor-grab touch-none items-center overflow-hidden rounded-md border-l-[3px] t-border pl-1.5 pr-2 text-[11px] font-medium shadow-sm active:cursor-grabbing', delta && 'z-20 ring-2 ring-[var(--t-solid)]')}
      style={{ top, left, width }}
    >
      <span className="t-fg truncate">{d.title}</span>
      <span onPointerDown={(e) => startDrag(e, 'grow')} className="absolute inset-y-0 right-0 w-2 cursor-ew-resize opacity-0 group-hover:bg-black/10 group-hover:opacity-100" />
    </div>
  )
}
