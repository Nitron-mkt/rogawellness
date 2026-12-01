import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import type { Opt, Tone } from '../lib/meta'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Botões ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'subtle' | 'ghost' | 'danger' | 'outline'; size?: 'sm' | 'md' | 'icon'; icon?: ReactNode }
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'subtle', size = 'md', icon, className, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      {...rest}
      className={cx(
        'inline-flex shrink-0 select-none items-center justify-center gap-1.5 rounded-lg font-medium transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50',
        size === 'sm' && 'h-8 px-2.5 text-[13px]',
        size === 'md' && 'h-9 px-3.5 text-sm',
        size === 'icon' && 'size-8',
        variant === 'primary' && 'bg-brand text-paper shadow-sm hover:bg-brand-2',
        variant === 'subtle' && 'bg-sunk text-ink hover:bg-line',
        variant === 'ghost' && 'text-muted hover:bg-sunk hover:text-ink',
        variant === 'outline' && 'border border-line bg-card text-ink hover:bg-sunk',
        variant === 'danger' && 'bg-red-600 text-white hover:bg-red-700',
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
})

/* ---------- Badges ---------- */
export function Badge({ tone = 'neutral', children, className, dot }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cx(`tone-${tone}`, 't-bg t-fg inline-flex max-w-full items-center gap-1.5 truncate whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', className)}>
      {dot && <span className="t-solid size-1.5 shrink-0 rounded-full" />}
      {children}
    </span>
  )
}

/* ---------- Popover genérico ---------- */
export function Popover({ trigger, children, align = 'left', width = 220 }: { trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; width?: number }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useEffect(() => {
    if (!open) return
    const r = anchor.current!.getBoundingClientRect()
    const left = align === 'right' ? r.right - width : r.left
    const maxLeft = window.innerWidth - width - 8
    const below = r.bottom + 6
    const top = below + 320 > window.innerHeight && r.top > 340 ? r.top - 6 : below
    setPos({ top, left: Math.max(8, Math.min(left, maxLeft)) })
    const onDown = (e: MouseEvent) => {
      if (!panel.current?.contains(e.target as Node) && !anchor.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, align, width])

  const flipUp = open && anchor.current && pos.top < anchor.current.getBoundingClientRect().top
  return (
    <>
      <span ref={anchor} className="inline-flex max-w-full">{trigger(open, () => setOpen((o) => !o))}</span>
      {open && createPortal(
        <div
          ref={panel}
          style={{ top: pos.top, left: pos.left, width, transform: flipUp ? 'translateY(-100%)' : undefined }}
          className="anim-in fixed z-[90] max-h-[320px] overflow-auto rounded-xl border border-line bg-card p-1 shadow-xl scroll-thin"
        >
          {children(() => setOpen(false))}
        </div>,
        document.body,
      )}
    </>
  )
}

export function MenuItem({ children, onClick, active, icon, danger }: { children: ReactNode; onClick: () => void; active?: boolean; icon?: ReactNode; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cx('flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-sunk', danger && 'text-red-600')}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {active && <Check className="size-4 text-brand" />}
    </button>
  )
}

/** Badge clicável que troca o valor (status, prioridade, etapa...) */
export function OptPicker({ value, options, onChange, size = 'md', placeholder = 'Definir' }: { value: string | null | undefined; options: Opt[]; onChange: (v: string) => void; size?: 'sm' | 'md'; placeholder?: string }) {
  const cur = options.find((o) => o.value === value)
  return (
    <Popover
      width={210}
      trigger={(_, toggle) => (
        <button type="button" onClick={(e) => { e.stopPropagation(); toggle() }} className="group inline-flex max-w-full items-center rounded-full hover:brightness-95">
          {cur ? (
            <Badge tone={cur.tone} dot className={size === 'sm' ? 'text-[11px]' : ''}>{cur.label}<ChevronDown className="size-3 opacity-0 group-hover:opacity-60" /></Badge>
          ) : (
            <span className="rounded-full border border-dashed border-line px-2 py-0.5 text-xs text-muted">{placeholder}</span>
          )}
        </button>
      )}
    >
      {(close) => options.map((o) => (
        <MenuItem key={o.value} active={o.value === value} onClick={() => { onChange(o.value); close() }}>
          <Badge tone={o.tone} dot>{o.label}</Badge>
        </MenuItem>
      ))}
    </Popover>
  )
}

/* ---------- Campos ---------- */
const fieldCls = 'w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink placeholder:text-muted/70 outline-none transition focus:border-brand-2 focus:ring-2 focus:ring-[var(--ring)]'
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} {...p} className={cx(fieldCls, 'h-9', className)} />
})
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} rows={3} {...p} className={cx(fieldCls, 'min-h-[76px] resize-y leading-relaxed', className)} />
})
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  const base = className?.includes('w-') ? fieldCls.replace('w-full ', '') : fieldCls
  return <select {...p} className={cx(base, 'h-9 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-8', className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23889' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>{children}</select>
}
export function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1 flex items-baseline justify-between text-xs font-medium text-muted">
      {children}
      {hint && <span className="font-normal opacity-70">{hint}</span>}
    </span>
  )
}

export function SearchBox({ value, onChange, placeholder = 'Buscar…', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={cx('relative flex items-center', className)}>
      <Search className="pointer-events-none absolute left-2.5 size-4 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cx(fieldCls, 'h-9 pl-8 pr-7')} />
      {value && <button className="absolute right-2 text-muted hover:text-ink" onClick={() => onChange('')} aria-label="Limpar"><X className="size-3.5" /></button>}
    </label>
  )
}

/** Texto editável inline: clica, edita, Enter/blur salva, Esc cancela */
export function InlineText({ value, onSave, className, placeholder = 'Sem título', multiline }: { value: string; onSave: (v: string) => void; className?: string; placeholder?: string; multiline?: boolean }) {
  const [editing, setEditing] = useState(false)
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  const commit = () => { setEditing(false); if (v.trim() !== value) onSave(v.trim()) }
  if (!editing)
    return (
      <span role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setEditing(true)} onClick={(e) => { e.stopPropagation(); setEditing(true) }} className={cx('cursor-text rounded px-0.5 hover:bg-sunk', !value && 'text-muted', className)}>
        {value || placeholder}
      </span>
    )
  const common = {
    autoFocus: true,
    value: v,
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV(e.target.value),
    onBlur: commit,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !(multiline && e.shiftKey)) { e.preventDefault(); commit() }
      if (e.key === 'Escape') { setV(value); setEditing(false) }
    },
    className: cx('w-full rounded border border-brand-2 bg-card px-1 outline-none', className),
  }
  return multiline ? <textarea rows={2} {...common} /> : <input {...common} />
}

/* ---------- Superfícies ---------- */
export function Card({ children, className, ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx('rounded-2xl border border-line bg-card', className)}>{children}</div>
}

export function PageHeader({ title, subtitle, actions, eyebrow }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-semibold uppercase tracking-[.14em] text-accent">{eyebrow}</div>}
        <h1 className="font-display text-[28px] leading-tight tracking-tight md:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Progress({ value, tone = 'green', className }: { value: number; tone?: Tone; className?: string }) {
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-sunk', className)}>
      <div className={cx(`tone-${tone}`, 't-solid h-full rounded-full transition-[width] duration-500')} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function Ring({ value, size = 44, stroke = 5, tone = 'green', children }: { value: number; size?: number; stroke?: number; tone?: Tone; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className={cx(`tone-${tone}`, 'relative grid shrink-0 place-items-center')} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sunk)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--t-solid)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="absolute text-[11px] font-semibold">{children ?? `${Math.round(value)}%`}</span>
    </div>
  )
}

export function Avatar({ name, size = 24 }: { name?: string | null; size?: number }) {
  if (!name) return null
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join('')
  const tones: Tone[] = ['green', 'amber', 'violet', 'blue', 'clay', 'teal']
  const tone = tones[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % tones.length]
  return (
    <span title={name} className={cx(`tone-${tone}`, 't-bg t-fg inline-grid shrink-0 place-items-center rounded-full font-semibold')} style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {initials}
    </span>
  )
}

export function Empty({ icon, title, desc, action }: { icon?: ReactNode; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-11 place-items-center rounded-full bg-sunk text-muted">{icon}</div>}
      <div className="font-medium">{title}</div>
      {desc && <p className="mt-1 max-w-sm text-sm text-muted">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; count?: number }[]; className?: string }) {
  return (
    <div className={cx('inline-flex max-w-full overflow-x-auto rounded-xl bg-sunk p-1 scroll-thin', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx('flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition', value === o.value ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink')}
        >
          {o.label}
          {o.count !== undefined && <span className="rounded-full bg-sunk px-1.5 text-[11px] text-muted">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Stat({ label, value, hint, tone = 'neutral', icon }: { label: string; value: ReactNode; hint?: ReactNode; tone?: Tone; icon?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between text-xs font-medium text-muted">
        {label}
        {icon && <span className={cx(`tone-${tone}`, 't-bg t-fg grid size-7 place-items-center rounded-lg')}>{icon}</span>}
      </div>
      <div className="mt-2 font-display text-[28px] leading-none tracking-tight">{value}</div>
      {hint && <div className="mt-1.5 text-xs text-muted">{hint}</div>}
    </Card>
  )
}

/* ---------- Painel lateral e modal ---------- */
export function Drawer({ open, onClose, title, children, footer, width = 520 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <div className="anim-fade absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={onClose} />
      <div className="anim-slide absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-card shadow-2xl" style={{ maxWidth: width }}>
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1 font-display text-xl">{title}</div>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Fechar"><X className="size-4" /></Button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 scroll-thin">{children}</div>
        {footer && <div className="flex items-center gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Modal({ open, onClose, title, children, footer, width = 480 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[85] grid place-items-center p-4">
      <div className="anim-fade absolute inset-0 bg-black/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="anim-in relative w-full rounded-2xl border border-line bg-card shadow-2xl" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between px-5 pt-5">
          <div className="font-display text-xl">{title}</div>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Fechar"><X className="size-4" /></Button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function useConfirm() {
  const [state, setState] = useState<{ title: string; desc?: string; resolve: (v: boolean) => void } | null>(null)
  const ask = (title: string, desc?: string) => new Promise<boolean>((resolve) => setState({ title, desc, resolve }))
  const node = (
    <Modal
      open={!!state}
      onClose={() => { state?.resolve(false); setState(null) }}
      title={state?.title}
      footer={<>
        <Button variant="ghost" onClick={() => { state?.resolve(false); setState(null) }}>Cancelar</Button>
        <Button variant="danger" onClick={() => { state?.resolve(true); setState(null) }}>Confirmar</Button>
      </>}
    >
      <p className="text-sm text-muted">{state?.desc}</p>
    </Modal>
  )
  return [ask, node] as const
}
