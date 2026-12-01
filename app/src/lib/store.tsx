import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { backend } from './backend'
import { EVENT_TABLES, GLOBAL_TABLES, type EventRow, type TableName, type Tables } from './types'
import { useToast } from '../components/Toast'

type Cache = { [K in TableName]: Tables[K][] }
const empty = (): Cache => Object.fromEntries([...EVENT_TABLES, ...GLOBAL_TABLES].map((t) => [t, []])) as unknown as Cache

interface StoreCtx {
  ready: boolean
  mode: 'local' | 'supabase'
  cache: Cache
  eventId: string | null
  event: EventRow | null
  setEventId: (id: string | null) => void
  reload: (tables?: TableName[]) => Promise<void>
  insert: <T extends TableName>(table: T, rows: Partial<Tables[T]>[] | Partial<Tables[T]>) => Promise<Tables[T][]>
  update: <T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>) => Promise<void>
  remove: (table: TableName, id: string, opts?: { undo?: boolean }) => Promise<void>
}

const Ctx = createContext<StoreCtx | null>(null)
const EV_KEY = 'roga-current-event'

const sortRows = <T extends { position?: number; created_at?: string }>(rows: T[]) =>
  [...rows].sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || (a.created_at ?? '').localeCompare(b.created_at ?? ''))

export function StoreProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const [cache, setCache] = useState<Cache>(empty)
  const [ready, setReady] = useState(false)
  const [eventId, setEventIdState] = useState<string | null>(() => {
    try { return localStorage.getItem(EV_KEY) } catch { return null }
  })
  const evRef = useRef(eventId)
  evRef.current = eventId

  const setEventId = useCallback((id: string | null) => {
    try { id ? localStorage.setItem(EV_KEY, id) : localStorage.removeItem(EV_KEY) } catch { /* ignore */ }
    setEventIdState(id)
  }, [])

  const reload = useCallback(async (tables?: TableName[]) => {
    const list = tables ?? [...GLOBAL_TABLES, ...EVENT_TABLES]
    try {
      const results = await Promise.all(
        list.map(async (t) => {
          if (EVENT_TABLES.includes(t) && !evRef.current) return [t, []] as const
          return [t, sortRows(await backend.list(t, evRef.current))] as const
        }),
      )
      setCache((c) => {
        const next = { ...c }
        for (const [t, rows] of results) (next as Record<string, unknown>)[t] = rows
        return next
      })
    } catch (e) {
      toast.error('Não foi possível carregar os dados', (e as Error).message)
    }
  }, [toast])

  // carga inicial + troca de edição
  useEffect(() => {
    let alive = true
    reload().then(() => alive && setReady(true))
    return () => { alive = false }
  }, [eventId, reload])

  // escolhe automaticamente a edição mais relevante
  useEffect(() => {
    if (!ready) return
    const evs = cache.events
    if (eventId && evs.some((e) => e.id === eventId)) return
    const pick = evs.find((e) => e.status !== 'encerrado') ?? evs[evs.length - 1]
    if (pick) setEventId(pick.id)
  }, [ready, cache.events, eventId, setEventId])

  // tempo real: outra pessoa editou → recarrega aquela tabela
  useEffect(() => {
    const pending = new Set<TableName>()
    let timer: number | undefined
    const off = backend.subscribe((t) => {
      pending.add(t)
      clearTimeout(timer)
      timer = window.setTimeout(() => { reload([...pending]); pending.clear() }, 250)
    })
    return () => { off(); clearTimeout(timer) }
  }, [reload])

  const insert = useCallback(async <T extends TableName>(table: T, input: Partial<Tables[T]>[] | Partial<Tables[T]>) => {
    const arr = Array.isArray(input) ? input : [input]
    const existing = (cache[table] as { position?: number }[])
    let pos = existing.reduce((m, r) => Math.max(m, r.position ?? 0), 0)
    const rows = arr.map((r) => ({
      ...(EVENT_TABLES.includes(table) ? { event_id: evRef.current } : {}),
      position: ++pos,
      ...r,
    })) as Partial<Tables[T]>[]
    try {
      const created = await backend.insert(table, rows)
      setCache((c) => ({ ...c, [table]: sortRows([...(c[table] as Tables[T][]), ...created]) }))
      return created
    } catch (e) {
      toast.error('Erro ao salvar', (e as Error).message)
      throw e
    }
  }, [cache, toast])

  const update = useCallback(async <T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>) => {
    setCache((c) => ({ ...c, [table]: (c[table] as Tables[T][]).map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
    try {
      await backend.update(table, id, patch)
    } catch (e) {
      toast.error('Erro ao atualizar', (e as Error).message)
      reload([table])
    }
  }, [reload, toast])

  const remove = useCallback(async (table: TableName, id: string, opts?: { undo?: boolean }) => {
    const row = (cache[table] as { id: string }[]).find((r) => r.id === id)
    setCache((c) => ({ ...c, [table]: (c[table] as { id: string }[]).filter((r) => r.id !== id) }))
    try {
      await backend.remove(table, id)
      if (row && opts?.undo !== false) {
        toast.show('Item excluído', {
          action: {
            label: 'Desfazer',
            run: async () => {
              const restored = await backend.insert(table, [row as never])
              setCache((c) => ({ ...c, [table]: sortRows([...(c[table] as never[]), ...restored]) }))
            },
          },
        })
      }
    } catch (e) {
      toast.error('Erro ao excluir', (e as Error).message)
      reload([table])
    }
  }, [cache, reload, toast])

  const event = useMemo(() => cache.events.find((e) => e.id === eventId) ?? null, [cache.events, eventId])

  const value: StoreCtx = { ready, mode: backend.mode, cache, eventId, event, setEventId, reload, insert, update, remove }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore fora do StoreProvider')
  return v
}

export function useRows<T extends TableName>(table: T): Tables[T][] {
  return useStore().cache[table]
}
