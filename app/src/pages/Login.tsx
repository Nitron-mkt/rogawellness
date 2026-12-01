import { useState } from 'react'
import { Mail } from 'lucide-react'
import { supabase } from '../lib/backend'
import { Button, Input, Label } from '../components/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [mode, setMode] = useState<'senha' | 'link'>('link')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true); setMsg(null)
    const r = mode === 'link'
      ? await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0], shouldCreateUser: false } })
      : await supabase.auth.signInWithPassword({ email, password: pass })
    setBusy(false)
    if (r.error) setMsg({ ok: false, text: r.error.message })
    else if (mode === 'link') setMsg({ ok: true, text: 'Enviamos um link de acesso para o seu e-mail.' })
  }

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-[#1f3a2e] p-12 text-[#f3ead8] lg:flex lg:flex-col lg:justify-between">
        <svg className="absolute -bottom-24 -right-24 size-[520px] opacity-[.07]" viewBox="0 0 64 64"><path d="M32 4c-14 14-21 26-21 38a21 21 0 0 0 42 0C53 30 46 18 32 4z" fill="currentColor" /></svg>
        <div className="font-display text-2xl">Roga Wellness</div>
        <div>
          <div className="font-display text-5xl leading-tight">Um dia desenhado<br />como uma respiração.</div>
          <p className="mt-4 max-w-md text-[#f3ead8]/70">Ativar · Desacelerar · Celebrar. O organizador que junta checklists, grade do dia, A&B, patrocínios, pipeline e conteúdo em um só lugar.</p>
        </div>
        <div className="text-sm text-[#f3ead8]/50">Roga Village · Atibaia (SP)</div>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h1 className="font-display text-3xl">Entrar</h1>
          <p className="mt-1 text-sm text-muted">Use o e-mail cadastrado pela equipe.</p>
          <label className="mt-6 block"><Label>E-mail</Label><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" autoFocus /></label>
          {mode === 'senha' && <label className="mt-3 block"><Label>Senha</Label><Input type="password" required value={pass} onChange={(e) => setPass(e.target.value)} /></label>}
          <Button type="submit" variant="primary" className="mt-5 w-full" disabled={busy} icon={mode === 'link' ? <Mail className="size-4" /> : undefined}>{busy ? 'Aguarde…' : mode === 'link' ? 'Receber link de acesso' : 'Entrar'}</Button>
          <button type="button" className="mt-3 w-full text-center text-sm text-muted hover:text-ink" onClick={() => setMode(mode === 'link' ? 'senha' : 'link')}>{mode === 'link' ? 'Prefiro entrar com senha' : 'Prefiro receber um link por e-mail'}</button>
          {msg && <p className={`mt-4 rounded-lg p-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200' : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-200'}`}>{msg.text}</p>}
        </form>
      </div>
    </div>
  )
}
