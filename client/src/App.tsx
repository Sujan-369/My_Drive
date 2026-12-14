import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthorizedHandler } from './lib/apiClient';
import { SignInScreen } from './features/auth/SignInScreen';
import { AppShell } from './components/AppShell';
import { CommandPalette } from './components/CommandPalette';
import { MobileNav } from './components/MobileNav';
import { PageSkeleton, PreviewSkeleton } from './components/skeletons';
import { Sidebar } from './components/Sidebar';
import type { View } from './lib/navigation';
import type { AuthResponse } from './features/auth/authApi';
import { authApi } from './features/auth/authApi';
import { FileBrowser } from './features/files/FileBrowser';
import { TrashScreen } from './features/trash/TrashScreen';
import { StarredScreen } from './features/starred/StarredScreen';
import { HomeScreen } from './features/home/HomeScreen';
import { RecentScreen } from './features/recent/RecentScreen';
import { SearchScreen } from './features/search/SearchScreen';
import { SharedWithMeScreen } from './features/sharing/SharedWithMeScreen';
import { SharedFolderScreen } from './features/sharing/SharedFolderScreen';
import { InsightsScreen } from './features/insights/InsightsScreen';

const PreviewScreen = lazy(() => import('./features/preview/PreviewScreen').then((m) => ({ default: m.PreviewScreen })));
const SettingsScreen = lazy(() => import('./features/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen })));

type AuthState = 'loading' | AuthResponse | null;
interface SharedFolder { id: string; name: string; }
interface NavSnapshot {
  view: View;
  previewFileId: string | null;
  showSettings: boolean;
  sharedFolder: SharedFolder | null;
}

function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload.exp) return false;
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

// Each screen change is recorded in the browser history, so Back and Forward work and a reload keeps your place.
function readNav(state: unknown = window.history.state): NavSnapshot | null {
  const s = state as Partial<NavSnapshot> | null;
  if (!s || typeof s.view !== 'string') return null;
  return { view: s.view, previewFileId: s.previewFileId ?? null, showSettings: s.showSettings ?? false, sharedFolder: s.sharedFolder ?? null };
}

const sameNav = (a: NavSnapshot, b: NavSnapshot) =>
  a.view === b.view && a.previewFileId === b.previewFileId && a.showSettings === b.showSettings && a.sharedFolder?.id === b.sharedFolder?.id;

function App() {
  const queryClient = useQueryClient();
  const [auth, setAuth] = useState<AuthState>('loading');
  const [view, setView] = useState<View>(() => readNav()?.view ?? ((sessionStorage.getItem('view') as View) || 'home'));
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('searchQuery') || '');
  const [previewFileId, setPreviewFileId] = useState<string | null>(() => readNav()?.previewFileId ?? null);
  const [showSettings, setShowSettings] = useState(() => readNav()?.showSettings ?? false);
  const [sharedFolder, setSharedFolder] = useState<SharedFolder | null>(() => readNav()?.sharedFolder ?? null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [browserMounted, setBrowserMounted] = useState(view === 'my-drive');
  const mainRef = useRef<HTMLElement>(null);
  // The screen to return to when a search is cleared.
  const lastViewRef = useRef<View>('home');

  const resetSession = useCallback(() => {
    localStorage.removeItem('auth_token');
    queryClient.clear();
    setPreviewFileId(null);
    setShowSettings(false);
    setSharedFolder(null);
    setAuth(null);
  }, [queryClient]);

  // Any 401 on an authenticated request (expired or revoked token) signs the user out.
  useEffect(() => {
    setUnauthorizedHandler(resetSession);
    return () => setUnauthorizedHandler(null);
  }, [resetSession]);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token || isTokenExpired(token)) {
      if (token) localStorage.removeItem('auth_token');
      setAuth(null);
      return;
    }
    authApi.getMe()
      .then((user) => setAuth({ token, userId: user.userId, organizationId: user.organizationId, email: user.email, displayName: user.displayName, pictureUrl: user.pictureUrl }))
      .catch(() => {
        localStorage.removeItem('auth_token');
        setAuth(null);
      });
  }, []);

  useEffect(() => { sessionStorage.setItem('view', view); }, [view]);
  useEffect(() => { sessionStorage.setItem('searchQuery', searchQuery); }, [searchQuery]);
  useEffect(() => { if (view === 'my-drive') setBrowserMounted(true); }, [view]);
  useEffect(() => { mainRef.current?.scrollTo({ top: 0 }); }, [view, previewFileId, showSettings, sharedFolder]);

  const isSignedIn = auth !== null && auth !== 'loading';

  // Record screen changes in the history; popstate (Back/Forward) feeds them back into state.
  useEffect(() => {
    if (!isSignedIn) return;
    const next: NavSnapshot = { view, previewFileId, showSettings, sharedFolder };
    const current = readNav();
    if (current && sameNav(current, next)) return;
    if (current) window.history.pushState(next, '');
    else window.history.replaceState(next, '');
  }, [isSignedIn, view, previewFileId, showSettings, sharedFolder]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const snapshot = readNav(e.state);
      if (!snapshot) return;
      setView(snapshot.view);
      setPreviewFileId(snapshot.previewFileId);
      setShowSettings(snapshot.showSettings);
      setSharedFolder(snapshot.sharedFolder);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const goBack = useCallback(() => {
    if (window.history.length > 1) window.history.back();
    else {
      setPreviewFileId(null);
      setShowSettings(false);
    }
  }, []);

  const openPalette = useCallback(() => setPaletteOpen(true), []);

  useEffect(() => {
    if (!isSignedIn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!e.repeat) setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSignedIn]);

  const handleSignedIn = (result: AuthResponse) => {
    setAuth(result);
    localStorage.setItem('auth_token', result.token);
  };

  const handleNavigate = (next: View) => {
    setPreviewFileId(null);
    setShowSettings(false);
    setSharedFolder(null);
    setSearchQuery('');
    setView(next);
  };

  const handleSearch = (query: string) => {
    setPreviewFileId(null);
    setShowSettings(false);
    setSharedFolder(null);
    setSearchQuery(query);
    if (query.trim()) {
      if (view !== 'search') lastViewRef.current = view;
      setView('search');
    } else if (view === 'search') {
      setView(lastViewRef.current);
    }
  };

  const handleOpenSettings = () => {
    setPreviewFileId(null);
    setShowSettings(true);
  };

  const handleOpenPreview = (fileId: string) => {
    setShowSettings(false);
    setPreviewFileId(fileId);
  };

  if (auth === 'loading') return <div className="min-h-dvh bg-background" />;
  if (!auth) return <SignInScreen onSignedIn={handleSignedIn} />;

  const overlay = showSettings ? 'settings' : previewFileId ? 'preview' : null;
  const browserActive = view === 'my-drive' && overlay === null;

  const renderView = () => {
    if (view === 'search') return <SearchScreen query={searchQuery} onOpenPreview={handleOpenPreview} onClear={() => handleSearch('')} />;
    if (view === 'home') return <HomeScreen auth={auth} onOpenPreview={handleOpenPreview} />;
    if (view === 'trash') return <TrashScreen />;
    if (view === 'starred') return <StarredScreen />;
    if (view === 'insights') return <InsightsScreen onOpenPreview={handleOpenPreview} />;
    if (view === 'recent') return <RecentScreen onOpenPreview={handleOpenPreview} />;
    if (view === 'shared') {
      return sharedFolder ? (
        <SharedFolderScreen key={sharedFolder.id} root={sharedFolder} onBack={() => setSharedFolder(null)} onOpenPreview={handleOpenPreview} />
      ) : (
        <SharedWithMeScreen onOpenPreview={handleOpenPreview} onOpenFolder={(id, name) => setSharedFolder({ id, name })} />
      );
    }
    return null; // 'my-drive' stays mounted below so folder position survives opening a file
  };

  return (
    <>
      <AppShell
        user={{ name: auth.displayName, email: auth.email, pictureUrl: auth.pictureUrl }}
        onOpenPalette={openPalette}
        onOpenSettings={handleOpenSettings}
        onSignOut={resetSession}
      >
        <Sidebar activeView={view} onNavigate={handleNavigate} isMobileOpen={isMobileMenuOpen} onMobileClose={() => setIsMobileMenuOpen(false)} />
        <main ref={mainRef} id="app-main" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto focus:outline-none">
          <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:px-8 md:pb-12 md:pt-8">
            {browserMounted && (
              <div hidden={!browserActive}>
                <FileBrowser active={browserActive} onOpenPreview={handleOpenPreview} />
              </div>
            )}
            <Suspense fallback={overlay === 'preview' ? <PreviewSkeleton /> : <PageSkeleton />}>
              {overlay === 'settings' && <SettingsScreen auth={auth} onBack={goBack} onSignOut={resetSession} />}
              {overlay === 'preview' && previewFileId && <PreviewScreen fileId={previewFileId} onBack={goBack} />}
            </Suspense>
            {overlay === null && view !== 'my-drive' && (
              <div key={view} className="animate-in fade-in-0 duration-200">{renderView()}</div>
            )}
          </div>
        </main>
      </AppShell>
      <MobileNav activeView={view} onNavigate={handleNavigate} onOpenMenu={() => setIsMobileMenuOpen(true)} />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onNavigate={handleNavigate}
        onOpenPreview={handleOpenPreview}
        onOpenSettings={handleOpenSettings}
        onSearch={handleSearch}
      />
    </>
  );
}

export default App;