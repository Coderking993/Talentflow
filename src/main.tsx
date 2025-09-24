import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import './styles.css'
import { makeServer } from './mocks/server'

// Start Mirage mock server both in dev and production (static deploy) so API endpoints exist on Vercel.
// In a real app you'd swap this for real backend calls.
if (typeof window !== 'undefined') {
  // Avoid double start (hot reload in dev)
  // @ts-ignore
  if (!window.__MIRAGE__) {
    makeServer({ environment: import.meta.env.PROD ? 'production' : 'development' })
    // @ts-ignore
    window.__MIRAGE__ = true
    if (import.meta.env.PROD) {
      // eslint-disable-next-line no-console
      console.info('[Mirage] Mock API running in production build (no real backend configured).')
    }
  }
}

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
)
