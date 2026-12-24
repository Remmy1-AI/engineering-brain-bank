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

import {
  createSessionFromUrl,
  isGoogleSignInConfigured,
  signInWithGoogleBrowser,
} from '@/lib/googleSignIn';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

const STORAGE_KEY = 'brainbank.auth.stub';

export type AuthUser = {
  phone: string;
  email?: string;
  /** Stub sessions set this; live Supabase sessions use the UUID */
  id: string;
  name?: string;
  programme?: string;
  provider?: 'phone' | 'google' | 'stub';
};

type AuthContextValue = {
  user: AuthUser | null;
  isSignedIn: boolean;
  isReady: boolean;
  supabaseConfigured: boolean;
  googleConfigured: boolean;
  /** Google users without a programme still need the same onboarding as phone signup. */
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
  /**
   * Send OTP — Supabase Phone when URL+anon configured (SMS via BulkClix hook).
   * Else mock accept any E.164-ish phone.
   */
  requestOtp: (phone: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  /** Verify OTP — Supabase when configured, else accept code "123456" */
  verifyOtp: (
    phone: string,
    token: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  /** Browser Google OAuth via Supabase. No-ops with a clear error when unconfigured. */
  signInWithGoogle: () => Promise<
    { ok: true } | { ok: false; error: string; cancelled?: boolean }
  >;
  /** Merge profile fields after signup OTP (user_metadata when live). */
  completeSignIn: (profile: {
    phone: string;
    name?: string;
    programme?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  /** Dev helper: flip signed-in without OTP (mock / __DEV__ only) */
  stubSignIn: (phone?: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizePhone(raw: string) {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed;
  // Ghana default for local numbers starting with 0
  if (/^0\d{9}$/.test(trimmed)) return `+233${trimmed.slice(1)}`;
  return trimmed;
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
  const provider: AuthUser['provider'] = u.phone
    ? 'phone'
    : providerRaw === 'google' || u.email
      ? 'google'
      : 'phone';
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
  if (user.phone) return user.phone;
  if (user.email) return user.email;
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

    (async () => {
      try {
        const sb = getSupabase();
        if (sb) {
          const { data } = await sb.auth.getSession();
          if (!cancelled && data.session?.user) {
            setUser(userFromSession(data.session.user));
          }
          const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
            if (cancelled) return;
            if (session?.user) {
              setUser(userFromSession(session.user));
            } else {
              setUser(null);
            }
          });
          unsubscribe = () => sub.subscription.unsubscribe();

          const handleUrl = async (url: string | null) => {
            if (!url || cancelled) return;
            if (!url.includes('google-auth') && !url.includes('code=') && !url.includes('access_token=')) {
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
        // ignore hydrate errors
      } finally {
        if (!cancelled) setIsReady(true);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
      linking?.remove();
    };
  }, []);

  // Cold start: open gate for guests; signed-in users get a brief splash only (layout).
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

  const requestOtp = useCallback(async (phoneRaw: string) => {
    const phone = normalizePhone(phoneRaw);
    if (!phone || phone.length < 10) {
      return {
        ok: false as const,
        error: 'Enter a valid phone number with country code.',
      };
    }

    const sb = getSupabase();
    if (sb) {
      // SMS delivery: Supabase Send SMS Hook → BulkClix (sender "Brain Bank")
      const { error } = await sb.auth.signInWithOtp({ phone });
      if (error) return { ok: false as const, error: error.message };
      return { ok: true as const };
    }

    // Stub: pretend SMS was sent
    return { ok: true as const };
  }, []);

  const verifyOtp = useCallback(
    async (phoneRaw: string, token: string) => {
      const phone = normalizePhone(phoneRaw);
      if (!phone) {
        return { ok: false as const, error: 'Phone is required.' };
      }
      if (!token.trim()) {
        return { ok: false as const, error: 'Enter the verification code.' };
      }

      const sb = getSupabase();
      if (sb) {
        const { data, error } = await sb.auth.verifyOtp({
          phone,
          token: token.trim(),
          type: 'sms',
        });
        if (error) return { ok: false as const, error: error.message };
        const u = data.user;
        if (!u) return { ok: false as const, error: 'No user returned.' };
        setUser(userFromSession({ ...u, phone: u.phone || phone }));
        return { ok: true as const };
      }

      // Stub OTP — accept 123456 for local demos
      if (token.trim() !== '123456') {
        return { ok: false as const, error: 'Invalid code. Use 123456 in mock mode.' };
      }
      await persistStub({ id: `stub-${phone}`, phone, provider: 'stub' });
      return { ok: true as const };
    },
    [persistStub]
  );

  const signInWithGoogle = useCallback(async () => {
    return signInWithGoogleBrowser();
  }, []);

  const completeSignIn = useCallback(
    async (profile: { phone: string; name?: string; programme?: string }) => {
      const phone = normalizePhone(profile.phone);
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
              phone: data.user.phone || phone,
              user_metadata: {
                ...(data.user.user_metadata || {}),
                name: profile.name,
                programme: profile.programme,
              },
            })
          );
          return;
        }
        // Fall through to local merge if metadata update fails
        setUser((prev) => ({
          id: prev?.id || `live-${phone || prev?.email || 'user'}`,
          phone: phone || prev?.phone || '',
          email: prev?.email,
          name: profile.name,
          programme: profile.programme,
          provider: prev?.provider,
        }));
        return;
      }

      const next: AuthUser = {
        id: user?.id || `stub-${phone}`,
        phone,
        name: profile.name,
        programme: profile.programme,
        provider: 'stub',
      };
      await persistStub(next);
    },
    [persistStub, user?.id]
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
    async (phone = '+233241234567') => {
      if (isSupabaseConfigured() && !__DEV__) {
        return;
      }
      await persistStub({
        id: `stub-${phone}`,
        phone: normalizePhone(phone),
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
    user && user.provider === 'google' && !user.programme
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
      requestOtp,
      verifyOtp,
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
      requestOtp,
      verifyOtp,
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
