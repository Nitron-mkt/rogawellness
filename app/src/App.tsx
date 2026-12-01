import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { Layout } from './components/Layout'
import { StoreProvider, useStore } from './lib/store'
import { ToastProvider } from './components/Toast'
import { supabase } from './lib/backend'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'

const Checklists = lazy(() => import('./pages/Checklists'))
const RunOfShow = lazy(() => import('./pages/RunOfShow'))
const AB = lazy(() => import('./pages/AB'))
const Sponsors = lazy(() => import('./pages/Sponsors'))
const Pipeline = lazy(() => import('./pages/Pipeline'))
const Gantt = lazy(() => import('./pages/Gantt'))
const Contents = lazy(() => import('./pages/Contents'))
const Feedbacks = lazy(() => import('./pages/Feedbacks'))
const Editions = lazy(() => import('./pages/Editions'))

function Loading() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-sunk" />
      <div className="grid gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-sunk" />)}</div>
      <div className="h-72 animate-pulse rounded-2xl bg-sunk" />
    </div>
  )
}

function Shell() {
  const { ready } = useStore()
  return (
    <Layout>
      {!ready ? <Loading /> : (
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/checklists" element={<Checklists />} />
            <Route path="/tempo-e-movimento" element={<RunOfShow />} />
            <Route path="/ab" element={<AB />} />
            <Route path="/patrocinios" element={<Sponsors />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/gantt" element={<Gantt />} />
            <Route path="/conteudos" element={<Contents />} />
            <Route path="/feedbacks" element={<Feedbacks />} />
            <Route path="/edicoes" element={<Editions />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </Suspense>
      )}
    </Layout>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (supabase && session === undefined) return null
  return (
    <ToastProvider>
      {supabase && !session ? <Login /> : (
        <HashRouter>
          <StoreProvider><Shell /></StoreProvider>
        </HashRouter>
      )}
    </ToastProvider>
  )
}
