import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { CornerDownLeft, Plus, Search } from 'lucide-react'
import { NAV } from './Layout'
import { useStore } from '../lib/store'
import { cx } from './ui'

interface Cmd { id: string; label: string; hint: string; group: string; run: () => void; icon?: React.ReactNode }

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const { cache } = useStore()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) { setQ(''); setI(0) } }, [open])

  const cmds = useMemo<Cmd[]>(() => {
    const go = (to: string) => () => { nav(to); onClose() }
    const pages = NAV.flatMap((s) => s.items).map((it) => ({ id: it.to, label: it.label, hint: `g ${it.key}`, group: 'Ir para', run: go(it.to), icon: <it.icon className="size-4" /> }))
    const create: Cmd[] = [
      ['Nova tarefa de checklist', '/checklists?novo=1'], ['Novo item na grade (tempo & movimento)', '/tempo-e-movimento?novo=1'],
      ['Novo item de A&B', '/ab?novo=1'], ['Nova ativação de patrocínio', '/patrocinios?novo=1'], ['Nova pessoa no pipeline', '/pipeline?novo=1'],
      ['Nova entrega no Gantt', '/gantt?novo=1'], ['Novo conteúdo', '/conteudos?novo=1'], ['Novo feedback / lição', '/feedbacks?novo=1'], ['Nova edição', '/edicoes?nova=1'],
    ].map(([l, to]) => ({ id: to, label: l, hint: '', group: 'Criar', run: go(to), icon: <Plus className="size-4" /> }))
    const recs: Cmd[] = [
      ...cache.checklist_items.map((r) => ({ id: r.id, label: r.title, hint: 'Checklist', group: 'Registros', run: go(`/checklists?abrir=${r.id}`) })),
      ...cache.people.map((r) => ({ id: r.id, label: `${r.name}${r.handle ? ` ${r.handle}` : ''}`, hint: r.type, group: 'Registros', run: go(`/pipeline?abrir=${r.id}`) })),
      ...cache.contents.map((r) => ({ id: r.id, label: r.title, hint: 'Conteúdo', group: 'Registros', run: go(`/conteudos?abrir=${r.id}`) })),
      ...cache.activations.map((r) => ({ id: r.id, label: r.title, hint: 'Ativação', group: 'Registros', run: go(`/patrocinios?abrir=${r.id}`) })),
      ...cache.run_of_show.map((r) => ({ id: r.id, label: `${r.start_time ?? ''} ${r.title}`, hint: 'Grade', group: 'Registros', run: go(`/tempo-e-movimento?abrir=${r.id}`) })),
      ...cache.ab_items.map((r) => ({ id: r.id, label: r.item, hint: 'A&B', group: 'Registros', run: go(`/ab?abrir=${r.id}`) })),
      ...cache.feedbacks.map((r) => ({ id: r.id, label: r.description, hint: 'Feedback', group: 'Registros', run: go(`/feedbacks?abrir=${r.id}`) })),
    ]
    return [...pages, ...create, ...recs]
  }, [cache, nav, onClose])

  const results = useMemo(() => {
    const n = norm(q.trim())
    if (!n) return cmds.filter((c) => c.group !== 'Registros')
    const words = n.split(/\s+/)
    return cmds.filter((c) => { const h = norm(`${c.label} ${c.hint} ${c.group}`); return words.every((w) => h.includes(w)) }).slice(0, 60)
  }, [q, cmds])

  useEffect(() => { setI(0) }, [q])
  useEffect(() => { list.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' }) }, [i])

  if (!open) return null
  let lastGroup = ''
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-start justify-center p-4 pt-[12vh]">
      <div className="anim-fade absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="anim-in relative w-full max-w-[600px] overflow-hidden rounded-2xl border border-line bg-card shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(results.length - 1, x + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
              if (e.key === 'Enter') results[i]?.run()
              if (e.key === 'Escape') onClose()
            }}
            placeholder="Busque tarefas, pessoas, conteúdos… ou digite um comando"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-line bg-sunk px-1.5 text-[11px] text-muted">Esc</kbd>
        </div>
        <div ref={list} className="max-h-[52vh] overflow-y-auto p-2 scroll-thin">
          {results.length === 0 && <div className="px-3 py-10 text-center text-sm text-muted">Nada encontrado para “{q}”.</div>}
          {results.map((c, k) => {
            const header = c.group !== lastGroup ? (lastGroup = c.group) : null
            return (
              <div key={c.group + c.id}>
                {header && <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{header}</div>}
                <button
                  data-i={k}
                  onMouseMove={() => setI(k)}
                  onClick={c.run}
                  className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm', k === i ? 'bg-sunk' : '')}
                >
                  <span className="text-muted">{c.icon ?? <span className="block size-1.5 rounded-full bg-muted" />}</span>
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                  {c.hint && <span className="shrink-0 text-xs text-muted">{c.hint}</span>}
                  {k === i && <CornerDownLeft className="size-3.5 text-muted" />}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Abre o editor da página quando a URL traz ?abrir=<id> ou ?novo=1 (vindo da busca global) */
export function useUrlActions<T extends { id: string }>(rows: T[], onOpen: (row: T) => void, onNew?: () => void) {
  const [sp, setSp] = useSearchParams()
  const openId = sp.get('abrir')
  const isNew = sp.get('novo')
  useEffect(() => {
    if (openId) {
      const r = rows.find((x) => x.id === openId)
      if (r) { onOpen(r); sp.delete('abrir'); setSp(sp, { replace: true }) }
    } else if (isNew && onNew) {
      onNew(); sp.delete('novo'); setSp(sp, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, isNew, rows])
}
