import { StrictMode } from 'react'
import type { CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster, toast } from 'sonner'
import App from './App.tsx'
import { ThemeProvider } from './components/ThemeProvider'
import { useTheme } from './lib/theme'
import './index.css'
import { API_BASE_URL } from './lib/apiClient'

// Warm the API container while the user is still on the sign-in screen.
fetch(`${API_BASE_URL}/api/ping`).catch(() => {});

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

// Cached data is reused for 30 s, so navigating between screens is instant and
// refocusing the tab doesn't refetch everything. Mutations invalidate what they touch.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, gcTime: 10 * 60_000, refetchOnWindowFocus: false, retry: 1 },
  },
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      if (mutation.meta?.inlineError) return;
      const message = error.message || 'Something went wrong. Please try again.';
      toast.error(message, { id: message });
    },
    onSuccess: (_data, _variables, _context, mutation) => {
      const message = mutation.meta?.successMessage;
      if (typeof message === 'string') toast.success(message, { id: message });
    },
  }),
});

const toasterStyle = {
  '--normal-bg': 'var(--popover)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--border)',
  '--border-radius': 'var(--radius)',
} as CSSProperties;

function ThemedToaster() {
  const { resolved } = useTheme();
  return <Toaster theme={resolved} position="bottom-right" expand visibleToasts={4} gap={10} mobileOffset={{ bottom: 84 }} closeButton style={toasterStyle} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <GoogleOAuthProvider clientId={googleClientId}>
        <QueryClientProvider client={queryClient}>
          <App />
          <ThemedToaster />
        </QueryClientProvider>
      </GoogleOAuthProvider>
    </ThemeProvider>
  </StrictMode>,
)