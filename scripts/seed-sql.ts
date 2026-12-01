// Gera supabase/seed.sql com o mesmo conteúdo do modo demonstração (etapas do pipeline + histórico do ClickUp).
// Uso: npx esbuild scripts/seed-sql.ts --bundle --platform=node --outfile=/tmp/seed.cjs && node /tmp/seed.cjs > supabase/seed.sql
import { buildSeed } from '../app/src/lib/seed'

const lit = (v: unknown): string => {
  if (v === null || v === undefined || v === '') return 'null'
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  return `'${String(v).replace(/'/g, "''")}'`
}
const seed = buildSeed() as unknown as Record<string, Record<string, unknown>[]>
const order = ['events', 'pipeline_stages', 'feedbacks', 'people', 'run_of_show', 'contents']
const out = ['-- Gerado por scripts/seed-sql.ts — histórico do Roga Wellness (ClickUp) + etapas espelhadas do GHL', 'begin;']
for (const t of order) {
  for (const row of seed[t]) {
    const cols = Object.keys(row).filter((c) => !(t === 'run_of_show' && c === 'start_time' && row[c] === ''))
    out.push(`insert into public.${t} (${cols.join(', ')}) values (${cols.map((c) => lit(row[c])).join(', ')}) on conflict (id) do nothing;`)
  }
}
out.push('commit;')
console.log(out.join('\n'))
