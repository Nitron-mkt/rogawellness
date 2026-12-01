import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { EVENT_TABLES, type TableName, type Tables } from './types'
import { buildSeed } from './seed'

type Row = Record<string, unknown> & { id: string }

export interface Backend {
  mode: 'local' | 'supabase'
  list<T extends TableName>(table: T, eventId?: string | null): Promise<Tables[T][]>
  insert<T extends TableName>(table: T, rows: Partial<Tables[T]>[]): Promise<Tables[T][]>
  update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>): Promise<void>
  remove(table: TableName, id: string): Promise<void>
  subscribe(onChange: (table: TableName) => void): () => void
}

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)

const now = () => new Date().toISOString()

/* ---------------- Modo demonstração: tudo no navegador ---------------- */
const LS_KEY = 'roga-organizer-db-v1'

function loadDb(): Record<string, Row[]> {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* storage indisponível */ }
  const seeded = buildSeed() as unknown as Record<string, Row[]>
  saveDb(seeded)
  return seeded
}
function saveDb(db: Record<string, Row[]>) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(db)) } catch { /* ignore */ }
}

export function resetLocalDb() {
  try { localStorage.removeItem(LS_KEY) } catch { /* ignore */ }
}

class LocalBackend implements Backend {
  mode = 'local' as const
  private db = loadDb()
  private listeners = new Set<(t: TableName) => void>()

  constructor() {
    window.addEventListener('storage', (e) => {
      if (e.key !== LS_KEY) return
      this.db = loadDb()
      ;(Object.keys(this.db) as TableName[]).forEach((t) => this.listeners.forEach((l) => l(t)))
    })
  }
  private t(table: TableName) { return (this.db[table] ??= []) }
  private persist(table: TableName) { saveDb(this.db); this.listeners.forEach((l) => l(table)) }

  async list<T extends TableName>(table: T, eventId?: string | null) {
    let rows = this.t(table)
    if (EVENT_TABLES.includes(table) && eventId) rows = rows.filter((r) => r.event_id === eventId)
    return structuredClone(rows) as unknown as Tables[T][]
  }
  async insert<T extends TableName>(table: T, rows: Partial<Tables[T]>[]) {
    const out = rows.map((r) => ({ id: uid(), created_at: now(), updated_at: now(), ...r }) as Row)
    this.t(table).push(...out)
    this.persist(table)
    return structuredClone(out) as unknown as Tables[T][]
  }
  async update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>) {
    const rows = this.t(table)
    const i = rows.findIndex((r) => r.id === id)
    if (i >= 0) rows[i] = { ...rows[i], ...(patch as Row), id, updated_at: now() }
    this.persist(table)
  }
  async remove(table: TableName, id: string) {
    this.db[table] = this.t(table).filter((r) => r.id !== id)
    if (table === 'events') for (const t of EVENT_TABLES) this.db[t] = this.t(t).filter((r) => r.event_id !== id)
    if (table === 'blocks') this.db.checklist_items = this.t('checklist_items').filter((r) => r.block_id !== id)
    this.persist(table)
  }
  subscribe(fn: (t: TableName) => void) {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }
}

/* ---------------- Supabase (nuvem, multiusuário, tempo real) ---------------- */
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Schema onde ficam as tabelas do organizador (no projeto hyakgroup: "roga") */
export const DB_SCHEMA = (import.meta.env.VITE_SUPABASE_SCHEMA as string | undefined) || 'roga'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabase: SupabaseClient<any, any, any> | null = URL && KEY ? createClient(URL, KEY, { db: { schema: DB_SCHEMA } }) : null

class SupabaseBackend implements Backend {
  mode = 'supabase' as const
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(private sb: SupabaseClient<any, any, any>) {}

  async list<T extends TableName>(table: T, eventId?: string | null) {
    let q = this.sb.from(table).select('*').order('position', { ascending: true, nullsFirst: false }).order('created_at')
    if (EVENT_TABLES.includes(table) && eventId) q = q.eq('event_id', eventId)
    const { data, error } = await q
    if (error) throw error
    return (data ?? []) as Tables[T][]
  }
  async insert<T extends TableName>(table: T, rows: Partial<Tables[T]>[]) {
    const withIds = rows.map((r) => ({ id: uid(), ...r }))
    const { data, error } = await this.sb.from(table).insert(withIds).select()
    if (error) throw error
    return (data ?? []) as Tables[T][]
  }
  async update<T extends TableName>(table: T, id: string, patch: Partial<Tables[T]>) {
    const { error } = await this.sb.from(table).update(patch as never).eq('id', id)
    if (error) throw error
  }
  async remove(table: TableName, id: string) {
    const { error } = await this.sb.from(table).delete().eq('id', id)
    if (error) throw error
  }
  subscribe(fn: (t: TableName) => void) {
    const ch = this.sb
      .channel('roga-all')
      .on('postgres_changes', { event: '*', schema: DB_SCHEMA }, (p) => fn(p.table as TableName))
      .subscribe()
    return () => { this.sb.removeChannel(ch) }
  }
}

export const backend: Backend = supabase ? new SupabaseBackend(supabase) : new LocalBackend()
