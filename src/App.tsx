import { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PasscodeGate } from './components/PasscodeGate.tsx';
import { AdminAuthGate } from './features/admin/AdminAuthGate.tsx';
import { AdminStudio } from './features/admin/AdminStudio.tsx';
import { MagicBoxPage } from './features/magic/MagicBoxPage.tsx';
import { CinematicPlayer } from './features/player/CinematicPlayer.tsx';
import { buildDefaultPublicPayload } from './lib/defaultData.ts';
import { ENV_CONFIG, isSupabaseConfigured } from './lib/envConfig.ts';
import { showLocalLoveNotification } from './lib/notifications.ts';
import { soundEngine } from './lib/soundEngine.ts';
import { supabase } from './lib/supabase.ts';
import {
  checkIsAdminUser,
  loadPublicPublishedSite,
} from './services/universeService.ts';
import type { AdminUserSession, PublicPublishedPayload } from './types/universe.ts';

type AppView = 'public' | 'magic' | 'admin' | 'preview';

function resolveRouteFromLocation(): AppView {
  if (typeof window === 'undefined') return 'public';
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash;
  if (path === '/admin' || hash === '#/admin') return 'admin';
  if (path === '/magic' || hash === '#/magic') return 'magic';
  return 'public';
}

export default function App() {
  const [view, setView] = useState<AppView>(() => resolveRouteFromLocation());
  const [publicData, setPublicData] = useState<PublicPublishedPayload>(() =>
    buildDefaultPublicPayload()
  );
  const [previewPayload, setPreviewPayload] = useState<PublicPublishedPayload | null>(null);
  const [previewSceneId, setPreviewSceneId] = useState<string | undefined>(undefined);
  const [user, setUser] = useState<AdminUserSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [passcodeUnlocked, setPasscodeUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('olu_date_unlocked') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Support both clean pathname routes (/admin, /magic) and hash routes (#/admin, #/magic)
  useEffect(() => {
    const syncRoute = () => setView(resolveRouteFromLocation());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Load initial public site + Supabase Realtime live updates & instant notifications
  useEffect(() => {
    const reload = () => {
      void loadPublicPublishedSite().then(({ payload }) => {
        setPublicData(payload);
      });
    };
    reload();

    const client = supabase;
    if (!isSupabaseConfigured() || !client) return;

    const channel = client
      .channel('olu-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scenes' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'memories' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'media_assets' }, reload)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'audio_tracks' }, reload)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          const rec = payload.new as { title?: string; body?: string };
          if (rec?.title && rec?.body) {
            showLocalLoveNotification(rec.title, rec.body);
          }
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, []);

  // Configure persistent entire-website voice track (survives route & scene changes)
  const activeVoiceSource = view === 'preview' && previewPayload ? previewPayload : publicData;
  useEffect(() => {
    void soundEngine.configureGlobalVoice({
      enabled: Boolean(activeVoiceSource.globalVoiceEnabled),
      url: activeVoiceSource.globalVoiceUrl || '',
      title: activeVoiceSource.globalVoiceTitle || 'Our Story Voice',
      startSec: Number(activeVoiceSource.globalVoiceStartSec || 0),
      endSec: Number(activeVoiceSource.globalVoiceEndSec || 0),
      volume: Number(activeVoiceSource.globalVoiceVolume ?? 0.75),
      loop: activeVoiceSource.globalVoiceLoop !== false,
    });
  }, [
    activeVoiceSource.globalVoiceEnabled,
    activeVoiceSource.globalVoiceUrl,
    activeVoiceSource.globalVoiceTitle,
    activeVoiceSource.globalVoiceStartSec,
    activeVoiceSource.globalVoiceEndSec,
    activeVoiceSource.globalVoiceVolume,
    activeVoiceSource.globalVoiceLoop,
  ]);

  // Suspend live global voice while editing/trimming inside /admin
  useEffect(() => {
    soundEngine.setGlobalVoiceAdminSuspended(view === 'admin');
  }, [view]);

  // Supabase Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) {
      setAuthReady(true);
      return;
    }

    const handleSession = (session: { user?: { id: string; email?: string } } | null) => {
      if (!session?.user?.email) {
        setUser(null);
        setIsAuthorizedAdmin(false);
        setCheckingAdmin(false);
        setAuthReady(true);
        return;
      }
      const mapped: AdminUserSession = {
        id: session.user.id,
        email: session.user.email,
      };
      setUser(mapped);
      setAuthReady(true);
      setCheckingAdmin(true);
      void checkIsAdminUser(mapped)
        .then(setIsAuthorizedAdmin)
        .finally(() => setCheckingAdmin(false));
    };

    void supabase.auth.getSession().then(({ data }) => handleSession(data.session));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const navigate = (target: '/' | '/magic' | '/admin') => {
    if (window.location.pathname !== target || window.location.hash) {
      window.history.pushState({}, '', target);
    }
    if (target === '/admin') setView('admin');
    else if (target === '/magic') setView('magic');
    else {
      setView('public');
      void loadPublicPublishedSite().then(({ payload }) => setPublicData(payload));
    }
  };

  const needsPasscode =
    (view === 'public' || view === 'magic') &&
    Boolean(publicData.passcodeEnabled ?? ENV_CONFIG.enablePasscodeByDefault) &&
    !passcodeUnlocked;

  return (
    <ErrorBoundary>
      <OfflineIndicator />
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {needsPasscode ? (
        <PasscodeGate
          hint={publicData.passcodeHint || ENV_CONFIG.passcodeHint}
          expectedCode={ENV_CONFIG.passcodeValue}
          onUnlock={() => {
            try {
              sessionStorage.setItem('olu_date_unlocked', '1');
            } catch {
              // Ignore storage issues
            }
            setPasscodeUnlocked(true);
          }}
        />
      ) : view === 'preview' && previewPayload ? (
        <CinematicPlayer
          data={previewPayload}
          isPreviewMode
          initialSceneId={previewSceneId}
          onExitPreview={() => setView('admin')}
          onOpenMagic={() => navigate('/magic')}
        />
      ) : view === 'magic' ? (
        <MagicBoxPage
          data={publicData}
          onBackToFilm={() => navigate('/')}
        />
      ) : view === 'admin' ? (
        !authReady || checkingAdmin || !user || !isAuthorizedAdmin ? (
          <AdminAuthGate
            user={user}
            authReady={authReady}
            isAuthorizedAdmin={isAuthorizedAdmin}
            checkingAdmin={checkingAdmin}
            onBackToFilm={() => navigate('/')}
            onLocalPreviewSignIn={(email) => {
              setUser({ id: 'local-admin', email });
              setIsAuthorizedAdmin(true);
            }}
          />
        ) : (
          <AdminStudio
            user={user}
            onExitToFilm={() => navigate('/')}
            onSignOut={() => {
              setUser(null);
              setIsAuthorizedAdmin(false);
            }}
            onLaunchDraftPreview={(payload, sceneId) => {
              setPreviewPayload(payload);
              setPreviewSceneId(sceneId);
              setView('preview');
            }}
          />
        )
      ) : (
        <CinematicPlayer
          data={publicData}
          onOpenMagic={() => navigate('/magic')}
        />
      )}
    </ErrorBoundary>
  );
}
