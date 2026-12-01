// Utilitários de data sem dependências (datas no formato YYYY-MM-DD, fuso local)
export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parseISO = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s: string, n: number) => { const d = parseISO(s); d.setDate(d.getDate() + n); return toISO(d) }
export const today = () => toISO(new Date())
export const diffDays = (a: string, b: string) => Math.round((parseISO(a).getTime() - parseISO(b).getTime()) / 86400000)
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const WEEK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const fmtShort = (s: string | null | undefined) => { if (!s) return '—'; const d = parseISO(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const fmtLong = (s: string | null | undefined) => { if (!s) return 'Data a definir'; const d = parseISO(s); return `${WEEK[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}` }
export const monthLabel = (s: string) => { const d = parseISO(s); return `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` }
export const weekday = (s: string) => WEEK[parseISO(s).getDay()]
export const relDay = (s: string | null | undefined, ref = today()) => {
  if (!s) return ''
  const n = diffDays(s, ref)
  if (n === 0) return 'hoje'
  if (n === 1) return 'amanhã'
  if (n === -1) return 'ontem'
  return n > 0 ? `em ${n} dias` : `há ${-n} dias`
}
export const toMin = (t: string | null | undefined) => { if (!t) return 0; const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0) }
export const fromMin = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
export const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }
export const dLabel = (offset: number) => (offset === 0 ? 'Dia D' : offset < 0 ? `D${offset}` : `D+${offset}`)
