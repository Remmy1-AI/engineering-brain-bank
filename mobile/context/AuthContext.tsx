import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  createSessionFromUrl,
  isGoogleSignInConfigured,
  signInWithGoogleBrowser,
} from '@/lib/googleSignIn';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

const STORAGE_KEY = 'brainbank.auth.stub';

export type AuthUser = {
  /** Present for older phone-OTP accounts; new sign-in uses email. */
  phone: string;
  email?: string;
  /** Stub sessions set this; live Supabase sessions use the UUID */
  id: string;
  name?: string;
  programme?: string;
  provider?: 'email' | 'google' | 'phone' | 'stub';
};

type AuthResult = { ok: true } | { ok: false; error: string };

type AuthContextValue = {
  user: AuthUser | null;
  isSignedIn: boolean;
  isReady: boolean;
  supabaseConfigured: boolean;
  googleConfigured: boolean;
  /** First-time users without name + programme finish this once after verifying. */
  needsProfileSetup: boolean;
  /** Cold-start / Profile: show splash→auth overlay */
  authGateOpen: boolean;
  /** True after first hydrate decided signed-in vs guest gate */
  bootResolved: boolean;
  openAuthGate: (opts?: { phase?: 'signin' | 'signup' }) => void;
  closeAuthGate: () => void;
  authGatePhase: 'signin' | 'signup' | null;
  /** Skip land splash animation (Profile re-open / signup deep link). */
  authGateSkipLand: boolean;
  /** Send a 6-digit email OTP. Creates the account when the email is new. */
  requestEmailOtp: (email: string) => Promise<AuthResult>;
  /** Verify the email OTP and persist the Supabase session. */
  verifyEmailOtp: (email: string, token: string) => Promise<AuthResult>;
  /** Browser Google OAuth via Supabase. No-ops with a clear error when unconfigured. */
  signInWithGoogle: () => Promise<
    { ok: true } | { ok: false; error: string; cancelled?: boolean }
  >;
  /** Save name + programme on the signed-in user. */
  completeSignIn: (profile: {
    name?: string;
    programme?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  /** Dev helper: flip signed-in without OTP (mock / __DEV__ only) */
  stubSignIn: (email?: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeEmail(raw: string) {
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function metaName(meta: Record<string, unknown>): string | undefined {
  if (typeof meta.name === 'string' && meta.name.trim()) return meta.name.trim();
  if (typeof meta.full_name === 'string' && meta.full_name.trim()) {
    return meta.full_name.trim();
  }
  return undefined;
}

function userFromSession(u: {
  id: string;
  phone?: string | null;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
  app_metadata?: Record<string, unknown>;
}): AuthUser {
  const meta = u.user_metadata || {};
  const providerRaw = String(u.app_metadata?.provider || '');
  let provider: AuthUser['provider'] = 'email';
  if (providerRaw === 'google') provider = 'google';
  else if (providerRaw === 'phone' || (u.phone && !u.email)) provider = 'phone';
  else if (u.email) provider = 'email';
  return {
    id: u.id,
    phone: u.phone || '',
    email: u.email || undefined,
    name: metaName(meta),
    programme: typeof meta.programme === 'string' ? meta.programme : undefined,
    provider,
  };
}

export function accountLabel(user: AuthUser | null | undefined): string {
  if (!user) return '';
  if (user.email) return user.email;
  if (user.phone) return user.phone;
  return 'signed-in';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [authGateOpen, setAuthGateOpen] = useState(false);
  const [authGatePhase, setAuthGatePhase] = useState<'signin' | 'signup' | null>(
    null
  );
  const [authGateSkipLand, setAuthGateSkipLand] = useState(false);
  const [bootResolved, setBootResolved] = useState(false);
  const supabaseConfigured = isSupabaseConfigured();
  const googleConfigured = isGoogleSignInConfigured();

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let linking: { remove: () => void } | undefined;
    let appStateSub: { remove: () => void } | undefined;
    let hydrated = false;

    (async () => {
      try {
        const sb = getSupabase();
        if (sb) {
          const { data } = await sb.auth.getSession();
          if (!cancelled && data.session?.user) {
            setUser(userFromSession(data.session.user));
          }
          hydrated = true;

          const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
            if (cancelled) return;
            if (session?.user) {
              setUser(userFromSession(session.user));
              return;
            }
            // Ignore empty events during restore so a signed-in student is not
            // kicked back to login. Only an explicit sign-out clears the user.
            if (!hydrated) return;
            if (event === 'SIGNED_OUT') {
              setUser(null);
            }
          });
          unsubscribe = () => sub.subscription.unsubscribe();

          const onAppState = (status: AppStateStatus) => {
            if (status === 'active') {
              void sb.auth.startAutoRefresh();
            } else {
              void sb.auth.stopAutoRefresh();
            }
          };
          appStateSub = AppState.addEventListener('change', onAppState);
          if (AppState.currentState === 'active') {
            void sb.auth.startAutoRefresh();
          }

          const handleUrl = async (url: string | null) => {
            if (!url || cancelled) return;
            if (
              !url.includes('google-auth') &&
              !url.includes('code=') &&
              !url.includes('access_token=')
            ) {
              return;
            }
            try {
              await createSessionFromUrl(url);
            } catch {
              // Ignore stray links; the button flow surfaces errors.
            }
          };
          const initial = await Linking.getInitialURL();
          await handleUrl(initial);
          linking = Linking.addEventListener('url', ({ url }) => {
            void handleUrl(url);
          });
        } else {
          const raw = await AsyncStorage.getItem(STORAGE_KEY);
          if (!cancelled && raw) {
            setUser(JSON.parse(raw) as AuthUser);
          }
        }
      } catch {
        // Keep going; a restore failure should not crash startup.
      } finally {
        if (!cancelled) setIsReady(true);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
      linking?.remove();
      appStateSub?.remove();
    };
  }, []);

  // Cold start: open gate for guests; signed-in users get a brief splash only.
  useEffect(() => {
    if (!isReady || bootResolved) return;
    if (!user) {
      setAuthGateSkipLand(false);
      setAuthGateOpen(true);
      setAuthGatePhase('signin');
    }
    setBootResolved(true);
  }, [isReady, user, bootResolved]);

  const persistStub = useCallback(async (next: AuthUser | null) => {
    setUser(next);
    if (next) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } else {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const requestEmailOtp = useCallback(async (emailRaw: string) => {
    const email = normalizeEmail(emailRaw);
    if (!isValidEmail(email)) {
      return { ok: false as const, error: 'Enter a valid email address.' };
    }

    const sb = getSupabase();
    if (sb) {
      const { error } = await sb.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true },
      });
      if (error) return { ok: false as const, error: error.message };
      return { ok: true as const };
    }

    return { ok: true as const };
  }, []);

  const verifyEmailOtp = useCallback(
    async (emailRaw: string, token: string) => {
      const email = normalizeEmail(emailRaw);
      if (!isValidEmail(email)) {
        return { ok: false as const, error: 'Enter a valid email address.' };
      }
      const code = token.trim();
      if (!code) {
        return { ok: false as const, error: 'Enter the 6-digit code.' };
      }

      const sb = getSupabase();
      if (sb) {
        const { data, error } = await sb.auth.verifyOtp({
          email,
          token: code,
          type: 'email',
        });
        if (error) return { ok: false as const, error: error.message };
        const u = data.user;
        if (!u) return { ok: false as const, error: 'No user returned.' };
        setUser(userFromSession({ ...u, email: u.email || email }));
        setAuthGateOpen(false);
        return { ok: true as const };
      }

      if (code !== '123456') {
        return {
          ok: false as const,
          error: 'Invalid code. Use 123456 in mock mode.',
        };
      }
      await persistStub({
        id: `stub-${email}`,
        phone: '',
        email,
        provider: 'stub',
      });
      setAuthGateOpen(false);
      return { ok: true as const };
    },
    [persistStub]
  );

  const signInWithGoogle = useCallback(async () => {
    const res = await signInWithGoogleBrowser();
    if (res.ok) setAuthGateOpen(false);
    return res;
  }, []);

  const completeSignIn = useCallback(
    async (profile: { name?: string; programme?: string }) => {
      const sb = getSupabase();
      if (sb) {
        const { data, error } = await sb.auth.updateUser({
          data: {
            name: profile.name || null,
            programme: profile.programme || null,
          },
        });
        if (!error && data.user) {
          setUser(
            userFromSession({
              ...data.user,
              user_metadata: {
                ...(data.user.user_metadata || {}),
                name: profile.name,
                programme: profile.programme,
              },
            })
          );
          return;
        }
        setUser((prev) =>
          prev
            ? {
                ...prev,
                name: profile.name,
                programme: profile.programme,
              }
            : prev
        );
        return;
      }

      const next: AuthUser = {
        id: user?.id || `stub-${user?.email || 'user'}`,
        phone: user?.phone || '',
        email: user?.email,
        name: profile.name,
        programme: profile.programme,
        provider: user?.provider || 'stub',
      };
      await persistStub(next);
    },
    [persistStub, user]
  );

  const signOut = useCallback(async () => {
    const sb = getSupabase();
    if (sb) {
      await sb.auth.signOut();
      setUser(null);
      setAuthGateSkipLand(false);
      setAuthGateOpen(true);
      setAuthGatePhase('signin');
      return;
    }
    await persistStub(null);
    setAuthGateSkipLand(false);
    setAuthGateOpen(true);
    setAuthGatePhase('signin');
  }, [persistStub]);

  const stubSignIn = useCallback(
    async (email = 'student@example.com') => {
      if (isSupabaseConfigured() && !__DEV__) {
        return;
      }
      await persistStub({
        id: `stub-${email}`,
        phone: '',
        email: normalizeEmail(email),
        provider: 'stub',
      });
      setAuthGateOpen(false);
    },
    [persistStub]
  );

  const openAuthGate = useCallback((opts?: { phase?: 'signin' | 'signup' }) => {
    setAuthGateSkipLand(true);
    setAuthGatePhase(opts?.phase ?? 'signin');
    setAuthGateOpen(true);
  }, []);

  const closeAuthGate = useCallback(() => {
    setAuthGateOpen(false);
    setAuthGatePhase(null);
  }, []);

  const needsProfileSetup = Boolean(
    user && (!user.name?.trim() || !user.programme?.trim())
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isSignedIn: Boolean(user),
      isReady,
      supabaseConfigured,
      googleConfigured,
      needsProfileSetup,
      authGateOpen,
      bootResolved,
      openAuthGate,
      closeAuthGate,
      authGatePhase,
      authGateSkipLand,
      requestEmailOtp,
      verifyEmailOtp,
      signInWithGoogle,
      completeSignIn,
      signOut,
      stubSignIn,
    }),
    [
      user,
      isReady,
      supabaseConfigured,
      googleConfigured,
      needsProfileSetup,
      authGateOpen,
      bootResolved,
      openAuthGate,
      closeAuthGate,
      authGatePhase,
      authGateSkipLand,
      requestEmailOtp,
      verifyEmailOtp,
      signInWithGoogle,
      completeSignIn,
      signOut,
      stubSignIn,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
