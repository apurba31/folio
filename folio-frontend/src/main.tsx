import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './hooks/useAuth'
import { MissingGoogleClientConfig } from './components/MissingGoogleClientConfig'
import { isConfiguredGoogleClientId } from './lib/googleClientId'
import { queryClient } from './lib/queryClient'
import './index.css'

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
const googleReady = isConfiguredGoogleClientId(googleClientId)

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found')
}

const appShell = (
  <QueryClientProvider client={queryClient}>
    {/*
      future flags: opt-in to React Router v7 behaviour early so the
      console warnings disappear and the upgrade to v7 will be a no-op.
      v7_startTransition: wraps navigations in React.startTransition.
      v7_relativeSplatPath: fixes relative path resolution inside splat routes.
    */}
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
)

createRoot(rootElement).render(
  <StrictMode>
    {googleReady ? (
      <GoogleOAuthProvider clientId={(googleClientId ?? '').trim()}>
        {appShell}
      </GoogleOAuthProvider>
    ) : (
      <MissingGoogleClientConfig />
    )}
  </StrictMode>,
)
