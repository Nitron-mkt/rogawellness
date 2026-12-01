import { useMemo, useState } from 'react'
import { Lightbulb, ListChecks, MoreHorizontal, Plus, Rows3, LayoutGrid, Users, Download, Trash2, Pencil } from 'lucide-react'
import { useStore } from '../lib/store'
import type { Block, ChecklistItem } from '../lib/types'
import { ITEM_STATUS, PHASE, PRIORITY, BLOCK_COLORS, optOf, type Tone } from '../lib/meta'
import { diffDays, today } from '../lib/dates'
import { Avatar, Badge, Button, Card, Empty, InlineText, MenuItem, OptPicker, PageHeader, Popover, Progress, Ring, SearchBox, Segmented, Select, cx, useConfirm } from '../components/ui'
import { EntityDrawer, useEditor, useOwners, type Field } from '../components/EntityForm'
import { CheckCircle, DueBadge, downloadCSV } from '../components/bits'
import { useUrlActions } from '../components/CommandPalette'

const FIELDS: Field[] = [
  { key: 'title', label: 'Tarefa', type: 'text', required: true },
  { key: 'block_id', label: 'Bloco', type: 'block', span: 1 },
  { key: 'owner', label: 'Responsável', type: 'owner', span: 1 },
  { key: 'due_date', label: 'Prazo', type: 'date', span: 1 },
  { key: 'phase', label: 'Fase', type: 'opt', options: PHASE, span: 1 },
  { key: 'status', label: 'Status', type: 'opt', options: ITEM_STATUS, span: 1 },
  { key: 'priority', label: 'Prioridade', type: 'opt', options: PRIORITY, span: 1 },
  { key: 'notes', label: 'Notas / como fazer', type: 'textarea' },
]

type View = 'blocos' | 'lista' | 'pessoas'

export default function Checklists() {
  const { cache, insert, update, remove, event } = useStore()
  const blocks = cache.blocks
  const items = cache.checklist_items
  const ed = useEditor<ChecklistItem>()
  const owners = useOwners()
  const [ask, confirmNode] = useConfirm()
  const [view, setView] = useState<View>(() => (localStorage.getItem('roga-ck-view') as View) || 'blocos')
  const [phase, setPhase] = useState<'all' | 'pre' | 'dia' | 'pos'>('all')
  const [owner, setOwner] = useState('')
  const [q, setQ] = useState('')
  const [hideDone, setHideDone] = useState(false)

  useUrlActions(items, ed.edit, () => ed.create({ block_id: blocks[0]?.id, status: 'todo', priority: 'media', phase: 'pre' }))
  const setV = (v: View) => { setView(v); try { localStorage.setItem('roga-ck-view', v) } catch { /* */ } }

  const filtered = useMemo(() => items.filter((i) =>
    (phase === 'all' || i.phase === phase) &&
    (!owner || (owner === '__none' ? !i.owner : i.owner === owner)) &&
    (!hideDone || i.status !== 'done') &&
    (!q || `${i.title} ${i.notes ?? ''} ${i.owner ?? ''}`.toLowerCase().includes(q.toLowerCase())),
  ), [items, phase, owner, q, hideDone])

  const done = items.filter((i) => i.status === 'done').length
  const late = items.filter((i) => i.status !== 'done' && i.due_date && i.due_date < today()).length
  const blocked = items.filter((i) => i.status === 'blocked').length
  const noOwner = items.filter((i) => !i.owner && i.status !== 'done').length

  const toggle = (i: ChecklistItem) => update('checklist_items', i.id, { status: i.status === 'done' ? 'todo' : 'done' })
  const save = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('checklist_items', ed.row.id, v as Partial<ChecklistItem>)
    else await insert('checklist_items', { status: 'todo', priority: 'media', phase: 'pre', ...v } as Partial<ChecklistItem>)
  }
  const addBlock = async () => {
    await insert('blocks', { name: 'Novo bloco', color: BLOCK_COLORS[blocks.length % BLOCK_COLORS.length], description: null, owner: null })
  }

  if (!event) return <Empty title="Nenhuma edição selecionada" desc="Crie ou escolha uma edição no menu lateral." />

  return (
    <>
      <PageHeader
        eyebrow="Operação"
        title="Checklists"
        subtitle="Tudo o que precisa acontecer, separado por blocos, com dono e prazo. Itens com 💡 vieram das lições das edições anteriores."
        actions={<>
          <Button variant="outline" icon={<Download className="size-4" />} onClick={() => downloadCSV('checklist', items.map((i) => ({ bloco: blocks.find((b) => b.id === i.block_id)?.name, tarefa: i.title, responsavel: i.owner, prazo: i.due_date, status: optOf(ITEM_STATUS, i.status).label, prioridade: i.priority, fase: i.phase, notas: i.notes })))}>CSV</Button>
          <Button variant="outline" icon={<Plus className="size-4" />} onClick={addBlock}>Bloco</Button>
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => ed.create({ block_id: blocks[0]?.id, status: 'todo', priority: 'media', phase: 'pre' })}>Tarefa</Button>
        </>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="flex items-center gap-3 p-4">
          <Ring value={items.length ? (done / items.length) * 100 : 0} size={48} />
          <div><div className="text-xs text-muted">Concluído</div><div className="font-display text-2xl leading-none">{done}<span className="text-base text-muted">/{items.length}</span></div></div>
        </Card>
        <FilterStat label="Atrasadas" n={late} tone="red" onClick={() => { setV('lista'); setHideDone(true) }} />
        <FilterStat label="Travadas" n={blocked} tone="amber" onClick={() => setQ('')} />
        <FilterStat label="Sem responsável" n={noOwner} tone="violet" onClick={() => { setOwner('__none'); setHideDone(true) }} />
      </div>

      <div className="sticky top-14 z-30 -mx-4 mb-4 flex flex-wrap items-center gap-2 bg-paper/90 px-4 py-2 backdrop-blur md:-mx-8 md:px-8">
        <Segmented value={view} onChange={setV} options={[
          { value: 'blocos', label: <><LayoutGrid className="size-4" /> Blocos</> },
          { value: 'lista', label: <><Rows3 className="size-4" /> Por prazo</> },
          { value: 'pessoas', label: <><Users className="size-4" /> Por pessoa</> },
        ]} />
        <Segmented value={phase} onChange={setPhase} options={[{ value: 'all', label: 'Todas' }, ...PHASE.map((p) => ({ value: p.value as 'pre', label: p.label }))]} />
        <Select value={owner} onChange={(e) => setOwner(e.target.value)} className="w-auto min-w-[160px]">
          <option value="">Todos os responsáveis</option>
          <option value="__none">Sem responsável</option>
          {owners.map((o) => <option key={o} value={o}>{o}</option>)}
        </Select>
        <label className="flex items-center gap-2 px-1 text-sm text-muted"><input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="accent-[var(--brand)]" /> Ocultar feitas</label>
        <SearchBox value={q} onChange={setQ} className="ml-auto w-full sm:w-64" />
      </div>

      {blocks.length === 0 ? (
        <Empty icon={<ListChecks className="size-5" />} title="Nenhum bloco ainda" desc="Crie blocos (ex.: A&B, Infra, Patrocínio) ou aplique o modelo padrão na tela Edições." action={<Button variant="primary" onClick={addBlock}>Criar primeiro bloco</Button>} />
      ) : view === 'blocos' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {blocks.map((b) => (
            <BlockCard key={b.id} block={b} items={filtered.filter((i) => i.block_id === b.id)} all={items.filter((i) => i.block_id === b.id)}
              onOpen={ed.edit} onToggle={toggle}
              onAdd={(title) => insert('checklist_items', { block_id: b.id, title, status: 'todo', priority: 'media', phase: phase === 'all' ? 'pre' : phase, owner: owner && owner !== '__none' ? owner : null })}
              onDelete={async () => { if (await ask(`Excluir o bloco “${b.name}”?`, 'As tarefas dele também serão excluídas.')) { items.filter((i) => i.block_id === b.id).forEach((i) => remove('checklist_items', i.id, { undo: false })); remove('blocks', b.id) } }}
            />
          ))}
        </div>
      ) : view === 'lista' ? (
        <DueList items={filtered} blocks={blocks} onOpen={ed.edit} onToggle={toggle} />
      ) : (
        <ByPerson items={filtered} blocks={blocks} onOpen={ed.edit} onToggle={toggle} />
      )}

      <EntityDrawer
        open={ed.open} onClose={ed.close} title={ed.isNew ? 'Nova tarefa' : 'Editar tarefa'} fields={FIELDS} initial={ed.row as Record<string, unknown>}
        onSave={save} onDelete={ed.row?.id ? () => remove('checklist_items', ed.row!.id!) : undefined}
        extra={ed.row?.feedback_id ? <LessonNote id={ed.row.feedback_id} /> : null}
      />
      {confirmNode}
    </>
  )
}

function LessonNote({ id }: { id: string }) {
  const fb = useStore().cache.feedbacks.find((f) => f.id === id)
  if (!fb) return null
  return (
    <div className="rounded-xl border border-amber-300/50 bg-amber-50 p-3 text-sm dark:bg-amber-950/30">
      <div className="mb-1 flex items-center gap-1.5 font-medium"><Lightbulb className="size-4 text-amber-600" /> Nasceu deste feedback ({fb.edition})</div>
      <div className="text-muted">{fb.description}</div>
    </div>
  )
}

function FilterStat({ label, n, tone, onClick }: { label: string; n: number; tone: Tone; onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-left">
      <Card className={cx('h-full p-4 transition hover:border-[var(--t-solid)]', `tone-${tone}`)}>
        <div className="text-xs text-muted">{label}</div>
        <div className={cx('mt-1 font-display text-2xl leading-none', n > 0 && 't-fg')}>{n}</div>
      </Card>
    </button>
  )
}

function ItemRow({ i, onOpen, onToggle, block, compact }: { i: ChecklistItem; onOpen: (i: ChecklistItem) => void; onToggle: (i: ChecklistItem) => void; block?: Block; compact?: boolean }) {
  const { update } = useStore()
  const isDone = i.status === 'done'
  const pr = optOf(PRIORITY, i.priority)
  const isLesson = !!i.feedback_id || (i.notes ?? '').startsWith('Lição')
  return (
    <div onClick={() => onOpen(i)} className="group flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 transition hover:bg-sunk/70">
      <div className="pt-0.5"><CheckCircle checked={isDone} onToggle={() => onToggle(i)} /></div>
      <div className="min-w-0 flex-1">
        <div className={cx('text-[14px] leading-snug', isDone && 'text-muted line-through decoration-muted/50')}>
          {isLesson && <span title="Veio de uma lição de edição anterior" className="mr-1">💡</span>}
          <InlineText value={i.title} onSave={(v) => update('checklist_items', i.id, { title: v })} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {block && !compact && <span className="text-xs text-muted">{block.name}</span>}
          <DueBadge date={i.due_date} done={isDone} />
          {i.status === 'blocked' && <Badge tone="red" dot>Travado</Badge>}
          {i.status === 'doing' && <Badge tone="blue" dot>Em andamento</Badge>}
          {(i.priority === 'alta' || i.priority === 'critica') && !isDone && <Badge tone={pr.tone}>{pr.label}</Badge>}
          {i.phase !== 'pre' && <Badge tone={optOf(PHASE, i.phase).tone}>{optOf(PHASE, i.phase).label}</Badge>}
        </div>
      </div>
      {i.owner ? <Avatar name={i.owner} size={24} /> : <span className="mt-0.5 rounded-full border border-dashed border-line px-1.5 text-[11px] text-muted opacity-0 group-hover:opacity-100">sem dono</span>}
    </div>
  )
}

function BlockCard({ block, items, all, onOpen, onToggle, onAdd, onDelete }: { block: Block; items: ChecklistItem[]; all: ChecklistItem[]; onOpen: (i: ChecklistItem) => void; onToggle: (i: ChecklistItem) => void; onAdd: (t: string) => void; onDelete: () => void }) {
  const { update } = useStore()
  const [adding, setAdding] = useState('')
  const done = all.filter((i) => i.status === 'done').length
  const pct = all.length ? (done / all.length) * 100 : 0
  const late = all.filter((i) => i.status !== 'done' && i.due_date && diffDays(i.due_date, today()) < 0).length
  const sorted = [...items].sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || (a.due_date ?? '9').localeCompare(b.due_date ?? '9'))
  return (
    <Card className={cx(`tone-${block.color}`, 'flex flex-col overflow-hidden')}>
      <div className="t-solid h-1" />
      <div className="flex items-start gap-3 px-4 pb-2 pt-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-lg leading-tight"><InlineText value={block.name} onSave={(v) => update('blocks', block.id, { name: v })} /></h3>
            {late > 0 && <Badge tone="red">{late} atrasada{late > 1 ? 's' : ''}</Badge>}
          </div>
          {block.description && <p className="mt-0.5 truncate text-xs text-muted">{block.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs tabular-nums text-muted">{done}/{all.length}</span>
          <Popover align="right" trigger={(_, t) => <Button size="icon" variant="ghost" onClick={t} aria-label="Opções do bloco"><MoreHorizontal className="size-4" /></Button>}>
            {(close) => (
              <>
                <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Cor</div>
                <div className="flex flex-wrap gap-1.5 px-2.5 pb-2">
                  {BLOCK_COLORS.map((c) => <button key={c} aria-label={c} onClick={() => { update('blocks', block.id, { color: c }); close() }} className={cx(`tone-${c}`, 't-solid size-6 rounded-full ring-offset-2 ring-offset-card', block.color === c && 'ring-2 ring-[var(--t-solid)]')} />)}
                </div>
                <MenuItem icon={<Pencil className="size-4" />} onClick={() => { const d = prompt('Descrição do bloco', block.description ?? ''); if (d !== null) update('blocks', block.id, { description: d || null }); close() }}>Editar descrição</MenuItem>
                <MenuItem danger icon={<Trash2 className="size-4" />} onClick={() => { close(); onDelete() }}>Excluir bloco</MenuItem>
              </>
            )}
          </Popover>
        </div>
      </div>
      <div className="px-4"><Progress value={pct} tone={block.color as Tone} /></div>
      <div className="flex-1 px-2 py-2">
        {sorted.length === 0 && <div className="px-2 py-3 text-sm text-muted">Nada aqui com esses filtros.</div>}
        {sorted.map((i) => <ItemRow key={i.id} i={i} onOpen={onOpen} onToggle={onToggle} compact />)}
      </div>
      <form className="flex items-center gap-2 border-t border-line px-4 py-2" onSubmit={(e) => { e.preventDefault(); if (adding.trim()) { onAdd(adding.trim()); setAdding('') } }}>
        <Plus className="size-4 text-muted" />
        <input value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="Adicionar tarefa e Enter…" className="h-8 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
      </form>
    </Card>
  )
}

function DueList({ items, blocks, onOpen, onToggle }: { items: ChecklistItem[]; blocks: Block[]; onOpen: (i: ChecklistItem) => void; onToggle: (i: ChecklistItem) => void }) {
  const t = today()
  const groups: [string, ChecklistItem[], Tone][] = [
    ['Atrasadas', items.filter((i) => i.status !== 'done' && i.due_date && i.due_date < t), 'red'],
    ['Próximos 7 dias', items.filter((i) => i.status !== 'done' && i.due_date && i.due_date >= t && diffDays(i.due_date, t) <= 7), 'amber'],
    ['Próximas', items.filter((i) => i.status !== 'done' && i.due_date && diffDays(i.due_date, t) > 7), 'blue'],
    ['Sem prazo', items.filter((i) => i.status !== 'done' && !i.due_date), 'neutral'],
    ['Concluídas', items.filter((i) => i.status === 'done'), 'green'],
  ]
  return (
    <div className="space-y-4">
      {groups.filter(([, l]) => l.length).map(([name, list, tone]) => (
        <Card key={name} className="p-2">
          <div className="flex items-center gap-2 px-2 py-2"><Badge tone={tone} dot>{name}</Badge><span className="text-xs text-muted">{list.length}</span></div>
          {[...list].sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? '')).map((i) => <ItemRow key={i.id} i={i} block={blocks.find((b) => b.id === i.block_id)} onOpen={onOpen} onToggle={onToggle} />)}
        </Card>
      ))}
    </div>
  )
}

function ByPerson({ items, blocks, onOpen, onToggle }: { items: ChecklistItem[]; blocks: Block[]; onOpen: (i: ChecklistItem) => void; onToggle: (i: ChecklistItem) => void }) {
  const { update } = useStore()
  const owners = [...new Set(items.map((i) => i.owner ?? ''))].sort((a, b) => (a ? a.localeCompare(b) : 1))
  return (
    <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
      {owners.map((o) => {
        const list = items.filter((i) => (i.owner ?? '') === o)
        const d = list.filter((i) => i.status === 'done').length
        return (
          <Card key={o || 'none'} className="p-2">
            <div className="flex items-center gap-2 px-2 py-2">
              {o ? <Avatar name={o} size={28} /> : <span className="grid size-7 place-items-center rounded-full bg-sunk text-xs">?</span>}
              <div className="flex-1 font-medium">{o || 'Sem responsável'}</div>
              <span className="text-xs text-muted">{d}/{list.length}</span>
            </div>
            {list.sort((a, b) => Number(a.status === 'done') - Number(b.status === 'done') || (a.due_date ?? '9').localeCompare(b.due_date ?? '9')).map((i) => (
              <div key={i.id} className="flex items-center">
                <div className="min-w-0 flex-1"><ItemRow i={i} block={blocks.find((b) => b.id === i.block_id)} onOpen={onOpen} onToggle={onToggle} /></div>
                <div className="pr-1"><OptPicker size="sm" value={i.status} options={ITEM_STATUS} onChange={(v) => update('checklist_items', i.id, { status: v as ChecklistItem['status'] })} /></div>
              </div>
            ))}
          </Card>
        )
      })}
    </div>
  )
}
