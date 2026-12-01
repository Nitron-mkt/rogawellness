import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ListChecks, Clock, UtensilsCrossed, Handshake, KanbanSquare, GanttChart, Megaphone, Lightbulb,
  CalendarRange, Menu, Moon, Sun, Search, Cloud, HardDrive, ChevronsUpDown, Plus, LogOut, X, Check,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { fmtShort, diffDays, today } from '../lib/dates'
import { Popover, MenuItem, Badge, cx } from './ui'
import { CommandPalette } from './CommandPalette'
import { supabase } from '../lib/backend'

export const NAV = [
  { section: '', items: [{ to: '/', label: 'Visão geral', icon: LayoutDashboard, key: 'v' }] },
  { section: 'Operação', items: [
    { to: '/checklists', label: 'Checklists', icon: ListChecks, key: 'c' },
    { to: '/tempo-e-movimento', label: 'Tempo & movimento', icon: Clock, key: 't' },
    { to: '/ab', label: 'A&B', icon: UtensilsCrossed, key: 'a' },
  ] },
  { section: 'Parcerias', items: [
    { to: '/patrocinios', label: 'Patrocínios & ativações', icon: Handshake, key: 'p' },
    { to: '/pipeline', label: 'Pipeline de pessoas', icon: KanbanSquare, key: 'i' },
    { to: '/gantt', label: 'Gantt de entregas', icon: GanttChart, key: 'g' },
  ] },
  { section: 'Comunicação', items: [{ to: '/conteudos', label: 'Conteúdos', icon: Megaphone, key: 'o' }] },
  { section: 'Aprendizado', items: [{ to: '/feedbacks', label: 'Feedbacks & lições', icon: Lightbulb, key: 'f' }] },
  { section: 'Configurar', items: [{ to: '/edicoes', label: 'Edições', icon: CalendarRange, key: 'e' }] },
]

function useTheme() {
  const [dark, setDark] = useState(() => {
    try { const s = localStorage.getItem('roga-theme'); if (s) return s === 'dark' } catch { /* */ }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  })
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try { localStorage.setItem('roga-theme', dark ? 'dark' : 'light') } catch { /* */ }
  }, [dark])
  return [dark, setDark] as const
}

function EventSwitcher() {
  const { cache, event, setEventId } = useStore()
  const nav = useNavigate()
  const d = event?.date ? diffDays(event.date, today()) : null
  return (
    <Popover
      width={268}
      trigger={(_, toggle) => (
        <button onClick={toggle} className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2.5 text-left transition hover:bg-white/10">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e9dcc3] font-display text-[15px] text-[#1f3a2e]">
            {event?.date ? fmtShort(event.date).split(' ')[0] : '—'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-white">{event ? `${event.name}` : 'Escolha uma edição'}</div>
            <div className="truncate text-xs text-white/60">
              {event ? `${event.edition} · ${d === null ? 'data a definir' : d > 0 ? `faltam ${d} dias` : d === 0 ? 'é hoje!' : 'encerrado'}` : '—'}
            </div>
          </div>
          <ChevronsUpDown className="size-4 text-white/50" />
        </button>
      )}
    >
      {(close) => (
        <>
          <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Edições</div>
          {[...cache.events].sort((a, b) => (b.date ?? '9').localeCompare(a.date ?? '9')).map((e) => (
            <MenuItem key={e.id} active={e.id === event?.id} onClick={() => { setEventId(e.id); close() }}>
              <span className="flex items-center gap-2">
                <span className="truncate">{e.name} · {e.edition}</span>
                {e.status === 'encerrado' && <Badge className="text-[10px]">encerrado</Badge>}
              </span>
            </MenuItem>
          ))}
          <div className="my-1 border-t border-line" />
          <MenuItem icon={<Plus className="size-4" />} onClick={() => { nav('/edicoes?nova=1'); close() }}>Nova edição</MenuItem>
        </>
      )}
    </Popover>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { mode, cache } = useStore()
  const [dark, setDark] = useTheme()
  const openFb = cache.feedbacks.filter((f) => f.status === 'aberto' && f.kind !== 'acerto').length
  const late = cache.checklist_items.filter((i) => i.status !== 'done' && i.due_date && i.due_date < today()).length
  const counts: Record<string, number> = { '/feedbacks': openFb, '/checklists': late }
  return (
    <div className="flex h-full flex-col bg-[#1f3a2e] text-white dark:bg-[#0f1714]">
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-5">
        <svg viewBox="0 0 64 64" className="size-8"><rect width="64" height="64" rx="16" fill="#e9dcc3" /><path d="M32 14c-8 8-12 15-12 22a12 12 0 0 0 24 0c0-7-4-14-12-22z" fill="#1f3a2e" /><path d="M32 26v24" stroke="#e9dcc3" strokeWidth="3" strokeLinecap="round" /></svg>
        <div>
          <div className="font-display text-[17px] leading-none">Roga Wellness</div>
          <div className="mt-1 text-[11px] uppercase tracking-[.16em] text-white/50">Organizador</div>
        </div>
      </div>
      <div className="px-3"><EventSwitcher /></div>
      <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-3 scroll-thin">
        {NAV.map((g) => (
          <div key={g.section} className="mt-3">
            {g.section && <div className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[.16em] text-white/40">{g.section}</div>}
            {g.items.map((it) => (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.to === '/'}
                onClick={onNavigate}
                className={({ isActive }) => cx('group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] transition', isActive ? 'bg-white/12 font-medium text-white' : 'text-white/70 hover:bg-white/6 hover:text-white')}
              >
                <it.icon className="size-[18px] opacity-90" />
                <span className="flex-1">{it.label}</span>
                {counts[it.to] ? <span className="rounded-full bg-[#c2673f] px-1.5 text-[11px] font-semibold leading-5 text-white">{counts[it.to]}</span> : null}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-1 border-t border-white/10 px-3 py-3">
        <span title={mode === 'supabase' ? 'Dados na nuvem (Supabase), sincronizados em tempo real' : 'Modo demonstração: dados salvos só neste navegador'} className="flex flex-1 items-center gap-2 px-2 text-xs text-white/60">
          {mode === 'supabase' ? <Cloud className="size-4 text-emerald-300" /> : <HardDrive className="size-4 text-amber-300" />}
          {mode === 'supabase' ? 'Nuvem · tempo real' : 'Modo demonstração'}
        </span>
        <button aria-label="Alternar tema" onClick={() => setDark(!dark)} className="grid size-8 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
          {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
        {supabase && (
          <button aria-label="Sair" title="Sair" onClick={() => supabase!.auth.signOut()} className="grid size-8 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
            <LogOut className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [palette, setPalette] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  const { event } = useStore()

  useEffect(() => setMobileOpen(false), [loc.pathname])
  useEffect(() => {
    let g = false
    let t: number | undefined
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName) || (e.target as HTMLElement).isContentEditable
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); return }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '/') { e.preventDefault(); setPalette(true); return }
      if (g) {
        const item = NAV.flatMap((s) => s.items).find((i) => i.key === e.key.toLowerCase())
        if (item) nav(item.to)
        g = false
        return
      }
      if (e.key === 'g') { g = true; clearTimeout(t); t = window.setTimeout(() => (g = false), 900) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [nav])

  return (
    <div className="flex h-full">
      <aside className="hidden w-[264px] shrink-0 md:block"><div className="fixed inset-y-0 w-[264px]"><Sidebar /></div></aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] md:hidden">
          <div className="anim-fade absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="anim-slide absolute inset-y-0 left-0 w-[284px]">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
            <button className="absolute right-3 top-5 text-white/70" onClick={() => setMobileOpen(false)} aria-label="Fechar menu"><X className="size-5" /></button>
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-line bg-paper/85 px-4 backdrop-blur md:px-8">
          <button className="grid size-9 place-items-center rounded-lg hover:bg-sunk md:hidden" onClick={() => setMobileOpen(true)} aria-label="Abrir menu"><Menu className="size-5" /></button>
          <div className="truncate text-sm font-medium md:hidden">{event ? `${event.name} · ${event.edition}` : 'Roga Wellness'}</div>
          <button onClick={() => setPalette(true)} className="ml-auto flex h-9 w-full max-w-[380px] items-center gap-2 rounded-lg border border-line bg-card px-3 text-sm text-muted transition hover:border-brand-2/50 md:ml-0">
            <Search className="size-4" />
            <span className="hidden flex-1 text-left sm:inline">Buscar ou criar…</span>
            <kbd className="hidden rounded border border-line bg-sunk px-1.5 text-[11px] sm:inline">Ctrl K</kbd>
          </button>
          <div className="hidden flex-1 md:block" />
          {event?.status === 'encerrado' && <span className="hidden md:block"><Badge tone="amber"><Check className="size-3" /> Edição encerrada — modo consulta</Badge></span>}
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-24 pt-6 md:px-8">{children}</main>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </div>
  )
}
