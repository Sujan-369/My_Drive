import { StrictMode } from 'react'
import type { CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster, toast } from 'sonner'
import App from './App.tsx'
import './index.css'
import { API_BASE_URL } from './lib/apiClient'

// Warm the API container while the user is still on the sign-in screen.
fetch(`${API_BASE_URL}/api/ping`).catch(() => {});

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

// One place for mutation feedback. A mutation opts out of the error toast with
// meta.inlineError (its dialog shows the message by the field) and opts in to a
// success toast with meta.successMessage.
const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      if (mutation.meta?.inlineError) return;
      toast.error(error.message || 'Something went wrong. Please try again.');
    },
    onSuccess: (_data, _variables, _context, mutation) => {
      const message = mutation.meta?.successMessage;
      if (typeof message === 'string') toast.success(message);
    },
  }),
});

const toasterStyle = {
  '--normal-bg': 'var(--popover)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--border)',
  '--border-radius': 'var(--radius)',
} as CSSProperties;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={googleClientId}>
      <QueryClientProvider client={queryClient}>
        <App />
        <Toaster theme="dark" position="bottom-right" closeButton style={toasterStyle} />
      </QueryClientProvider>
    </GoogleOAuthProvider>
  </StrictMode>,
)