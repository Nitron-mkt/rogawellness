import { useMemo, useState } from 'react'
import { Clock, Download, Droplets, Plus, UtensilsCrossed, Leaf } from 'lucide-react'
import { useStore } from '../lib/store'
import type { ABItem } from '../lib/types'
import { AB_MOMENTS, AB_STATUS } from '../lib/meta'
import { Badge, Button, Card, Empty, InlineText, OptPicker, PageHeader, SearchBox, Stat } from '../components/ui'
import { EntityDrawer, useEditor, type Field } from '../components/EntityForm'
import { LessonsPanel } from '../components/LessonsPanel'
import { downloadCSV, money } from '../components/bits'
import { useUrlActions } from '../components/CommandPalette'

const FIELDS: Field[] = [
  { key: 'item', label: 'Item', type: 'text', required: true },
  { key: 'moment', label: 'Momento do dia', type: 'select', options: AB_MOMENTS, span: 1, required: true },
  { key: 'serve_time', label: 'Horário de serviço', type: 'time', span: 1, hint: 'combinado c/ cozinha' },
  { key: 'quantity', label: 'Quantidade', type: 'number', span: 1 },
  { key: 'unit', label: 'Unidade', type: 'select', options: ['pessoas', 'un', 'kg', 'litros', 'caixas', 'porções'], span: 1 },
  { key: 'unit_cost', label: 'Custo unitário', type: 'money', span: 1 },
  { key: 'supplier', label: 'Fornecedor', type: 'text', span: 1 },
  { key: 'location', label: 'Onde é servido', type: 'text', span: 1 },
  { key: 'dietary', label: 'Restrições / opções', type: 'text', span: 1, placeholder: 'vegano, sem glúten…' },
  { key: 'sponsor_id', label: 'Patrocinador (permuta)', type: 'person', personType: 'patrocinador', span: 1 },
  { key: 'owner', label: 'Responsável', type: 'owner', span: 1 },
  { key: 'status', label: 'Status', type: 'opt', options: AB_STATUS, span: 1 },
  { key: 'notes', label: 'Notas', type: 'textarea' },
]

const total = (i: ABItem) => (i.quantity ?? 0) * (i.unit_cost ?? 0)

export default function AB() {
  const { cache, insert, update, remove, event } = useStore()
  const items = cache.ab_items
  const ed = useEditor<ABItem>()
  const [q, setQ] = useState('')
  useUrlActions(items, ed.edit, () => ed.create({ status: 'cotando', moment: AB_MOMENTS[0], quantity: event?.capacity ?? null, unit: 'pessoas' }))

  const filtered = items.filter((i) => !q || `${i.item} ${i.supplier ?? ''} ${i.moment}`.toLowerCase().includes(q.toLowerCase()))
  const moments = useMemo(() => {
    const order = [...AB_MOMENTS, ...new Set(items.map((i) => i.moment))]
    return [...new Set(order)].filter((m) => filtered.some((i) => i.moment === m))
  }, [items, filtered])

  const cost = items.reduce((s, i) => s + total(i), 0)
  const confirmed = items.filter((i) => i.status === 'confirmado' || i.status === 'entregue').length
  const hydration = items.some((i) => /hidrat|água|agua/i.test(`${i.moment} ${i.item}`))
  const noTime = items.filter((i) => !i.serve_time).length

  const save = async (v: Record<string, unknown>) => {
    if (ed.row?.id) await update('ab_items', ed.row.id, v as Partial<ABItem>)
    else await insert('ab_items', { status: 'cotando', ...v } as Partial<ABItem>)
  }

  return (
    <>
      <PageHeader
        eyebrow="Operação"
        title="A&B"
        subtitle="Cardápio por momento do dia, fornecedor, quantidades, horário combinado com a cozinha e custo."
        actions={<>
          <Button variant="outline" icon={<Download className="size-4" />} onClick={() => downloadCSV('ab', items.map((i) => ({ momento: i.moment, item: i.item, horario: i.serve_time, qtd: i.quantity, unidade: i.unit, fornecedor: i.supplier, custo_unit: i.unit_cost, total: total(i), restricoes: i.dietary, status: i.status, responsavel: i.owner })))}>CSV</Button>
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => ed.create({ status: 'cotando', moment: AB_MOMENTS[0], quantity: event?.capacity ?? null, unit: 'pessoas' })}>Item</Button>
        </>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Custo previsto" value={money(cost)} hint={event?.capacity ? `${money(cost / event.capacity)} por participante` : 'defina a capacidade da edição'} />
        <Stat label="Itens confirmados" value={`${confirmed}/${items.length}`} />
        <Stat label="Hidratação contínua" value={hydration ? 'OK' : 'Falta!'} tone={hydration ? 'green' : 'red'} icon={<Droplets className="size-4" />} hint="no piloto não houve ponto de hidratação" />
        <Stat label="Sem horário combinado" value={noTime} tone={noTime ? 'amber' : 'green'} icon={<Clock className="size-4" />} hint="cozinha e equipe com o mesmo horário" />
      </div>
      <LessonsPanel areas={['A&B']} defaultOpen={false} />
      <div className="mb-4 flex"><SearchBox value={q} onChange={setQ} className="w-full sm:w-72" /></div>

      {items.length === 0 ? (
        <Empty icon={<UtensilsCrossed className="size-5" />} title="Nenhum item de A&B" desc="Comece pelo cardápio de cada momento do dia." action={<Button variant="primary" onClick={() => ed.create({ status: 'cotando', moment: AB_MOMENTS[0] })}>Adicionar item</Button>} />
      ) : (
        <div className="space-y-4">
          {moments.map((m) => {
            const list = filtered.filter((i) => i.moment === m).sort((a, b) => (a.serve_time ?? '').localeCompare(b.serve_time ?? ''))
            const sub = list.reduce((s, i) => s + total(i), 0)
            return (
              <Card key={m} className="overflow-hidden">
                <div className="flex items-center gap-3 border-b border-line bg-sunk/40 px-4 py-2.5">
                  <h3 className="flex-1 font-display text-lg">{m}</h3>
                  {sub > 0 && <span className="text-sm tabular-nums text-muted">{money(sub)}</span>}
                  <Button size="sm" variant="ghost" icon={<Plus className="size-3.5" />} onClick={() => ed.create({ status: 'cotando', moment: m, quantity: event?.capacity ?? null, unit: 'pessoas' })}>Item</Button>
                </div>
                <div className="overflow-x-auto scroll-thin">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead className="text-left text-xs text-muted">
                      <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:font-medium">
                        <th>Item</th><th className="w-20">Horário</th><th className="w-28">Qtd</th><th>Fornecedor</th><th className="w-28 text-right">Total</th><th className="w-36">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((i) => (
                        <tr key={i.id} onClick={() => ed.edit(i)} className="cursor-pointer border-t border-line transition hover:bg-sunk/60 [&>td]:px-4 [&>td]:py-2.5">
                          <td>
                            <div className="font-medium"><InlineText value={i.item} onSave={(v) => update('ab_items', i.id, { item: v })} /></div>
                            <div className="mt-0.5 flex flex-wrap gap-1.5">
                              {i.dietary && <Badge tone="green"><Leaf className="size-3" />{i.dietary}</Badge>}
                              {i.sponsor_id && <Badge tone="amber">permuta · {cache.people.find((p) => p.id === i.sponsor_id)?.name}</Badge>}
                              {i.owner && <span className="text-xs text-muted">· {i.owner}</span>}
                            </div>
                          </td>
                          <td className="tabular-nums">{i.serve_time ?? <span className="text-amber-600">definir</span>}</td>
                          <td className="whitespace-nowrap tabular-nums">{i.quantity ?? "—"} <span className="text-muted">{i.unit}</span></td>
                          <td className="text-muted">{i.supplier ?? '—'}</td>
                          <td className="text-right tabular-nums">{total(i) ? money(total(i)) : '—'}</td>
                          <td onClick={(e) => e.stopPropagation()}><OptPicker size="sm" value={i.status} options={AB_STATUS} onChange={(v) => update('ab_items', i.id, { status: v as ABItem['status'] })} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <EntityDrawer open={ed.open} onClose={ed.close} title={ed.isNew ? 'Novo item de A&B' : 'Editar item de A&B'} fields={FIELDS} initial={ed.row as Record<string, unknown>} onSave={save} onDelete={ed.row?.id ? () => remove('ab_items', ed.row!.id!) : undefined} />
    </>
  )
}
