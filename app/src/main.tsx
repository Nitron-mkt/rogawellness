import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

try { if (localStorage.getItem('roga-theme') === 'dark' || (!localStorage.getItem('roga-theme') && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark') } catch { /* */ }

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
