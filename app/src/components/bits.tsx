import { CalendarDays, Check } from 'lucide-react'
import { diffDays, fmtShort, today } from '../lib/dates'
import { cx } from './ui'

export function DueBadge({ date, done }: { date: string | null | undefined; done?: boolean }) {
  if (!date) return null
  const n = diffDays(date, today())
  const tone = done ? 'text-muted' : n < 0 ? 'text-red-600 dark:text-red-400 font-semibold' : n <= 3 ? 'text-amber-700 dark:text-amber-300 font-medium' : 'text-muted'
  return (
    <span title={date} className={cx('inline-flex items-center gap-1 whitespace-nowrap text-xs', tone)}>
      <CalendarDays className="size-3.5" />
      {fmtShort(date)}
      {!done && n < 0 && <span>· {-n}d atraso</span>}
    </span>
  )
}

export function CheckCircle({ checked, onToggle, tone = 'green', size = 20 }: { checked: boolean; onToggle: () => void; tone?: string; size?: number }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={(e) => { e.stopPropagation(); onToggle() }}
      className={cx(`tone-${tone}`, 'grid shrink-0 place-items-center rounded-full border-2 transition', checked ? 't-solid t-border text-white' : 'border-line hover:border-[var(--t-solid)]')}
      style={{ width: size, height: size }}
    >
      {checked && <Check className="size-3" strokeWidth={3} />}
    </button>
  )
}

export const money = (n: number | null | undefined) =>
  n === null || n === undefined ? '—' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: n % 1 ? 2 : 0 })

export const compact = (n: number | null | undefined) =>
  n === null || n === undefined ? '—' : n.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })

/** Exporta linhas como CSV (abre no Excel / Google Sheets) */
export function downloadCSV(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return
  const cols = Object.keys(rows[0])
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '﻿' + [cols.join(';'), ...rows.map((r) => cols.map((c) => esc(r[c])).join(';'))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
