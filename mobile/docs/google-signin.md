# Brain Bank — Google sign-in (owner setup)

Phone OTP stays as it is. Google is an extra **Continue with Google** option on the login screen.

This app uses the **browser OAuth flow** with a deep link back into the Android app (`brainbank://google-auth`). That matches Expo SDK 58 + Supabase Auth without a native Google module. Native ID-token sign-in is not used here: it needs SHA-1 fingerprints and a custom native rebuild, and this project does not have Google OAuth credentials yet.

The Google **client secret never goes in the app**. The app only reads the public **Web client ID** so it can hide the button until you are ready.

Until the Web client ID is set, current phone-OTP builds keep working and the Google button stays hidden.

## What you need to create

In [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials**:

1. Configure the OAuth consent screen (app name Brain Bank, support email, privacy policy `https://boye.study/privacy`).
2. Create an OAuth client of type **Web application** (not Android, not iOS).
   - **Authorized JavaScript origins:**  
     `https://YOUR_PROJECT_REF.supabase.co`  
     `https://boye.study`
   - **Authorized redirect URIs:**  
     `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
3. Copy the **Client ID** and **Client secret**.

You do **not** need an Android OAuth client or SHA-1 for this browser flow.

## Where each value goes

| Value | Where it goes | Notes |
| --- | --- | --- |
| Google **Web client ID** | Supabase → Authentication → Providers → Google → **Client IDs** | Public. Also put the same ID in the app env below. |
| Google **Web client secret** | Supabase → Authentication → Providers → Google → **Client Secret** | Secret. Never put this in Expo, EAS public env, or git. |
| Google **Web client ID** | EAS / local env `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Public. Cloud Agents may use `BOYE_GOOGLE_WEB_CLIENT_ID`. Shows the button. |
| App deep link | Supabase → Authentication → URL configuration → **Redirect URLs** | Add `brainbank://google-auth` and `brainbank://**` |
| Supabase callback | Google Web client → Authorized redirect URIs | `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback` |

## Supabase Auth settings (Brain Bank project)

Do these in the dashboard. This repo change does **not** flip any of them. Use the existing Brain Bank project URL from Supabase **Project Settings → API** (the same URL the app already uses).

1. **Authentication → Providers → Google**
   - Enable the provider
   - Client IDs: the Web client ID
   - Client Secret: the Web client secret
   - Leave **Skip nonce check** off for this browser flow
2. **Authentication → URL configuration**
   - Site URL can stay `https://boye.study`
   - Additional Redirect URLs, add:
     - `brainbank://google-auth`
     - `brainbank://**`
     - If you test in Expo Go: the `exp://…` URL shown by `npx expo start`

Phone provider settings stay unchanged.

## App env (client-safe)

Local `mobile/.env` or EAS environment variables:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_PUBLIC_KEY
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
```

`app.config.js` also accepts `BOYE_GOOGLE_WEB_CLIENT_ID` for Cloud Agents.

If `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is empty, **Continue with Google** is hidden.

## New Android build

Testers on the current Play build will not see Google sign-in. After the dashboard + env values are set:

1. Put `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in the EAS env for the profile you build
2. Make a new Android build (`preview` APK or production AAB)
3. Install that build and try **Continue with Google**

Do not upload to Play until you have reviewed the build.

## After sign-in

A Google user gets a normal Supabase session, same persistence and **Sign out** as a phone user. First-time Google users are asked for name + programme, same idea as phone signup. Profile shows the Google name and email when there is no phone number.
