import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Clock, Columns3, ListOrdered, MapPin, Plus, Radio, Users, Download, Printer } from 'lucide-react'
import { useStore } from '../lib/store'
import type { RunItem } from '../lib/types'
import { RUN_KIND, RUN_STATUS, optOf } from '../lib/meta'
import { fromMin, nowMin, toMin, today } from '../lib/dates'
import { Avatar, Badge, Button, Card, Empty, OptPicker, PageHeader, Segmented, cx } from '../components/ui'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { useUrlActions } from '../components/CommandPalette'
import { downloadCSV } from '../components/bits'

const FIELDS: Field[] = [
  { key: 'title', label: 'O que acontece', type: 'text', required: true },
  { key: 'start_time', label: 'Início', type: 'time', span: 1, required: true },
  { key: 'end_time', label: 'Fim', type: 'time', span: 1 },
  { key: 'location', label: 'Espaço', type: 'select', options: ['Recepção', 'Deck principal', 'Palco', 'Área A&B', 'Área recovery', 'Lago', 'Gramado', 'Trilha / mirante', 'Vila das marcas', 'Base operação', 'Geral'], span: 1 },
  { key: 'kind', label: 'Tipo', type: 'opt', options: RUN_KIND, span: 1 },
  { key: 'owner', label: 'Responsável (dono)', type: 'owner', span: 1 },
  { key: 'person_id', label: 'Professor / convidado', type: 'person', span: 1 },
  { key: 'team', label: 'Equipe envolvida', type: 'text', placeholder: 'ex.: 2 staff + líder + foto' },
  { key: 'description', label: 'Roteiro: começo, meio e fim / materiais', type: 'textarea' },
  { key: 'status', label: 'Status', type: 'opt', options: RUN_STATUS, span: 1 },
]

type View = 'timeline' | 'espacos' | 'live'

const dur = (r: RunItem) => (r.end_time ? toMin(r.end_time) - toMin(r.start_time) : 0)

export default function RunOfShow() {
  const { cache, insert, update, remove, event } = useStore()
  const rows = useMemo(() => [...cache.run_of_show].sort((a, b) => toMin(a.start_time) - toMin(b.start_time) || (a.position ?? 0) - (b.position ?? 0)), [cache.run_of_show])
  const ed = useEditor<RunItem>()
  const [view, setView] = useState<View>(() => (event?.date === today() ? 'live' : 'timeline'))
  useUrlActions(rows, ed.edit, () => ed.create({ kind: 'aula', status: 'planejado', start_time: rows.at(-1)?.end_time ?? '08:00' }))

  // conflitos: mesmo espaço com horários sobrepostos, ou mesma pessoa em dois lugares
  const conflicts = useMemo(() => {
    const set = new Map<string, string>()
    for (let a = 0; a < rows.length; a++) for (let b = a + 1; b < rows.length; b++) {
      const x = rows[a], y = rows[b]
      if (!x.end_time || !y.start_time) continue
      const overlap = toMin(y.start_time) < toMin(x.end_time) && toMin(x.start_time) < toMin(y.end_time ?? y.start_time)
      if (!overlap) continue
      if (x.location && x.location === y.location && x.location !== 'Geral') { set.set(x.id, `Choque de espaço com “${y.title}”`); set.set(y.id, `Choque de espaço com “${x.title}”`) }
      if (x.person_id && x.person_id === y.person_id) { set.set(x.id, `Mesma pessoa em “${y.title}”`); set.set(y.id, `Mesma pessoa em “${x.title}”`) }
    }
    return set
  }, [rows])

  const save = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('run_of_show', ed.row.id, v as Partial<RunItem>)
    else await insert('run_of_show', { status: 'planejado', kind: 'aula', ...v } as Partial<RunItem>)
  }
  const first = rows[0]?.start_time, last = rows.reduce((m, r) => Math.max(m, toMin(r.end_time ?? r.start_time)), 0)

  return (
    <>
      <PageHeader
        eyebrow="Operação"
        title="Tempo & movimento"
        subtitle="A grade minuto a minuto do dia: o que acontece, onde, com quem e quem é o dono. Choques de espaço e de pessoa aparecem em vermelho."
        actions={<>
          <Button variant="outline" icon={<Printer className="size-4" />} onClick={() => window.print()}>Imprimir</Button>
          <Button variant="outline" icon={<Download className="size-4" />} onClick={() => downloadCSV('tempo-e-movimento', rows.map((r) => ({ inicio: r.start_time, fim: r.end_time, atividade: r.title, espaco: r.location, tipo: optOf(RUN_KIND, r.kind).label, responsavel: r.owner, equipe: r.team, roteiro: r.description })))}>CSV</Button>
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => ed.create({ kind: 'aula', status: 'planejado', start_time: rows.at(-1)?.end_time ?? '08:00' })}>Item na grade</Button>
        </>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={view} onChange={setView} options={[
          { value: 'timeline', label: <><ListOrdered className="size-4" /> Roteiro</> },
          { value: 'espacos', label: <><Columns3 className="size-4" /> Por espaço</> },
          { value: 'live', label: <><Radio className="size-4" /> Ao vivo</> },
        ]} />
        {rows.length > 0 && <span className="text-sm text-muted">{first} → {fromMin(last)} · {rows.length} momentos · {new Set(rows.map((r) => r.location).filter(Boolean)).size} espaços</span>}
        {conflicts.size > 0 && <Badge tone="red"><AlertTriangle className="size-3" /> {conflicts.size} itens com conflito</Badge>}
      </div>

      {rows.length === 0 ? (
        <Empty icon={<Clock className="size-5" />} title="Grade vazia" desc="Monte a programação do dia ou aplique o modelo padrão ao criar a edição." action={<Button variant="primary" onClick={() => ed.create({ kind: 'aula', status: 'planejado', start_time: '07:00' })}>Adicionar primeiro momento</Button>} />
      ) : view === 'timeline' ? (
        <Timeline rows={rows} conflicts={conflicts} onOpen={ed.edit} />
      ) : view === 'espacos' ? (
        <BySpace rows={rows} conflicts={conflicts} onOpen={ed.edit} />
      ) : (
        <Live rows={rows} onOpen={ed.edit} />
      )}

      <EntityDrawer open={ed.open} onClose={ed.close} title={ed.isNew ? 'Novo momento' : 'Editar momento'} fields={FIELDS} initial={ed.row as Record<string, unknown>} onSave={save} onDelete={ed.row?.id ? () => remove('run_of_show', ed.row!.id!) : undefined} />
    </>
  )
}

function Timeline({ rows, conflicts, onOpen }: { rows: RunItem[]; conflicts: Map<string, string>; onOpen: (r: RunItem) => void }) {
  const { update, cache } = useStore()
  return (
    <Card className="overflow-hidden">
      {rows.map((r, i) => {
        const k = optOf(RUN_KIND, r.kind)
        const prevEnd = i > 0 ? rows[i - 1].end_time : null
        const gap = prevEnd && r.start_time ? toMin(r.start_time) - toMin(prevEnd) : 0
        const person = cache.people.find((p) => p.id === r.person_id)
        return (
          <div key={r.id}>
            {gap > 10 && <div className="border-b border-dashed border-line bg-sunk/50 px-5 py-1 text-xs text-muted">intervalo livre de {gap} min</div>}
            <div onClick={() => onOpen(r)} className={cx(`tone-${k.tone}`, 'group grid cursor-pointer grid-cols-[64px_1fr] gap-4 border-b border-line px-4 py-3 transition last:border-0 hover:bg-sunk/60 sm:grid-cols-[92px_1fr_auto]', r.status === 'feito' && 'opacity-60')}>
              <div className="relative">
                <div className="font-display text-xl leading-none tabular-nums">{r.start_time || '—'}</div>
                {r.end_time && <div className="mt-1 text-xs tabular-nums text-muted">até {r.end_time}</div>}
                {dur(r) > 0 && <div className="text-[11px] text-muted">{dur(r)} min</div>}
              </div>
              <div className="min-w-0 border-l-[3px] pl-4 t-border">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{r.title}</span>
                  <Badge tone={k.tone}>{k.label}</Badge>
                  {conflicts.has(r.id) && <Badge tone="red"><AlertTriangle className="size-3" /> {conflicts.get(r.id)}</Badge>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  {r.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{r.location}</span>}
                  {r.team && <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{r.team}</span>}
                  {person && <span>com {person.name}</span>}
                </div>
                {r.description && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{r.description}</p>}
              </div>
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1 sm:flex-col sm:items-end" onClick={(e) => e.stopPropagation()}>
                <OptPicker size="sm" value={r.status} options={RUN_STATUS} onChange={(v) => update('run_of_show', r.id, { status: v as RunItem['status'] })} />
                {r.owner ? <span className="flex items-center gap-1.5 text-xs text-muted"><Avatar name={r.owner} size={20} />{r.owner.split(' ')[0]}</span> : <span className="text-xs text-red-600/80">sem dono</span>}
              </div>
            </div>
          </div>
        )
      })}
    </Card>
  )
}

function BySpace({ rows, conflicts, onOpen }: { rows: RunItem[]; conflicts: Map<string, string>; onOpen: (r: RunItem) => void }) {
  const spaces = [...new Set(rows.map((r) => r.location || 'Sem espaço'))]
  const start = Math.floor(Math.min(...rows.map((r) => toMin(r.start_time))) / 60) * 60
  const end = Math.ceil(Math.max(...rows.map((r) => toMin(r.end_time ?? r.start_time) + 30)) / 60) * 60
  const PX = 1.3
  const hours = Array.from({ length: (end - start) / 60 + 1 }, (_, i) => start + i * 60)
  return (
    <Card className="overflow-auto scroll-thin">
      <div className="relative" style={{ minWidth: 80 + spaces.length * 170 }}>
        <div className="sticky top-0 z-10 grid border-b border-line bg-card" style={{ gridTemplateColumns: `64px repeat(${spaces.length}, minmax(160px,1fr))` }}>
          <div />
          {spaces.map((s) => <div key={s} className="truncate border-l border-line px-3 py-2.5 text-sm font-medium"><MapPin className="mr-1 inline size-3.5 text-muted" />{s}</div>)}
        </div>
        <div className="relative grid" style={{ gridTemplateColumns: `64px repeat(${spaces.length}, minmax(160px,1fr))`, height: (end - start) * PX }}>
          <div className="relative">
            {hours.map((h) => <div key={h} className="absolute right-2 -translate-y-2 text-xs tabular-nums text-muted" style={{ top: (h - start) * PX }}>{fromMin(h)}</div>)}
          </div>
          {spaces.map((s) => (
            <div key={s} className="relative border-l border-line">
              {hours.map((h) => <div key={h} className="absolute inset-x-0 border-t border-line/60" style={{ top: (h - start) * PX }} />)}
              {rows.filter((r) => (r.location || 'Sem espaço') === s).map((r) => {
                const k = optOf(RUN_KIND, r.kind)
                const top = (toMin(r.start_time) - start) * PX
                const h = Math.max(26, (dur(r) || 20) * PX - 3)
                return (
                  <button key={r.id} onClick={() => onOpen(r)} style={{ top, height: h }} className={cx(`tone-${k.tone}`, 't-bg absolute inset-x-1.5 overflow-hidden rounded-lg border-l-[3px] t-border px-2 py-1 text-left text-xs shadow-sm transition hover:brightness-95', conflicts.has(r.id) && 'ring-2 ring-red-500')}>
                    <div className="t-fg font-semibold leading-tight">{r.title}</div>
                    <div className="t-fg opacity-80">{r.start_time}{r.end_time && `–${r.end_time}`}{r.owner && ` · ${r.owner.split(' ')[0]}`}</div>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

function Live({ rows, onOpen }: { rows: RunItem[]; onOpen: (r: RunItem) => void }) {
  const { update } = useStore()
  const [now, setNow] = useState(nowMin())
  useEffect(() => { const t = setInterval(() => setNow(nowMin()), 20000); return () => clearInterval(t) }, [])
  const current = rows.filter((r) => toMin(r.start_time) <= now && now < toMin(r.end_time ?? r.start_time) + (r.end_time ? 0 : 15))
  const next = rows.filter((r) => toMin(r.start_time) > now).slice(0, 4)
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <Card className="p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-red-600"><span className="live-dot size-2.5 rounded-full bg-red-600" /> Agora · {fromMin(now)}</div>
        {current.length === 0 && <div className="py-8 text-center text-muted">Nada acontecendo neste horário. {next[0] && `Próximo: ${next[0].title} às ${next[0].start_time}.`}</div>}
        <div className="space-y-3">
          {current.map((r) => {
            const total = dur(r) || 1
            const pct = ((now - toMin(r.start_time)) / total) * 100
            const left = toMin(r.end_time ?? r.start_time) - now
            return (
              <div key={r.id} className={cx(`tone-${optOf(RUN_KIND, r.kind).tone}`, 'rounded-xl border border-line p-4')}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-2xl leading-tight">{r.title}</div>
                    <div className="mt-1 text-sm text-muted">{r.location} · {r.start_time}–{r.end_time} · dono: {r.owner ?? '—'}</div>
                  </div>
                  <div className="text-right"><div className="font-display text-3xl tabular-nums">{left}</div><div className="text-xs text-muted">min restantes</div></div>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-sunk"><div className="t-solid h-full" style={{ width: `${Math.min(100, pct)}%` }} /></div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="primary" onClick={() => update('run_of_show', r.id, { status: 'feito' })}>Marcar feito</Button>
                  <Button size="sm" variant="outline" onClick={() => update('run_of_show', r.id, { status: 'atrasado' })}>Está atrasado</Button>
                  <Button size="sm" variant="ghost" onClick={() => onOpen(r)}>Detalhes</Button>
                </div>
              </div>
            )
          })}
        </div>
      </Card>
      <Card className="p-5">
        <div className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">A seguir</div>
        {next.length === 0 && <div className="text-sm text-muted">Fim da grade 🎉</div>}
        {next.map((r) => (
          <button key={r.id} onClick={() => onOpen(r)} className="flex w-full items-center gap-3 border-b border-line py-3 text-left last:border-0">
            <div className="w-14 font-display text-lg tabular-nums">{r.start_time}</div>
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{r.title}</div><div className="truncate text-xs text-muted">{r.location} · {r.owner ?? 'sem dono'}</div></div>
            <Badge tone="neutral">em {toMin(r.start_time) - now} min</Badge>
          </button>
        ))}
      </Card>
    </div>
  )
}
