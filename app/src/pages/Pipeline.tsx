import { useMemo, useState } from 'react'
import { Copy, AtSign, CloudCheck, CloudUpload, Download, KanbanSquare, Plus, RefreshCw, Rows3, CalendarClock } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Person, PersonType, Stage } from '../lib/types'
import { PERSON_TYPES } from '../lib/meta'
import { Avatar, Badge, Button, Card, Empty, MenuItem, PageHeader, Popover, SearchBox, Segmented, cx } from '../components/ui'
import { backend } from '../lib/backend'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { compact, downloadCSV, money } from '../components/bits'
import { useUrlActions } from '../components/CommandPalette'
import { useToast } from '../components/Toast'
import { GHL_TYPES, pullFromGHL, syncToGHL } from '../lib/ghl'
import { fmtShort, today } from '../lib/dates'
import { LessonsPanel } from '../components/LessonsPanel'

const common = (t: PersonType): Field[] => [
  { key: 'stage_id', label: 'Etapa do pipeline', type: 'stage', personType: t, span: 1 },
  { key: 'owner', label: 'Dono do relacionamento', type: 'owner', span: 1 },
  { key: 'email', label: 'E-mail', type: 'text', span: 1 },
  { key: 'phone', label: 'WhatsApp', type: 'text', span: 1 },
]
export const PERSON_FIELDS: Record<PersonType, Field[]> = {
  influenciador: [
    { key: 'name', label: 'Nome', type: 'text', required: true, span: 1 },
    { key: 'handle', label: '@ Instagram / TikTok', type: 'text', span: 1 },
    ...common('influenciador'),
    { key: 'followers', label: 'Seguidores', type: 'number', span: 1 },
    { key: 'value', label: 'Cachê / permuta (R$)', type: 'money', span: 1 },
    { key: 'quota', label: 'Acordo', type: 'text', placeholder: 'ex.: 5 convidados pagantes = ingresso VIP; cupom 10%' },
    { key: 'notes', label: 'Notas', type: 'textarea' },
  ],
  patrocinador: [
    { key: 'name', label: 'Marca', type: 'text', required: true, span: 1 },
    { key: 'company', label: 'Contato na marca', type: 'text', span: 1 },
    ...common('patrocinador'),
    { key: 'quota', label: 'Cota', type: 'select', options: ['Master', 'Ouro', 'Prata', 'Apoio', 'Permuta'], span: 1 },
    { key: 'value', label: 'Valor (R$)', type: 'money', span: 1 },
    { key: 'notes', label: 'Contrapartidas combinadas / notas', type: 'textarea' },
  ],
  professor: [
    { key: 'name', label: 'Nome', type: 'text', required: true, span: 1 },
    { key: 'modality', label: 'Modalidade', type: 'select', options: ['Yoga', 'Breathwork', 'Banho de gelo', 'Funcional', 'Sound healing', 'Meditação', 'Pilates', 'Corrida / trilha', 'Stand-up paddle', 'Skincare', 'Palestra'], span: 1 },
    ...common('professor'),
    { key: 'handle', label: '@ Instagram', type: 'text', span: 1 },
    { key: 'value', label: 'Cachê (R$)', type: 'money', span: 1 },
    { key: 'notes', label: 'Briefing / necessidades (equipamento, som, camarim)', type: 'textarea' },
  ],
  convidado: [
    { key: 'name', label: 'Nome', type: 'text', required: true, span: 1 },
    { key: 'company', label: 'Empresa / origem', type: 'text', span: 1 },
    ...common('convidado'),
    { key: 'handle', label: '@ Instagram', type: 'text', span: 1 },
    { key: 'quota', label: 'Tipo de convite', type: 'select', options: ['VIP', 'Imprensa', 'Business Club', 'Parceiro', 'Cortesia', 'Pagante'], span: 1 },
    { key: 'notes', label: 'Notas', type: 'textarea' },
  ],
}

export default function Pipeline() {
  const { cache, insert, update, remove, event } = useStore()
  const toast = useToast()
  const [type, setType] = useState<PersonType>(() => (localStorage.getItem('roga-pipe-type') as PersonType) || 'influenciador')
  const [view, setView] = useState<'kanban' | 'tabela'>('kanban')
  const [q, setQ] = useState('')
  const [syncing, setSyncing] = useState(false)
  const ed = useEditor<Person>()
  const all = cache.people
  useUrlActions(all, (p) => { setType(p.type); ed.edit(p) }, () => ed.create({ type }))

  const stages = useMemo(() => cache.pipeline_stages.filter((s) => s.type === type), [cache.pipeline_stages, type])
  const people = all.filter((p) => p.type === type && (!q || `${p.name} ${p.handle ?? ''} ${p.company ?? ''}`.toLowerCase().includes(q.toLowerCase())))
  const mirrored = (GHL_TYPES as readonly string[]).includes(type)
  const pickType = (t: PersonType) => { setType(t); try { localStorage.setItem('roga-pipe-type', t) } catch { /* */ } }

  const moveTo = async (p: Person, stageId: string | null) => {
    if (p.stage_id === stageId) return
    await update('people', p.id, { stage_id: stageId })
    if (mirrored && p.ghl_opportunity_id) syncToGHL([p.id]).then((r) => !r.ok && toast.error('GHL não atualizado', r.message))
  }
  const save = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('people', ed.row.id, v as Partial<Person>)
    else await insert('people', { type, stage_id: stages[0]?.id ?? null, ...v } as Partial<Person>)
  }
  const syncAll = async () => {
    setSyncing(true)
    const push = await syncToGHL(people.map((p) => p.id))
    const pull = push.ok && event ? await pullFromGHL(event.id) : null
    setSyncing(false)
    if (push.ok) toast.show(push.message, { desc: pull?.message }); else toast.error('Sincronização com GHL', push.message)
  }

  const importFrom = async (fromId: string) => {
    const src = (await backend.list('people', fromId)).filter((p) => p.type === type)
    const have = new Set(all.filter((p) => p.type === type).map((p) => (p.handle || p.name).toLowerCase()))
    const fresh = src.filter((p) => !have.has((p.handle || p.name).toLowerCase()))
    if (!fresh.length) { toast.show('Nada novo para trazer dessa edição'); return }
    await insert('people', fresh.map(({ id: _id, created_at: _c, updated_at: _u, event_id: _e, ...rest }) => ({ ...rest, stage_id: stages[0]?.id ?? null, ghl_opportunity_id: null, ghl_synced_at: null })))
    toast.show(`${fresh.length} ${PERSON_TYPES.find((x) => x.value === type)!.plural.toLowerCase()} trazidos para esta edição`)
  }
  const otherEditions = cache.events.filter((e) => e.id !== event?.id)

  const t = PERSON_TYPES.find((x) => x.value === type)!
  const columns: (Stage | null)[] = [...stages, ...(people.some((p) => !p.stage_id || !stages.some((s) => s.id === p.stage_id)) ? [null] : [])]

  return (
    <>
      <PageHeader
        eyebrow="Parcerias"
        title="Pipeline de pessoas"
        subtitle={<>Influenciadores, patrocinadores, professores e convidados em funis separados. {mirrored ? <>Este funil espelha o pipeline <b>“{type === 'influenciador' ? 'Influencers' : 'Wellness'}”</b> do GHL (Roga Village).</> : 'Este funil existe só aqui no app.'}</>}
        actions={<>
          <Button variant="outline" icon={<Download className="size-4" />} onClick={() => downloadCSV(`pipeline-${type}`, people.map((p) => ({ nome: p.name, handle: p.handle, empresa: p.company, etapa: stages.find((s) => s.id === p.stage_id)?.name, email: p.email, whatsapp: p.phone, valor: p.value, seguidores: p.followers, dono: p.owner, notas: p.notes })))}>CSV</Button>
          {otherEditions.length > 0 && (
            <Popover align="right" width={280} trigger={(_, tg) => <Button variant="outline" icon={<Copy className="size-4" />} onClick={tg}>Trazer de outra edição</Button>}>
              {(close) => otherEditions.map((e) => <MenuItem key={e.id} onClick={() => { importFrom(e.id); close() }}>{e.name} · {e.edition}</MenuItem>)}
            </Popover>
          )}
          {mirrored && <Button variant="outline" disabled={syncing} icon={<RefreshCw className={cx('size-4', syncing && 'animate-spin')} />} onClick={syncAll}>Sincronizar GHL</Button>}
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => ed.create({ type, stage_id: stages[0]?.id ?? null })}>{t.label}</Button>
        </>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented value={type} onChange={pickType} options={PERSON_TYPES.map((p) => ({ value: p.value, label: p.plural, count: all.filter((x) => x.type === p.value).length }))} />
        <Segmented value={view} onChange={setView} options={[{ value: 'kanban', label: <KanbanSquare className="size-4" /> }, { value: 'tabela', label: <Rows3 className="size-4" /> }]} />
        <SearchBox value={q} onChange={setQ} className="ml-auto w-full sm:w-64" />
      </div>
      {type === 'influenciador' && <LessonsPanel areas={['Comunicação', 'Conteúdo']} defaultOpen={false} />}

      {people.length === 0 && !q ? (
        <Empty icon={<KanbanSquare className="size-5" />} title={`Nenhum ${t.label.toLowerCase()} nesta edição`} desc={mirrored ? 'Cadastre aqui ou clique em “Sincronizar GHL” para puxar as oportunidades do pipeline espelhado.' : 'Cadastre e arraste entre as etapas.'} action={<Button variant="primary" onClick={() => ed.create({ type, stage_id: stages[0]?.id ?? null })}>Adicionar {t.label.toLowerCase()}</Button>} />
      ) : view === 'kanban' ? (
        <Kanban columns={columns} people={people} stages={stages} onOpen={ed.edit} onMove={moveTo} onAdd={(sid) => ed.create({ type, stage_id: sid })} />
      ) : (
        <PeopleTable people={people} stages={stages} onOpen={ed.edit} />
      )}

      <EntityDrawer
        open={ed.open} onClose={ed.close} title={ed.isNew ? `Novo ${t.label.toLowerCase()}` : (ed.row?.name as string)}
        fields={PERSON_FIELDS[(ed.row?.type as PersonType) ?? type]} initial={ed.row as Record<string, unknown>} onSave={save}
        onDelete={ed.row?.id ? () => remove('people', ed.row!.id!) : undefined}
        extra={ed.row?.id ? <PersonExtras id={ed.row.id} /> : null}
      />
    </>
  )
}

function PersonExtras({ id }: { id: string }) {
  const { cache } = useStore()
  const p = cache.people.find((x) => x.id === id)
  const dels = cache.deliverables.filter((d) => d.person_id === id)
  const contents = cache.contents.filter((c) => c.person_id === id)
  const runs = cache.run_of_show.filter((r) => r.person_id === id)
  return (
    <div className="space-y-4 text-sm">
      <div className="rounded-xl border border-line p-3">
        <div className="mb-2 flex items-center gap-2 font-medium"><CalendarClock className="size-4" /> Entregas no Gantt ({dels.length})</div>
        {dels.length === 0 ? <div className="text-muted">Nenhuma entrega. Crie na tela Gantt.</div> : dels.map((d) => <div key={d.id} className="flex justify-between py-0.5"><span>{d.title}</span><span className="text-muted">{fmtShort(d.start_date)} → {fmtShort(d.end_date)}</span></div>)}
      </div>
      {(contents.length > 0 || runs.length > 0) && (
        <div className="rounded-xl border border-line p-3">
          <div className="mb-2 font-medium">Aparece em</div>
          {runs.map((r) => <div key={r.id} className="py-0.5">🕒 {r.start_time} · {r.title}</div>)}
          {contents.map((c) => <div key={c.id} className="py-0.5">📣 {fmtShort(c.date)} · {c.title}</div>)}
        </div>
      )}
      {p && (
        <div className="flex items-center gap-2 text-xs text-muted">
          {p.ghl_opportunity_id ? <><CloudCheck className="size-4 text-emerald-600" /> Vinculado ao GHL{p.ghl_synced_at && ` · sincronizado ${new Date(p.ghl_synced_at).toLocaleString('pt-BR')}`}</> : <><CloudUpload className="size-4" /> Ainda não enviado ao GHL</>}
        </div>
      )}
    </div>
  )
}

function Kanban({ columns, people, stages, onOpen, onMove, onAdd }: { columns: (Stage | null)[]; people: Person[]; stages: Stage[]; onOpen: (p: Person) => void; onMove: (p: Person, s: string | null) => void; onAdd: (s: string | null) => void }) {
  const { cache } = useStore()
  const [over, setOver] = useState<string | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const colOf = (p: Person) => (p.stage_id && stages.some((s) => s.id === p.stage_id) ? p.stage_id : '__none')
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-4 scroll-thin md:-mx-8 md:px-8">
      <div className="flex min-h-[60vh] gap-3">
        {columns.map((s) => {
          const key = s?.id ?? '__none'
          const list = people.filter((p) => colOf(p) === key)
          const sum = list.reduce((a, p) => a + (p.value ?? 0), 0)
          return (
            <div
              key={key}
              onDragOver={(e) => { e.preventDefault(); setOver(key) }}
              onDragLeave={() => setOver((o) => (o === key ? null : o))}
              onDrop={(e) => { e.preventDefault(); setOver(null); const p = people.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (p) onMove(p, s?.id ?? null) }}
              className={cx(`tone-${s?.color ?? 'neutral'}`, 'flex w-[272px] shrink-0 flex-col rounded-2xl bg-sunk/60 transition', over === key && 'bg-sunk ring-2 ring-[var(--t-solid)]')}
            >
              <div className="flex items-center gap-2 px-3 pb-2 pt-3">
                <span className="t-solid size-2.5 rounded-full" />
                <span className="flex-1 truncate text-sm font-semibold">{s?.name ?? 'Sem etapa'}</span>
                {s?.ghl_stage_id && <span title="Etapa espelhada no GHL"><CloudCheck className="size-3.5 text-muted" /></span>}
                <span className="rounded-full bg-card px-2 text-xs text-muted">{list.length}</span>
              </div>
              {sum > 0 && <div className="px-3 pb-2 text-xs text-muted">{money(sum)}</div>}
              <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                {list.map((p) => {
                  const next = cache.deliverables.filter((d) => d.person_id === p.id && d.status !== 'entregue').sort((a, b) => a.end_date.localeCompare(b.end_date))[0]
                  return (
                    <div
                      key={p.id}
                      draggable
                      onDragStart={(e) => { e.dataTransfer.setData('text/plain', p.id); setDrag(p.id) }}
                      onDragEnd={() => setDrag(null)}
                      onClick={() => onOpen(p)}
                      className={cx('cursor-grab rounded-xl border border-line bg-card p-3 shadow-sm transition hover:shadow-md active:cursor-grabbing', drag === p.id && 'opacity-40')}
                    >
                      <div className="flex items-start gap-2.5">
                        <Avatar name={p.name} size={30} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium leading-tight">{p.name}</div>
                          <div className="truncate text-xs text-muted">
                            {p.handle && p.handle !== p.name && <span className="inline-flex items-center gap-0.5"><AtSign className="size-3" />{p.handle.replace(/^@/, '')}</span>}
                            {(!p.handle || p.handle === p.name) && (p.company || p.modality || p.quota)}
                          </div>
                        </div>
                        {p.ghl_opportunity_id && <span title="No GHL"><CloudCheck className="size-3.5 text-emerald-600" /></span>}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {p.followers ? <Badge>{compact(p.followers)} seg.</Badge> : null}
                        {p.value ? <Badge tone="green">{money(p.value)}</Badge> : null}
                        {p.modality && <Badge tone="green">{p.modality}</Badge>}
                        {p.quota && p.type !== 'influenciador' && <Badge tone="amber">{p.quota}</Badge>}
                      </div>
                      {next && <div className={cx('mt-2 text-xs', next.end_date < today() ? 'text-red-600' : 'text-muted')}>Próx. entrega: {next.title} · {fmtShort(next.end_date)}</div>}
                      {p.notes && !next && <div className="mt-2 line-clamp-2 text-xs text-muted">{p.notes}</div>}
                      {p.owner && <div className="mt-2 flex items-center gap-1.5 text-xs text-muted"><Avatar name={p.owner} size={16} />{p.owner}</div>}
                    </div>
                  )
                })}
                <button onClick={() => onAdd(s?.id ?? null)} className="mt-auto rounded-lg py-1.5 text-sm text-muted transition hover:bg-card hover:text-ink">+ Adicionar</button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PeopleTable({ people, stages, onOpen }: { people: Person[]; stages: Stage[]; onOpen: (p: Person) => void }) {
  const { update } = useStore()
  return (
    <Card className="overflow-x-auto scroll-thin">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="text-left text-xs text-muted"><tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:font-medium"><th>Nome</th><th>Etapa</th><th>Contato</th><th className="text-right">Valor</th><th>Dono</th><th>GHL</th></tr></thead>
        <tbody>
          {people.map((p) => (
            <tr key={p.id} onClick={() => onOpen(p)} className="cursor-pointer border-t border-line hover:bg-sunk/60 [&>td]:px-4 [&>td]:py-2.5">
              <td><div className="flex items-center gap-2"><Avatar name={p.name} size={24} /><div><div className="font-medium">{p.name}</div><div className="text-xs text-muted">{p.handle ?? p.company ?? p.modality}</div></div></div></td>
              <td onClick={(e) => e.stopPropagation()}>
                <select value={p.stage_id ?? ''} onChange={(e) => update('people', p.id, { stage_id: e.target.value || null })} className="rounded-md border border-line bg-card px-2 py-1 text-xs">
                  <option value="">—</option>
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </td>
              <td className="text-xs text-muted">{[p.email, p.phone].filter(Boolean).join(' · ') || '—'}</td>
              <td className="text-right tabular-nums">{p.value ? money(p.value) : '—'}</td>
              <td className="text-xs">{p.owner ?? '—'}</td>
              <td>{p.ghl_opportunity_id ? <CloudCheck className="size-4 text-emerald-600" /> : <span className="text-xs text-muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}


