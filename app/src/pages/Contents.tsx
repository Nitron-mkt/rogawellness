import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, KanbanSquare, Link2, List, Megaphone, Plus, Download } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Content } from '../lib/types'
import { CHANNELS, CONTENT_STATUS, PHASE, type Tone } from '../lib/meta'
import { addDays, dLabel, diffDays, fmtLong, fmtShort, parseISO, today, toISO } from '../lib/dates'
import { Avatar, Badge, Button, Card, Empty, OptPicker, PageHeader, SearchBox, Segmented, cx } from '../components/ui'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { useUrlActions } from '../components/CommandPalette'
import { downloadCSV } from '../components/bits'

const FIELDS: Field[] = [
  { key: 'title', label: 'Conteúdo', type: 'text', required: true },
  { key: 'phase', label: 'Fase', type: 'opt', options: PHASE, span: 1 },
  { key: 'status', label: 'Status', type: 'opt', options: CONTENT_STATUS, span: 1 },
  { key: 'date', label: 'Data de publicação', type: 'date', span: 1 },
  { key: 'time', label: 'Horário', type: 'time', span: 1 },
  { key: 'channel', label: 'Canal', type: 'select', options: CHANNELS, span: 1 },
  { key: 'format', label: 'Formato', type: 'select', options: ['Carrossel', 'Reels', 'Foto', 'Stories sequência', 'Vídeo longo', 'Texto', 'Collab'], span: 1 },
  { key: 'owner', label: 'Responsável', type: 'owner', span: 1 },
  { key: 'person_id', label: 'Influenciador / parceiro', type: 'person', span: 1 },
  { key: 'description', label: 'Roteiro / legenda / CTA', type: 'textarea' },
  { key: 'link', label: 'Link (post publicado ou arquivo)', type: 'url' },
]

const channelTone = (c: string): Tone => {
  const s = c.toLowerCase()
  if (s.includes('reels')) return 'clay'
  if (s.includes('stories')) return 'violet'
  if (s.includes('insta')) return 'amber'
  if (s.includes('whats')) return 'green'
  if (s.includes('tiktok')) return 'neutral'
  if (s.includes('mail')) return 'blue'
  return 'teal'
}

type View = 'calendario' | 'lista' | 'status'

export default function Contents() {
  const { cache, insert, update, remove, event } = useStore()
  const ed = useEditor<Content>()
  const [phase, setPhase] = useState<'all' | 'pre' | 'dia' | 'pos'>('all')
  const [view, setView] = useState<View>('lista')
  const [q, setQ] = useState('')
  const all = cache.contents
  useUrlActions(all, ed.edit, () => ed.create({ phase: 'pre', status: 'ideia', channel: 'Instagram Feed', date: today() }))

  const list = all.filter((c) => (phase === 'all' || c.phase === phase) && (!q || `${c.title} ${c.channel} ${c.description ?? ''}`.toLowerCase().includes(q.toLowerCase())))
  const save = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('contents', ed.row.id, v as Partial<Content>)
    else await insert('contents', { status: 'ideia', phase: 'pre', channel: 'Instagram Feed', ...v } as Partial<Content>)
  }
  const create = (date?: string) => ed.create({ phase: event?.date && date ? (date < event.date ? 'pre' : date === event.date ? 'dia' : 'pos') : phase === 'all' ? 'pre' : phase, status: 'ideia', channel: 'Instagram Feed', date: date ?? today() })

  const published = all.filter((c) => c.status === 'publicado').length
  const late = all.filter((c) => c.date && c.date < today() && c.status !== 'publicado').length

  return (
    <>
      <PageHeader
        eyebrow="Comunicação"
        title="Conteúdos"
        subtitle={<>Calendário de conteúdo pré, do dia e pós-evento. {published}/{all.length} publicados{late > 0 && <> · <span className="font-medium text-red-600">{late} atrasados</span></>}.</>}
        actions={<>
          <Button variant="outline" icon={<Download className="size-4" />} onClick={() => downloadCSV('conteudos', list.map((c) => ({ data: c.date, d: event?.date && c.date ? dLabel(diffDays(c.date, event.date)) : '', fase: c.phase, canal: c.channel, titulo: c.title, status: c.status, responsavel: c.owner, roteiro: c.description, link: c.link })))}>CSV</Button>
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => create()}>Conteúdo</Button>
        </>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented value={phase} onChange={setPhase} options={[{ value: 'all', label: 'Tudo', count: all.length }, ...PHASE.map((p) => ({ value: p.value as 'pre', label: p.label, count: all.filter((c) => c.phase === p.value).length }))]} />
        <Segmented value={view} onChange={setView} options={[
          { value: 'lista', label: <><List className="size-4" /> Lista</> },
          { value: 'calendario', label: <><CalendarDays className="size-4" /> Calendário</> },
          { value: 'status', label: <><KanbanSquare className="size-4" /> Status</> },
        ]} />
        <SearchBox value={q} onChange={setQ} className="ml-auto w-full sm:w-64" />
      </div>

      {all.length === 0 ? (
        <Empty icon={<Megaphone className="size-5" />} title="Calendário vazio" desc="Planeje os conteúdos pré, do dia e pós. Ao criar uma edição, o modelo padrão já sugere um calendário completo." action={<Button variant="primary" onClick={() => create()}>Criar conteúdo</Button>} />
      ) : view === 'lista' ? (
        <ListView list={list} onOpen={ed.edit} />
      ) : view === 'calendario' ? (
        <CalendarView list={list} onOpen={ed.edit} onCreate={create} />
      ) : (
        <StatusView list={list} onOpen={ed.edit} />
      )}
      <EntityDrawer open={ed.open} onClose={ed.close} title={ed.isNew ? 'Novo conteúdo' : 'Conteúdo'} fields={FIELDS} initial={ed.row as Record<string, unknown>} onSave={save} onDelete={ed.row?.id ? () => remove('contents', ed.row!.id!) : undefined} />
    </>
  )
}

function ContentLine({ c, onOpen }: { c: Content; onOpen: (c: Content) => void }) {
  const { update, cache, event } = useStore()
  const person = cache.people.find((p) => p.id === c.person_id)
  const late = c.date && c.date < today() && c.status !== 'publicado'
  return (
    <div onClick={() => onOpen(c)} className="group flex cursor-pointer items-center gap-3 border-b border-line px-4 py-2.5 transition last:border-0 hover:bg-sunk/60">
      <div className="w-16 shrink-0 text-center">
        <div className={cx('font-display text-lg leading-none', late && 'text-red-600')}>{c.date ? parseISO(c.date).getDate() : '—'}</div>
        <div className="text-[11px] text-muted">{c.date && event?.date ? dLabel(diffDays(c.date, event.date)) : c.date ? fmtShort(c.date).split(' ')[1] : ''}</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{c.title}</span>
          {c.link && <a href={c.link} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-muted hover:text-ink"><Link2 className="size-3.5" /></a>}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
          <Badge tone={channelTone(c.channel)}>{c.channel}</Badge>
          {c.format && <span>{c.format}</span>}
          {person && <span>· com {person.name}</span>}
          {c.description && <span className="hidden max-w-md truncate md:inline">· {c.description}</span>}
        </div>
      </div>
      {c.owner && <Avatar name={c.owner} size={22} />}
      <span onClick={(e) => e.stopPropagation()}><OptPicker size="sm" value={c.status} options={CONTENT_STATUS} onChange={(v) => update('contents', c.id, { status: v as Content['status'] })} /></span>
    </div>
  )
}

function ListView({ list, onOpen }: { list: Content[]; onOpen: (c: Content) => void }) {
  const groups = useMemo(() => {
    const m = new Map<string, Content[]>()
    ;[...list].sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999')).forEach((c) => {
      let k = 'Sem data'
      if (c.date) { const d = parseISO(c.date); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); k = toISO(d) }
      m.set(k, [...(m.get(k) ?? []), c])
    })
    return [...m.entries()]
  }, [list])
  return (
    <div className="space-y-4">
      {groups.map(([week, items]) => (
        <Card key={week} className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line bg-sunk/40 px-4 py-2 text-sm">
            <span className="font-medium">{week === 'Sem data' ? week : `Semana de ${fmtShort(week)} a ${fmtShort(addDays(week, 6))}`}</span>
            {week !== 'Sem data' && week <= today() && today() <= addDays(week, 6) && <Badge tone="clay">esta semana</Badge>}
            <span className="ml-auto text-xs text-muted">{items.length}</span>
          </div>
          {items.map((c) => <ContentLine key={c.id} c={c} onOpen={onOpen} />)}
        </Card>
      ))}
    </div>
  )
}

function CalendarView({ list, onOpen, onCreate }: { list: Content[]; onOpen: (c: Content) => void; onCreate: (d: string) => void }) {
  const { event } = useStore()
  const initial = event?.date ?? today()
  const [month, setMonth] = useState(() => initial.slice(0, 7) + '-01')
  const first = parseISO(month)
  const startGrid = addDays(month, -((first.getDay() + 6) % 7))
  const cells = Array.from({ length: 42 }, (_, i) => addDays(startGrid, i))
  const shift = (n: number) => { const d = parseISO(month); d.setMonth(d.getMonth() + n); setMonth(toISO(d)) }
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Button size="icon" variant="ghost" onClick={() => shift(-1)} aria-label="Mês anterior"><ChevronLeft className="size-4" /></Button>
        <div className="min-w-40 text-center font-display text-lg capitalize">{first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</div>
        <Button size="icon" variant="ghost" onClick={() => shift(1)} aria-label="Próximo mês"><ChevronRight className="size-4" /></Button>
        <Button size="sm" variant="outline" className="ml-2" onClick={() => setMonth(initial.slice(0, 7) + '-01')}>Mês do evento</Button>
      </div>
      <div className="grid grid-cols-7 border-b border-line text-center text-xs text-muted">{['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => <div key={d} className="py-2">{d}</div>)}</div>
      <div className="grid grid-cols-7">
        {cells.map((d) => {
          const items = list.filter((c) => c.date === d)
          const inMonth = d.slice(0, 7) === month.slice(0, 7)
          const isEvent = d === event?.date
          return (
            <div key={d} onDoubleClick={() => onCreate(d)} title="Duplo clique para criar" className={cx('group min-h-[104px] border-b border-r border-line p-1.5 [&:nth-child(7n)]:border-r-0', !inMonth && 'bg-sunk/40', isEvent && 'bg-[color-mix(in_srgb,var(--brand)_10%,transparent)]')}>
              <div className="mb-1 flex items-center justify-between">
                <span className={cx('grid size-6 place-items-center rounded-full text-xs', d === today() && 'bg-accent font-semibold text-white', !inMonth && 'text-muted')}>{parseISO(d).getDate()}</span>
                {isEvent && <span className="text-[10px] font-semibold uppercase text-brand">dia D</span>}
                <button onClick={() => onCreate(d)} className="text-muted opacity-0 transition group-hover:opacity-100" aria-label="Criar neste dia"><Plus className="size-3.5" /></button>
              </div>
              <div className="space-y-1">
                {items.slice(0, 3).map((c) => (
                  <button key={c.id} onClick={() => onOpen(c)} className={cx(`tone-${channelTone(c.channel)}`, 't-bg t-fg block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium', c.status === 'publicado' && 'opacity-60 line-through')}>{c.title}</button>
                ))}
                {items.length > 3 && <div className="px-1 text-[11px] text-muted">+{items.length - 3} mais</div>}
              </div>
            </div>
          )
        })}
      </div>
      <div className="px-4 py-2 text-xs text-muted">{fmtLong(event?.date)} · duplo clique num dia para criar</div>
    </Card>
  )
}

function StatusView({ list, onOpen }: { list: Content[]; onOpen: (c: Content) => void }) {
  const { update } = useStore()
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-3 scroll-thin md:-mx-8 md:px-8">
      <div className="flex gap-3">
        {CONTENT_STATUS.map((s) => {
          const items = list.filter((c) => c.status === s.value)
          return (
            <div key={s.value} onDragOver={(e) => e.preventDefault()} onDrop={(e) => update('contents', e.dataTransfer.getData('text/plain'), { status: s.value as Content['status'] })} className={cx(`tone-${s.tone}`, 'w-[260px] shrink-0 rounded-2xl bg-sunk/60 p-2')}>
              <div className="flex items-center gap-2 px-1 pb-2 pt-1 text-sm font-semibold"><span className="t-solid size-2.5 rounded-full" />{s.label}<span className="ml-auto text-xs font-normal text-muted">{items.length}</span></div>
              <div className="space-y-2">
                {items.map((c) => (
                  <div key={c.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)} onClick={() => onOpen(c)} className="cursor-grab rounded-xl border border-line bg-card p-2.5 text-sm shadow-sm hover:shadow-md">
                    <div className="font-medium leading-snug">{c.title}</div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-muted"><Badge tone={channelTone(c.channel)}>{c.channel}</Badge>{fmtShort(c.date)}</div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}


