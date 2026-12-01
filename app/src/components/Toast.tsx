import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { CheckCircle2, AlertTriangle, X } from 'lucide-react'

interface ToastItem { id: number; title: string; desc?: string; kind: 'info' | 'error'; action?: { label: string; run: () => void } }
interface ToastApi {
  show: (title: string, opts?: { desc?: string; action?: ToastItem['action'] }) => void
  error: (title: string, desc?: string) => void
}
const Ctx = createContext<ToastApi | null>(null)
let seq = 0

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), [])
  const push = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = ++seq
    setItems((l) => [...l.slice(-3), { ...t, id }])
    setTimeout(() => dismiss(id), t.kind === 'error' ? 7000 : 4500)
  }, [dismiss])
  const api = useMemo<ToastApi>(() => ({
    show: (title, opts) => push({ title, desc: opts?.desc, action: opts?.action, kind: 'info' }),
    error: (title, desc) => push({ title, desc, kind: 'error' }),
  }), [push])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="fixed bottom-4 left-1/2 z-[100] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2 md:left-auto md:right-6 md:translate-x-0">
        {items.map((t) => (
          <div key={t.id} role="status" className="anim-in flex items-start gap-3 rounded-xl border border-line bg-ink px-4 py-3 text-sm text-paper shadow-xl">
            {t.kind === 'error' ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-300" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-300" />}
            <div className="min-w-0 flex-1">
              <div className="font-medium">{t.title}</div>
              {t.desc && <div className="mt-0.5 text-xs opacity-70">{t.desc}</div>}
            </div>
            {t.action && (
              <button className="rounded-md px-2 py-0.5 text-xs font-semibold text-amber-200 hover:bg-white/10" onClick={() => { t.action!.run(); dismiss(t.id) }}>
                {t.action.label}
              </button>
            )}
            <button aria-label="Fechar" className="opacity-60 hover:opacity-100" onClick={() => dismiss(t.id)}><X className="size-4" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useToast fora do ToastProvider')
  return v
}
