import { useState } from 'react';
import { ArrowLeft, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { ENV_CONFIG, isSupabaseConfigured } from '../../lib/envConfig.ts';
import { supabase } from '../../lib/supabase.ts';
import type { AdminUserSession } from '../../types/universe.ts';

interface AdminAuthGateProps {
  user: AdminUserSession | null;
  authReady: boolean;
  isAuthorizedAdmin: boolean;
  checkingAdmin: boolean;
  onBackToFilm: () => void;
  onLocalPreviewSignIn?: (email: string) => void;
}

export function AdminAuthGate({
  user,
  authReady,
  isAuthorizedAdmin,
  checkingAdmin,
  onBackToFilm,
  onLocalPreviewSignIn,
}: AdminAuthGateProps) {
  const [email, setEmail] = useState(ENV_CONFIG.adminEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const supabaseReady = isSupabaseConfigured() && Boolean(supabase);

  const handleSignOut = async () => {
    if (supabaseReady && supabase) {
      await supabase.auth.signOut();
    } else {
      window.location.reload();
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-[#d8b46e]/30 border-t-[#d8b46e] animate-spin mx-auto mb-4" />
          <p className="text-sm text-[#c7b4e8]/75">Checking private access…</p>
        </div>
      </div>
    );
  }

  if (user && !isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#c7b4e8]/20 bg-[#130b1f] p-8 text-center">
          <Lock className="w-7 h-7 text-[#e598aa] mx-auto mb-4" />
          <h1 className="font-display-serif text-3xl text-[#fff9ee] mb-2">
            Private studio access
          </h1>
          <p className="text-sm text-[#c7b4e8]/80 leading-relaxed mb-6">
            The signed-in account ({user.email}) is not listed in your authorized{' '}
            <code className="text-[#ecd6a8]">admin_users</code> table.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#c7b4e8]/25 text-sm text-[#f7f3f9] hover:bg-white/5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
            <button
              type="button"
              onClick={onBackToFilm}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-sm font-semibold hover:bg-[#ecd6a8] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to film
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your admin email address.');
      return;
    }

    if (!supabaseReady || !supabase) {
      if (trimmedEmail.toLowerCase() !== ENV_CONFIG.adminEmail.toLowerCase()) {
        setError(`Local preview mode accepts ${ENV_CONFIG.adminEmail}. Connect Supabase env vars for live auth.`);
        return;
      }
      onLocalPreviewSignIn?.(trimmedEmail);
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSigningIn(true);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (authErr) {
        setError(authErr.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex items-center justify-center p-6">
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="max-w-md w-full rounded-2xl border border-[#c7b4e8]/20 bg-[#130b1f] p-8 sm:p-10 shadow-2xl"
      >
        <div className="flex items-center gap-2 text-[#d8b46e] text-xs mb-6">
          <Lock className="w-3.5 h-3.5" />
          <span>Private Admin Studio · Supabase</span>
        </div>
        <h1 className="font-display-serif text-4xl text-[#fff9ee] mb-2">
          Our Little Universe
        </h1>
        <p className="text-sm text-[#c7b4e8]/75 leading-relaxed mb-6">
          Sign in with your Supabase admin account to manage scenes, upload images & voice notes, send love notifications, and publish updates live.
        </p>

        {!supabaseReady && (
          <div className="rounded-xl border border-[#d8b46e]/35 bg-[#d8b46e]/10 p-3.5 mb-5 text-xs text-[#ecd6a8] flex gap-2.5 items-start">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Supabase env variables are not set yet. Add <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to connect your live database. You can open local preview studio below.
            </p>
          </div>
        )}

        {error && (
          <p className="text-xs text-[#e598aa] bg-[#e598aa]/10 border border-[#e598aa]/25 rounded-lg px-3.5 py-2.5 mb-5">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3.5 mb-6">
          <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
            <span>Admin email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={ENV_CONFIG.adminEmail}
              className="px-3.5 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/22 text-sm text-[#fff9ee] focus:border-[#d8b46e]/60 outline-none"
            />
          </label>
          {supabaseReady && (
            <label className="flex flex-col gap-1.5 text-xs text-[#c7b4e8]/80">
              <span>Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your Supabase password"
                className="px-3.5 py-2.5 rounded-lg bg-[#0a0612] border border-[#c7b4e8]/22 text-sm text-[#fff9ee] focus:border-[#d8b46e]/60 outline-none"
              />
            </label>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            disabled={signingIn}
            className="w-full py-3 px-4 rounded-lg bg-[#d8b46e] text-[#08050d] text-sm font-semibold hover:bg-[#ecd6a8] disabled:opacity-60 transition-colors"
          >
            {signingIn
              ? 'Signing in…'
              : supabaseReady
              ? 'Sign in to Studio'
              : 'Open Local Preview Studio'}
          </button>
          <button
            type="button"
            onClick={onBackToFilm}
            className="w-full py-2.5 px-4 rounded-lg border border-[#c7b4e8]/20 text-xs text-[#c7b4e8]/80 hover:text-[#fff9ee] hover:bg-white/5 transition-colors"
          >
            Return to public film
          </button>
        </div>
      </form>
    </div>
  );
}
