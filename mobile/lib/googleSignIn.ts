import { makeRedirectUri } from 'expo-auth-session';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';

import { getSupabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

type Extra = {
  googleWebClientId?: string;
};

/**
 * Public Google Web client ID. Used only as the "Google is configured" signal
 * for the browser OAuth flow (Supabase holds the secret). Never put the
 * client secret in the app.
 */
export function readGoogleWebClientId(): string {
  const extra = (Constants.expoConfig?.extra ?? {}) as Extra;
  return (
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ||
    process.env.BOYE_GOOGLE_WEB_CLIENT_ID?.trim() ||
    extra.googleWebClientId?.trim() ||
    ''
  );
}

export function isGoogleSignInConfigured(): boolean {
  const id = readGoogleWebClientId();
  return Boolean(id && id.includes('.apps.googleusercontent.com'));
}

/** Deep link back into the standalone app (`brainbank://google-auth`). */
export function getGoogleRedirectUri(): string {
  return makeRedirectUri({
    scheme: 'brainbank',
    path: 'google-auth',
  });
}

function getQueryParams(input: string): {
  errorCode: string | null;
  params: Record<string, string>;
} {
  const url = new URL(input, 'https://phony.example');
  const errorCode = url.searchParams.get('errorCode');
  url.searchParams.delete('errorCode');
  const params: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });
  if (url.hash) {
    new URLSearchParams(url.hash.replace(/^#/, '')).forEach((value, key) => {
      params[key] = value;
    });
  }
  return { errorCode, params };
}

export async function createSessionFromUrl(url: string) {
  const sb = getSupabase();
  if (!sb) throw new Error('Supabase is not configured.');

  const { params, errorCode } = getQueryParams(url);
  if (errorCode) {
    throw new Error(errorCode);
  }
  if (params.error_description || params.error) {
    throw new Error(String(params.error_description || params.error));
  }

  if (params.code) {
    const { data, error } = await sb.auth.exchangeCodeForSession(params.code);
    if (error) throw error;
    return data.session;
  }

  const access_token = params.access_token;
  const refresh_token = params.refresh_token;
  if (!access_token || !refresh_token) {
    return null;
  }
  const { data, error } = await sb.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error) throw error;
  return data.session;
}

export async function signInWithGoogleBrowser(): Promise<
  { ok: true } | { ok: false; error: string; cancelled?: boolean }
> {
  if (!isGoogleSignInConfigured()) {
    return {
      ok: false,
      error: 'Google sign-in is not configured in this build.',
    };
  }

  const sb = getSupabase();
  if (!sb) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const redirectTo = getGoogleRedirectUri();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) return { ok: false, error: error.message };
  if (!data.url) return { ok: false, error: 'Google sign-in did not start.' };

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') {
    return { ok: false, error: 'Google sign-in was cancelled.', cancelled: true };
  }

  try {
    const session = await createSessionFromUrl(result.url);
    if (!session) {
      return { ok: false, error: 'Google sign-in did not return a session.' };
    }
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Google sign-in failed.';
    return { ok: false, error: msg };
  }
}
