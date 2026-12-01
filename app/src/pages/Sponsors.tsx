import { useState } from 'react'
import { Clock, Gift, Handshake, MapPin, Package, Plus, Target, Building2, Pencil } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Activation, Person } from '../lib/types'
import { ACTIVATION_STATUS, optOf, type Tone } from '../lib/meta'
import { Avatar, Badge, Button, Card, Empty, OptPicker, PageHeader, Progress, Stat, cx } from '../components/ui'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { LessonsPanel } from '../components/LessonsPanel'
import { money } from '../components/bits'
import { useUrlActions } from '../components/CommandPalette'
import { PERSON_FIELDS } from './Pipeline'

const FIELDS: Field[] = [
  { key: 'title', label: 'Nome da ativação', type: 'text', required: true, placeholder: 'ex.: Spa Fitoervas pós-banho de gelo' },
  { key: 'sponsor_id', label: 'Marca', type: 'person', personType: 'patrocinador', span: 1 },
  { key: 'status', label: 'Status', type: 'opt', options: ACTIVATION_STATUS, span: 1 },
  { key: 'what_we_do', label: 'O que vamos fazer (começo, meio e fim)', type: 'textarea' },
  { key: 'location', label: 'Onde', type: 'text', span: 1 },
  { key: 'owner', label: 'Responsável no Roga', type: 'owner', span: 1 },
  { key: 'start_time', label: 'Início', type: 'time', span: 1 },
  { key: 'end_time', label: 'Fim', type: 'time', span: 1 },
  { key: 'deliverables', label: 'Contrapartidas / entregáveis para a marca', type: 'textarea', placeholder: 'logo na LP, 3 stories, menção no palco…' },
  { key: 'materials', label: 'Materiais e estrutura', type: 'textarea', placeholder: 'tenda, banner, produto, brindes…' },
  { key: 'kpi', label: 'Como medimos', type: 'text', placeholder: 'nº de amostras, leads, menções…' },
  { key: 'notes', label: 'Notas', type: 'textarea' },
]

export default function Sponsors() {
  const { cache, insert, update, remove } = useStore()
  const sponsors = cache.people.filter((p) => p.type === 'patrocinador')
  const acts = cache.activations
  const stages = cache.pipeline_stages
  const ed = useEditor<Activation>()
  const sp = useEditor<Person>()
  const [focus, setFocus] = useState<string | 'all'>('all')
  useUrlActions(acts, ed.edit, () => ed.create({ status: 'ideia' }))

  const won = (p: Person) => stages.find((s) => s.id === p.stage_id)?.is_won
  const closed = sponsors.filter(won)
  const value = closed.reduce((s, p) => s + (p.value ?? 0), 0)
  const pipelineValue = sponsors.filter((p) => !won(p) && !stages.find((s) => s.id === p.stage_id)?.is_lost).reduce((s, p) => s + (p.value ?? 0), 0)
  const ready = acts.filter((a) => a.status === 'pronta' || a.status === 'executada').length

  const groups: { sponsor: Person | null; list: Activation[] }[] = [
    ...sponsors.map((s) => ({ sponsor: s, list: acts.filter((a) => a.sponsor_id === s.id) })),
    { sponsor: null, list: acts.filter((a) => !a.sponsor_id) },
  ].filter((g) => (focus === 'all' || g.sponsor?.id === focus) && (g.sponsor || g.list.length))

  const saveAct = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('activations', ed.row.id, v as Partial<Activation>)
    else await insert('activations', { status: 'ideia', ...v } as Partial<Activation>)
  }
  const saveSponsor = async (v: Record<string, unknown>) => {
    if (sp.row?.id) await update('people', sp.row.id, v as Partial<Person>)
    else await insert('people', { type: 'patrocinador', ...v } as Partial<Person>)
  }

  return (
    <>
      <PageHeader
        eyebrow="Parcerias"
        title="Patrocínios & ativações"
        subtitle="Cada marca, o que ela recebe e o que vamos fazer com ela no dia — com dono, horário, lugar e materiais."
        actions={<>
          <Button variant="outline" icon={<Building2 className="size-4" />} onClick={() => sp.create({ type: 'patrocinador', stage_id: stages.find((s) => s.type === 'patrocinador')?.id })}>Marca</Button>
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => ed.create({ status: 'ideia', sponsor_id: focus !== 'all' ? focus : null })}>Ativação</Button>
        </>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Patrocínio fechado" value={money(value)} hint={`${closed.length} marca(s) com contrato`} tone="green" icon={<Handshake className="size-4" />} />
        <Stat label="Em negociação" value={money(pipelineValue)} hint={`${sponsors.length - closed.length} marca(s) no pipeline`} tone="amber" icon={<Target className="size-4" />} />
        <Stat label="Ativações" value={acts.length} hint={`${ready} prontas ou executadas`} />
        <Stat label="Ativações sem dono" value={acts.filter((a) => !a.owner).length} tone={acts.some((a) => !a.owner) ? 'red' : 'green'} hint="1 controller de patrocínio + dono por ativação" />
      </div>
      <LessonsPanel areas={['Patrocínio']} defaultOpen={false} />

      {sponsors.length > 0 && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 scroll-thin">
          <FilterChip active={focus === 'all'} onClick={() => setFocus('all')}>Todas as marcas</FilterChip>
          {sponsors.map((s) => <FilterChip key={s.id} active={focus === s.id} onClick={() => setFocus(s.id)}>{s.name}</FilterChip>)}
        </div>
      )}

      {groups.length === 0 ? (
        <Empty icon={<Handshake className="size-5" />} title="Nenhuma marca ainda" desc="Cadastre os patrocinadores (eles também aparecem no Pipeline) e desenhe as ativações de cada um." action={<Button variant="primary" onClick={() => sp.create({ type: 'patrocinador' })}>Cadastrar marca</Button>} />
      ) : (
        <div className="space-y-5">
          {groups.map(({ sponsor, list }) => {
            const st = stages.find((s) => s.id === sponsor?.stage_id)
            const done = list.filter((a) => a.status === 'executada' || a.status === 'pronta').length
            return (
              <section key={sponsor?.id ?? 'none'}>
                <div className="mb-2 flex flex-wrap items-center gap-3">
                  {sponsor ? <Avatar name={sponsor.name} size={32} /> : <span className="grid size-8 place-items-center rounded-full bg-sunk"><Gift className="size-4 text-muted" /></span>}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-xl">{sponsor?.name ?? 'Ativações do próprio Roga'}</h3>
                      {st && <Badge tone={st.color as Tone} dot>{st.name}</Badge>}
                      {sponsor && <Button size="icon" variant="ghost" aria-label="Editar marca" onClick={() => sp.edit(sponsor)}><Pencil className="size-3.5" /></Button>}
                    </div>
                    {sponsor && <div className="text-xs text-muted">{[sponsor.quota && `Cota: ${sponsor.quota}`, sponsor.value && money(sponsor.value), sponsor.owner && `Dono: ${sponsor.owner}`].filter(Boolean).join(' · ') || 'Defina cota, valor e dono da conta'}</div>}
                  </div>
                  {list.length > 0 && <div className="ml-auto flex w-40 items-center gap-2"><Progress value={(done / list.length) * 100} /><span className="text-xs text-muted">{done}/{list.length}</span></div>}
                </div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {list.map((a) => <ActivationCard key={a.id} a={a} onOpen={() => ed.edit(a)} />)}
                  <button onClick={() => ed.create({ status: 'ideia', sponsor_id: sponsor?.id ?? null })} className="flex min-h-[120px] items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm text-muted transition hover:border-brand-2 hover:text-ink">
                    <Plus className="size-4" /> Nova ativação{sponsor ? ` de ${sponsor.name}` : ''}
                  </button>
                </div>
              </section>
            )
          })}
        </div>
      )}

      <EntityDrawer open={ed.open} onClose={ed.close} title={ed.isNew ? 'Nova ativação' : 'Ativação'} fields={FIELDS} initial={ed.row as Record<string, unknown>} onSave={saveAct} onDelete={ed.row?.id ? () => remove('activations', ed.row!.id!) : undefined} />
      <EntityDrawer open={sp.open} onClose={sp.close} title={sp.isNew ? 'Nova marca' : 'Marca'} fields={PERSON_FIELDS.patrocinador} initial={sp.row as Record<string, unknown>} onSave={saveSponsor} onDelete={sp.row?.id ? () => remove('people', sp.row!.id!) : undefined} />
    </>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} className={cx('whitespace-nowrap rounded-full border px-3 py-1 text-sm transition', active ? 'border-brand bg-brand text-paper' : 'border-line bg-card text-muted hover:text-ink')}>{children}</button>
}

function ActivationCard({ a, onOpen }: { a: Activation; onOpen: () => void }) {
  const { update } = useStore()
  const st = optOf(ACTIVATION_STATUS, a.status)
  return (
    <Card onClick={onOpen} className={cx(`tone-${st.tone}`, 'group cursor-pointer p-4 transition hover:-translate-y-0.5 hover:shadow-md')}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 font-medium leading-snug">{a.title}</div>
        <span onClick={(e) => e.stopPropagation()}><OptPicker size="sm" value={a.status} options={ACTIVATION_STATUS} onChange={(v) => update('activations', a.id, { status: v as Activation['status'] })} /></span>
      </div>
      {a.what_we_do && <p className="mt-2 line-clamp-3 text-sm text-muted">{a.what_we_do}</p>}
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {a.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{a.location}</span>}
        {a.start_time && <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{a.start_time}{a.end_time && `–${a.end_time}`}</span>}
        {a.materials && <span className="inline-flex items-center gap-1"><Package className="size-3.5" />materiais</span>}
        {a.kpi && <span className="inline-flex items-center gap-1"><Target className="size-3.5" />{a.kpi}</span>}
      </div>
      {a.deliverables && <div className="mt-3 rounded-lg bg-sunk/70 px-2.5 py-1.5 text-xs"><span className="font-medium">Entregamos:</span> {a.deliverables}</div>}
      <div className="mt-3 flex items-center gap-2 border-t border-line pt-2.5 text-xs">
        {a.owner ? <><Avatar name={a.owner} size={20} /><span>{a.owner}</span></> : <span className="text-red-600">sem responsável</span>}
      </div>
    </Card>
  )
}
