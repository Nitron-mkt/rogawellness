import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CalendarRange, CheckCircle2, Clock, Lightbulb, MapPin, Megaphone, Plus, Users } from 'lucide-react'
import { useStore } from '../lib/store'
import { PERSON_TYPES, type Tone } from '../lib/meta'
import { diffDays, fmtLong, fmtShort, relDay, today, toMin } from '../lib/dates'
import { Avatar, Badge, Button, Card, Progress, Ring, cx } from '../components/ui'
import { CheckCircle, DueBadge } from '../components/bits'

export default function Dashboard() {
  const { cache, event, update } = useStore()
  const nav = useNavigate()
  if (!event) return <Welcome />

  const items = cache.checklist_items
  const done = items.filter((i) => i.status === 'done').length
  const pct = items.length ? (done / items.length) * 100 : 0
  const d = event.date ? diffDays(event.date, today()) : null
  const t = today()
  const urgent = items.filter((i) => i.status !== 'done' && i.due_date && diffDays(i.due_date, t) <= 7).sort((a, b) => a.due_date!.localeCompare(b.due_date!)).slice(0, 8)
  const nextContents = cache.contents.filter((c) => c.status !== 'publicado' && c.date && c.date >= t).sort((a, b) => a.date!.localeCompare(b.date!)).slice(0, 5)
  const run = [...cache.run_of_show].sort((a, b) => toMin(a.start_time) - toMin(b.start_time))
  const pendingLessons = cache.feedbacks.filter((f) => f.status === 'aberto' && f.kind !== 'acerto').length

  const risks: { label: string; n: number; to: string; tone: Tone }[] = ([
    { label: 'tarefas atrasadas', n: items.filter((i) => i.status !== 'done' && i.due_date && i.due_date < t).length, to: '/checklists', tone: 'red' },
    { label: 'tarefas travadas', n: items.filter((i) => i.status === 'blocked').length, to: '/checklists', tone: 'red' },
    { label: 'tarefas sem responsável', n: items.filter((i) => !i.owner && i.status !== 'done').length, to: '/checklists', tone: 'amber' },
    { label: 'momentos da grade sem dono', n: run.filter((r) => !r.owner).length, to: '/tempo-e-movimento', tone: 'amber' },
    { label: 'itens de A&B sem horário combinado', n: cache.ab_items.filter((a) => !a.serve_time).length, to: '/ab', tone: 'amber' },
    { label: 'ativações sem responsável', n: cache.activations.filter((a) => !a.owner).length, to: '/patrocinios', tone: 'amber' },
    { label: 'entregas de parceiros atrasadas', n: cache.deliverables.filter((x) => x.status !== 'entregue' && x.end_date < t).length, to: '/gantt', tone: 'red' },
    { label: 'conteúdos atrasados', n: cache.contents.filter((c) => c.status !== 'publicado' && c.date && c.date < t).length, to: '/conteudos', tone: 'red' },
    { label: 'lições ainda sem ação', n: pendingLessons, to: '/feedbacks', tone: 'violet' },
  ] as { label: string; n: number; to: string; tone: Tone }[]).filter((r) => r.n > 0)
  if (event.status !== 'encerrado' && cache.ab_items.length && !cache.ab_items.some((a) => /hidrat|água/i.test(`${a.moment} ${a.item}`)))
    risks.unshift({ label: 'sem ponto de hidratação no A&B (erro do piloto!)', n: 1, to: '/ab', tone: 'red' })

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1f3a2e] p-6 text-[#f3ead8] md:p-8">
        <svg className="pointer-events-none absolute -right-10 -top-10 size-72 opacity-[.08]" viewBox="0 0 64 64"><path d="M32 4c-14 14-21 26-21 38a21 21 0 0 0 42 0C53 30 46 18 32 4z" fill="currentColor" /></svg>
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[.18em] text-[#e39a74]">{event.edition}</div>
            <h1 className="mt-1 font-display text-4xl leading-tight md:text-5xl">{event.name}</h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#f3ead8]/75">
              <span className="flex items-center gap-1.5"><CalendarRange className="size-4" />{fmtLong(event.date)}</span>
              {event.venue && <span className="flex items-center gap-1.5"><MapPin className="size-4" />{event.venue}</span>}
              {event.capacity && <span className="flex items-center gap-1.5"><Users className="size-4" />{event.capacity} vagas</span>}
            </div>
          </div>
          <div className="flex items-center gap-6">
            {d !== null && (
              <div className="text-right">
                <div className="font-display text-6xl leading-none tabular-nums">{d > 0 ? d : d === 0 ? 'Hoje' : '✓'}</div>
                <div className="mt-1 text-sm text-[#f3ead8]/70">{d > 0 ? (d === 1 ? 'dia para o evento' : 'dias para o evento') : d === 0 ? 'é o grande dia' : `encerrado ${relDay(event.date)}`}</div>
              </div>
            )}
            {!event.date && <Button variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10" onClick={() => nav('/edicoes')}>Definir data</Button>}
            <div className="hidden h-16 w-px bg-white/15 sm:block" />
            <div className="hidden text-center sm:block">
              <div className="tone-green"><Ring value={pct} size={64} stroke={6}><span className="text-sm text-white">{Math.round(pct)}%</span></Ring></div>
              <div className="mt-1 text-xs text-[#f3ead8]/70">checklist</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Radar de riscos */}
        <Card className="p-5 lg:col-span-1">
          <h2 className="mb-3 flex items-center gap-2 font-display text-lg"><AlertTriangle className="size-4 text-accent" /> Radar de riscos</h2>
          {risks.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-sunk p-3 text-sm"><CheckCircle2 className="size-4 text-emerald-600" /> Nada pegando fogo. 🌿</div>
          ) : (
            <div className="space-y-1.5">
              {risks.map((r) => (
                <Link key={r.label} to={r.to} className={cx(`tone-${r.tone}`, 'group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition hover:bg-sunk')}>
                  <span className="t-bg t-fg grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-sm font-semibold tabular-nums">{r.n}</span>
                  <span className="flex-1">{r.label}</span>
                  <ArrowRight className="size-4 text-muted opacity-0 transition group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Próximos 7 dias */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg">Para os próximos 7 dias</h2>
            <Link to="/checklists" className="text-sm text-muted hover:text-ink">Ver checklists →</Link>
          </div>
          {urgent.length === 0 ? <p className="py-6 text-center text-sm text-muted">Nenhuma tarefa vencendo nos próximos 7 dias.</p> : urgent.map((i) => (
            <div key={i.id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
              <CheckCircle checked={false} onToggle={() => update('checklist_items', i.id, { status: 'done' })} />
              <Link to={`/checklists?abrir=${i.id}`} className="min-w-0 flex-1 truncate text-sm hover:underline">{i.title}</Link>
              <span className="hidden text-xs text-muted sm:inline">{cache.blocks.find((b) => b.id === i.block_id)?.name}</span>
              <DueBadge date={i.due_date} />
              {i.owner ? <Avatar name={i.owner} size={22} /> : <Badge tone="amber">sem dono</Badge>}
            </div>
          ))}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Blocos */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg">Blocos</h2><span className="text-sm text-muted">{done}/{items.length}</span></div>
          {cache.blocks.length === 0 && <p className="text-sm text-muted">Sem blocos ainda.</p>}
          <div className="space-y-2.5">
            {cache.blocks.map((b) => {
              const l = items.filter((i) => i.block_id === b.id)
              const p = l.length ? (l.filter((i) => i.status === 'done').length / l.length) * 100 : 0
              return (
                <Link to="/checklists" key={b.id} className="block">
                  <div className="mb-1 flex justify-between text-sm"><span>{b.name}</span><span className="tabular-nums text-muted">{Math.round(p)}%</span></div>
                  <Progress value={p} tone={b.color as Tone} />
                </Link>
              )
            })}
          </div>
        </Card>

        {/* Pipeline */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg">Pessoas & parceiros</h2><Link to="/pipeline" className="text-sm text-muted hover:text-ink">Pipeline →</Link></div>
          <div className="space-y-3">
            {PERSON_TYPES.map((pt) => {
              const ppl = cache.people.filter((p) => p.type === pt.value)
              const won = ppl.filter((p) => cache.pipeline_stages.find((s) => s.id === p.stage_id)?.is_won).length
              return (
                <Link key={pt.value} to="/pipeline" onClick={() => { try { localStorage.setItem('roga-pipe-type', pt.value) } catch { /* */ } }} className="flex items-center gap-3">
                  <Badge tone={pt.tone} className="w-28 justify-center">{pt.plural}</Badge>
                  <div className="flex-1"><Progress value={ppl.length ? (won / ppl.length) * 100 : 0} tone={pt.tone} /></div>
                  <span className="w-14 text-right text-sm tabular-nums text-muted">{won}/{ppl.length}</span>
                </Link>
              )
            })}
          </div>
          <p className="mt-3 text-xs text-muted">fechados / total no funil</p>
        </Card>

        {/* Conteúdos */}
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-lg"><Megaphone className="size-4 text-muted" /> Próximos conteúdos</h2><Link to="/conteudos" className="text-sm text-muted hover:text-ink">Calendário →</Link></div>
          {nextContents.length === 0 ? <p className="py-4 text-sm text-muted">Nada agendado à frente.</p> : nextContents.map((c) => (
            <Link to={`/conteudos?abrir=${c.id}`} key={c.id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
              <div className="w-12 text-center"><div className="font-display text-lg leading-none">{fmtShort(c.date).split(' ')[0]}</div><div className="text-[10px] uppercase text-muted">{fmtShort(c.date).split(' ')[1]}</div></div>
              <div className="min-w-0 flex-1"><div className="truncate text-sm">{c.title}</div><div className="text-xs text-muted">{c.channel}</div></div>
            </Link>
          ))}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-lg"><Clock className="size-4 text-muted" /> O dia em uma linha</h2><Link to="/tempo-e-movimento" className="text-sm text-muted hover:text-ink">Tempo & movimento →</Link></div>
          {run.length === 0 ? <p className="text-sm text-muted">Grade ainda não montada.</p> : (
            <div className="flex gap-1 overflow-x-auto pb-2 scroll-thin">
              {run.map((r) => (
                <Link key={r.id} to={`/tempo-e-movimento?abrir=${r.id}`} title={`${r.start_time} ${r.title}`} className="min-w-[88px] shrink-0 rounded-lg bg-sunk p-2 text-xs hover:bg-line">
                  <div className="font-semibold tabular-nums">{r.start_time || '—'}</div>
                  <div className="line-clamp-2 text-muted">{r.title}</div>
                </Link>
              ))}
            </div>
          )}
        </Card>
        <Card className="flex items-center gap-4 border-amber-300/60 bg-gradient-to-br from-amber-50/80 to-card p-5 dark:from-amber-950/20">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"><Lightbulb className="size-6" /></span>
          <div className="flex-1">
            <div className="font-display text-lg">{pendingLessons} lições esperando ação</div>
            <p className="text-sm text-muted">Revise os feedbacks das edições anteriores e transforme cada um em tarefa desta edição.</p>
          </div>
          <Button variant="primary" onClick={() => nav('/feedbacks?')}>Revisar</Button>
        </Card>
      </div>
    </div>
  )
}

function Welcome() {
  const nav = useNavigate()
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-[#1f3a2e]"><svg viewBox="0 0 64 64" className="size-9"><path d="M32 14c-8 8-12 15-12 22a12 12 0 0 0 24 0c0-7-4-14-12-22z" fill="#e9dcc3" /></svg></div>
      <h1 className="font-display text-4xl">Bem-vindo ao organizador do Roga Wellness</h1>
      <p className="mt-3 text-muted">Crie a próxima edição: checklists, grade do dia, A&B, conteúdos e as lições das edições anteriores entram automaticamente.</p>
      <Button className="mt-6" variant="primary" icon={<Plus className="size-4" />} onClick={() => nav('/edicoes?nova=1')}>Criar edição</Button>
    </div>
  )
}
