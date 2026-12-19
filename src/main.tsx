import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { startSync } from './offline/sync'
import './index.css'
import './styles/theme.css'

const stopSync = startSync()
if (import.meta.hot) import.meta.hot.dispose(stopSync)

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>,
)
