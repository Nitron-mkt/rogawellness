import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarRange, Check, MapPin, Pencil, Plus, Users, RotateCcw, ShieldCheck, Trash2, Info } from 'lucide-react'
import { useStore } from '../lib/store'
import type { EventRow, Member } from '../lib/types'
import { fmtLong, diffDays, today } from '../lib/dates'
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select, cx, useConfirm } from '../components/ui'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { createEdition } from '../lib/editions'
import { FACTS } from '../lib/history'
import { resetLocalDb } from '../lib/backend'
import { useToast } from '../components/Toast'

const FIELDS: Field[] = [
  { key: 'name', label: 'Nome do evento', type: 'text', required: true, span: 1 },
  { key: 'edition', label: 'Edição', type: 'text', required: true, span: 1 },
  { key: 'date', label: 'Data', type: 'date', span: 1 },
  { key: 'venue', label: 'Local', type: 'text', span: 1 },
  { key: 'start_time', label: 'Abertura', type: 'time', span: 1 },
  { key: 'end_time', label: 'Encerramento', type: 'time', span: 1 },
  { key: 'capacity', label: 'Capacidade (vagas)', type: 'number', span: 1 },
  { key: 'ticket_goal', label: 'Meta de receita (R$)', type: 'money', span: 1 },
  { key: 'status', label: 'Status', type: 'opt', options: [{ value: 'planejamento', label: 'Planejamento', tone: 'blue' }, { value: 'ativo', label: 'Em execução', tone: 'clay' }, { value: 'encerrado', label: 'Encerrado', tone: 'neutral' }], span: 1 },
  { key: 'notes', label: 'Conceito, lotes, canais de venda, observações', type: 'textarea' },
]
const MEMBER_FIELDS: Field[] = [
  { key: 'name', label: 'Nome', type: 'text', required: true },
  { key: 'email', label: 'E-mail (login)', type: 'text', required: true },
  { key: 'role', label: 'Permissão', type: 'opt', options: [{ value: 'admin', label: 'Admin', tone: 'clay' }, { value: 'editor', label: 'Editor', tone: 'green' }, { value: 'leitor', label: 'Só leitura', tone: 'neutral' }] },
]

export default function Editions() {
  const { cache, update, remove, insert, event, setEventId, reload, mode } = useStore()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const [wizard, setWizard] = useState(false)
  const ed = useEditor<EventRow>()
  const mem = useEditor<Member>()
  const [ask, confirmNode] = useConfirm()
  useEffect(() => { if (sp.get('nova')) { setWizard(true); sp.delete('nova'); setSp(sp, { replace: true }) } }, [sp, setSp])

  const events = [...cache.events].sort((a, b) => (b.date ?? '9999').localeCompare(a.date ?? '9999'))

  return (
    <>
      <PageHeader eyebrow="Configurar" title="Edições" subtitle="Cada edição do Roga Wellness tem seus checklists, grade, A&B, pipeline e conteúdos. Crie a próxima a partir dos modelos — já com as lições das anteriores." actions={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setWizard(true)}>Nova edição</Button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {events.map((e) => {
          const d = e.date ? diffDays(e.date, today()) : null
          const active = e.id === event?.id
          return (
            <Card key={e.id} className={cx('flex flex-col p-5 transition', active && 'ring-2 ring-brand-2')}>
              <div className="flex items-start gap-3">
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#1f3a2e] text-center text-[#e9dcc3]">
                  {e.date ? <div><div className="font-display text-lg leading-none">{e.date.slice(8)}</div><div className="text-[10px] uppercase">{new Date(e.date + 'T12:00').toLocaleDateString('pt-BR', { month: 'short' })}</div></div> : <CalendarRange className="size-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-xl leading-tight">{e.name}</div>
                  <div className="text-sm text-muted">{e.edition}</div>
                </div>
                <Badge tone={e.status === 'encerrado' ? 'neutral' : e.status === 'ativo' ? 'clay' : 'blue'}>{e.status === 'encerrado' ? 'Encerrado' : e.status === 'ativo' ? 'Em execução' : 'Planejamento'}</Badge>
              </div>
              <div className="mt-4 space-y-1 text-sm text-muted">
                <div>{fmtLong(e.date)}{d !== null && d > 0 && <span className="font-medium text-accent"> · faltam {d} dias</span>}</div>
                {e.venue && <div className="flex items-center gap-1"><MapPin className="size-3.5" />{e.venue}</div>}
                {e.capacity && <div className="flex items-center gap-1"><Users className="size-3.5" />{e.capacity} vagas</div>}
              </div>
              {e.notes && <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-muted">{e.notes}</p>}
              <div className="mt-auto flex gap-2 pt-4">
                {active ? <Button size="sm" variant="subtle" disabled icon={<Check className="size-3.5" />}>Selecionada</Button> : <Button size="sm" variant="primary" onClick={() => setEventId(e.id)}>Abrir</Button>}
                <Button size="sm" variant="ghost" icon={<Pencil className="size-3.5" />} onClick={() => ed.edit(e)}>Editar</Button>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-lg"><Info className="size-4 text-muted" /> O que sabemos das edições anteriores</div>
          <ul className="space-y-2 text-sm text-muted">{FACTS.map((f, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-muted" />{f}</li>)}</ul>
          <p className="mt-3 text-xs text-muted">Fonte: ClickUp, espaço Roga Village.</p>
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-lg"><ShieldCheck className="size-4 text-muted" /> Equipe com acesso</div>
          {mode === 'local' ? (
            <>
              <p className="text-sm text-muted">Você está no <b>modo demonstração</b>: os dados ficam só neste navegador. Conecte o Supabase (veja o README) para a equipe trabalhar junto, em tempo real, com login.</p>
              <Button className="mt-4" variant="outline" icon={<RotateCcw className="size-4" />} onClick={async () => { if (await ask('Restaurar dados de demonstração?', 'Tudo o que foi criado neste navegador será apagado.')) { resetLocalDb(); location.reload() } }}>Restaurar demonstração</Button>
            </>
          ) : (
            <>
              <p className="mb-3 text-sm text-muted">Só e-mails desta lista conseguem entrar e editar.</p>
              {cache.members.map((m) => (
                <div key={m.id} className="flex items-center gap-2 border-t border-line py-2 text-sm">
                  <div className="min-w-0 flex-1"><div className="font-medium">{m.name}</div><div className="truncate text-xs text-muted">{m.email}</div></div>
                  <Badge>{m.role}</Badge>
                  <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => mem.edit(m)}><Pencil className="size-3.5" /></Button>
                </div>
              ))}
              <Button className="mt-2" size="sm" variant="outline" icon={<Plus className="size-3.5" />} onClick={() => mem.create({ role: 'editor' })}>Adicionar pessoa</Button>
            </>
          )}
        </Card>
      </div>

      <EntityDrawer
        open={ed.open} onClose={ed.close} title="Editar edição" fields={FIELDS} initial={ed.row as Record<string, unknown>}
        onSave={(v) => update('events', ed.row!.id!, v as Partial<EventRow>)}
        extra={ed.row?.id ? <Button variant="ghost" className="text-red-600" icon={<Trash2 className="size-4" />} onClick={async () => { if (await ask('Excluir esta edição inteira?', 'Checklists, grade, A&B, pipeline e conteúdos dela serão apagados.')) { await remove('events', ed.row!.id!, { undo: false }); ed.close(); reload() } }}>Excluir edição</Button> : null}
      />
      <EntityDrawer open={mem.open} onClose={mem.close} title="Pessoa da equipe" fields={MEMBER_FIELDS} initial={mem.row as Record<string, unknown>}
        onSave={(v) => (mem.row?.id ? update('members', mem.row.id, v as Partial<Member>) : insert('members', { ...v, email: String(v.email).toLowerCase().trim() } as Partial<Member>).then(() => undefined))}
        onDelete={mem.row?.id ? () => remove('members', mem.row!.id!) : undefined} />
      <NewEditionWizard open={wizard} onClose={() => setWizard(false)} onCreated={async (id) => { await reload(['events']); setEventId(id); toast.show('Edição criada', { desc: 'Modelos aplicados. Bom trabalho!' }) }} />
      {confirmNode}
    </>
  )
}

function NewEditionWizard({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { cache } = useStore()
  const [f, setF] = useState({ name: 'Roga Wellness Day', edition: '', date: '', venue: 'Roga Village, Atibaia (SP)', capacity: '100', ticket_goal: '' })
  const [tpl, setTpl] = useState({ checklist: true, lessons: true, run: true, ab: true, contents: true })
  const [copyFrom, setCopyFrom] = useState('')
  const [busy, setBusy] = useState(false)
  const nextNumber = cache.events.length + 1
  useEffect(() => { if (open) setF((x) => ({ ...x, edition: x.edition || `${nextNumber}ª edição` })) }, [open, nextNumber])

  const submit = async () => {
    setBusy(true)
    try {
      const ev = await createEdition({ name: f.name, edition: f.edition, date: f.date || null, venue: f.venue, capacity: f.capacity ? Number(f.capacity) : null, ticket_goal: f.ticket_goal ? Number(f.ticket_goal) : null, templates: tpl, copyFrom: copyFrom || null })
      onClose()
      onCreated(ev.id)
    } finally { setBusy(false) }
  }
  const opts: [keyof typeof tpl, string, string][] = [
    ['checklist', 'Checklists em 10 blocos', 'Estratégia, Infra, Programação, A&B, Patrocínio, Influenciadores, Comunicação, Ingressos, Operação, Pós'],
    ['lessons', 'Incluir as 46 lições do piloto', 'Viram tarefas 💡 dentro dos blocos (hidratação, horários da cozinha, rádios, sinalização…)'],
    ['run', 'Grade de tempo & movimento', '05:30 montagem → 18:00 desmontagem, editável'],
    ['ab', 'Cardápio base de A&B', 'Por momento do dia, com hidratação contínua'],
    ['contents', 'Calendário de conteúdo pré, dia e pós', 'D-60 até D+14, calculado pela data'],
  ]
  return (
    <Modal open={open} onClose={onClose} width={620} title="Nova edição" footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={busy || !f.name || !f.edition} onClick={submit}>{busy ? 'Criando…' : 'Criar edição'}</Button></>}>
      <div className="grid grid-cols-2 gap-3">
        <label><Label>Nome</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label><Label>Edição</Label><Input value={f.edition} onChange={(e) => setF({ ...f, edition: e.target.value })} /></label>
        <label><Label hint="prazos são calculados a partir dela">Data do evento</Label><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
        <label><Label>Vagas</Label><Input type="number" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value })} /></label>
        <label className="col-span-2"><Label>Local</Label><Input value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} /></label>
        <label className="col-span-2"><Label>Ponto de partida</Label>
          <Select value={copyFrom} onChange={(e) => setCopyFrom(e.target.value)}>
            <option value="">Modelos padrão do Roga (recomendado)</option>
            {cache.events.map((e) => <option key={e.id} value={e.id}>Duplicar “{e.name} · {e.edition}”</option>)}
          </Select>
        </label>
      </div>
      {!copyFrom && (
        <div className="mt-4 space-y-2">
          {opts.map(([k, t, d]) => (
            <label key={k} className={cx('flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition', tpl[k] ? 'border-brand-2/60 bg-sunk/50' : 'border-line')}>
              <input type="checkbox" className="mt-1 accent-[var(--brand)]" checked={tpl[k]} onChange={(e) => setTpl({ ...tpl, [k]: e.target.checked })} disabled={k === 'lessons' && !tpl.checklist} />
              <div><div className="text-sm font-medium">{t}</div><div className="text-xs text-muted">{d}</div></div>
            </label>
          ))}
        </div>
      )}
      {!f.date && <p className="mt-3 text-xs text-amber-700">Sem data, os prazos ficam em branco — você pode definir depois em “Editar”.</p>}
    </Modal>
  )
}
