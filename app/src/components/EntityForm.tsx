import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { Button, Drawer, Input, Label, Select, Textarea, OptPicker, cx } from './ui'
import type { Opt } from '../lib/meta'
import { useStore } from '../lib/store'
import { TEAM } from '../lib/history'
import type { PersonType } from '../lib/types'

export type FieldType = 'text' | 'textarea' | 'select' | 'opt' | 'date' | 'time' | 'number' | 'money' | 'person' | 'block' | 'stage' | 'owner' | 'url'
export interface Field {
  key: string
  label: string
  type: FieldType
  options?: Opt[] | string[]
  personType?: PersonType
  span?: 1 | 2
  placeholder?: string
  hint?: string
  required?: boolean
}

type Rec = Record<string, unknown>

export function FieldInput({ f, value, onChange }: { f: Field; value: unknown; onChange: (v: unknown) => void }) {
  const { cache } = useStore()
  const str = (value ?? '') as string
  switch (f.type) {
    case 'textarea':
      return <Textarea value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value || null)} />
    case 'select':
      return (
        <>
          <Input list={`dl-${f.key}`} value={str} placeholder={f.placeholder ?? 'Escolha ou digite'} onChange={(e) => onChange(e.target.value || null)} />
          <datalist id={`dl-${f.key}`}>{(f.options as string[]).map((o) => <option key={o} value={o} />)}</datalist>
        </>
      )
    case 'opt':
      return <div className="flex h-9 items-center"><OptPicker value={str} options={f.options as Opt[]} onChange={onChange} /></div>
    case 'date':
      return <Input type="date" value={str} onChange={(e) => onChange(e.target.value || null)} />
    case 'time':
      return <Input type="time" value={str} onChange={(e) => onChange(e.target.value || null)} />
    case 'number':
    case 'money':
      return (
        <div className="relative">
          {f.type === 'money' && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">R$</span>}
          <Input type="number" inputMode="decimal" step="any" className={f.type === 'money' ? 'pl-9' : ''} value={value === null || value === undefined ? '' : String(value)} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
        </div>
      )
    case 'person': {
      const ppl = cache.people.filter((p) => !f.personType || p.type === f.personType)
      return (
        <Select value={str} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">— nenhum —</option>
          {ppl.map((p) => <option key={p.id} value={p.id}>{p.name}{p.company && p.company !== p.name ? ` · ${p.company}` : ''}</option>)}
        </Select>
      )
    }
    case 'block':
      return (
        <Select value={str} onChange={(e) => onChange(e.target.value || null)}>
          {cache.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Select>
      )
    case 'stage': {
      const st = cache.pipeline_stages.filter((s) => !f.personType || s.type === f.personType)
      return (
        <Select value={str} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">— sem etapa —</option>
          {st.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      )
    }
    case 'owner':
      return <OwnerInput value={str} onChange={onChange} />
    case 'url':
      return <Input type="url" value={str} placeholder="https://" onChange={(e) => onChange(e.target.value || null)} />
    default:
      return <Input value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value || null)} />
  }
}

export function useOwners() {
  const { cache } = useStore()
  return useMemo(() => {
    const s = new Set<string>(TEAM)
    cache.members.forEach((m) => m.name && s.add(m.name))
    for (const t of ['checklist_items', 'ab_items', 'activations', 'run_of_show', 'contents', 'deliverables', 'blocks'] as const)
      (cache[t] as { owner?: string | null }[]).forEach((r) => r.owner && s.add(r.owner))
    return [...s].sort((a, b) => a.localeCompare(b))
  }, [cache])
}

function OwnerInput({ value, onChange }: { value: string; onChange: (v: unknown) => void }) {
  const owners = useOwners()
  return (
    <>
      <Input list="dl-owners" value={value} placeholder="Quem é o dono disso?" onChange={(e) => onChange(e.target.value || null)} />
      <datalist id="dl-owners">{owners.map((o) => <option key={o} value={o} />)}</datalist>
    </>
  )
}

/** Painel lateral genérico de criação/edição */
export function EntityDrawer({ open, onClose, title, fields, initial, onSave, onDelete, extra }: {
  open: boolean
  onClose: () => void
  title: ReactNode
  fields: Field[]
  initial: Rec | null
  onSave: (values: Rec) => void | Promise<void>
  onDelete?: () => void
  extra?: ReactNode
}) {
  const [draft, setDraft] = useState<Rec>({})
  const [saving, setSaving] = useState(false)
  useEffect(() => { if (open) setDraft(initial ?? {}) }, [open, initial])
  const missing = fields.filter((f) => f.required && !draft[f.key])

  const submit = async () => {
    if (missing.length) return
    setSaving(true)
    try { await onSave(draft); onClose() } finally { setSaving(false) }
  }

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          {onDelete && <Button variant="ghost" className="text-red-600" icon={<Trash2 className="size-4" />} onClick={() => { onDelete(); onClose() }}>Excluir</Button>}
          <div className="flex-1" />
          <span className="hidden text-xs text-muted sm:inline">⌘/Ctrl + Enter salva</span>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={saving || missing.length > 0} onClick={submit}>Salvar</Button>
        </>
      }
    >
      <form
        className="grid grid-cols-2 gap-x-3 gap-y-4"
        onSubmit={(e) => { e.preventDefault(); submit() }}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit() } }}
      >
        {fields.map((f) => (
          <label key={f.key} className={cx('block min-w-0', (f.span ?? 2) === 2 ? 'col-span-2' : 'col-span-2 sm:col-span-1')}>
            <Label hint={f.hint}>{f.label}{f.required && <span className="text-accent"> *</span>}</Label>
            <FieldInput f={f} value={draft[f.key]} onChange={(v) => setDraft((d) => ({ ...d, [f.key]: v }))} />
          </label>
        ))}
        <button type="submit" hidden />
      </form>
      {extra && <div className="mt-6">{extra}</div>}
    </Drawer>
  )
}

/** Hook utilitário: estado de abertura do painel + registro editado */
export function useEditor<T extends { id: string }>() {
  const [state, setState] = useState<{ open: boolean; row: Partial<T> | null }>({ open: false, row: null })
  return {
    open: state.open,
    row: state.row,
    isNew: !state.row?.id,
    create: (defaults: Partial<T> = {}) => setState({ open: true, row: defaults }),
    edit: (row: T) => setState({ open: true, row }),
    close: () => setState((s) => ({ ...s, open: false })),
  }
}
