# Brain Bank — mobile auth setup (owner)

The next Android build signs students in with **email 6-digit OTP** or **Continue with Google**. Phone/SMS is gone from the mobile UI.

Do **not** turn off the Phone provider or delete `api/supabase-sms-hook.js` / `lib/bulkclix.js` yet. Testers on the live Play build **1.0.0 (3)** still use phone login until the new build ships.

This repo change does **not** flip any Supabase, Vercel, or Play settings. You do that in the dashboards.

## What to get and set up

### 1. Email OTP in Supabase

1. Supabase → **Authentication → Providers → Email**
   - Enable Email
   - Turn **Confirm email** on if you want new addresses verified (OTP still works either way)
2. Supabase → **Authentication → Email templates → Magic Link**
   - The app asks students to type a 6-digit code, so the email must include the token
   - Put `{{ .Token }}` in the template body, for example:

     ```html
     <h2>Your Brain Bank code</h2>
     <p>Enter this 6-digit code in the app:</p>
     <p style="font-size:24px;letter-spacing:4px;"><strong>{{ .Token }}</strong></p>
     ```

   - You can leave the magic-link URL in the template; the app does not depend on tapping it
3. Free custom SMTP so real students do not hit Supabase’s built-in email rate limit
   - Create a [Resend](https://resend.com) account (or another SMTP provider)
   - Verify the `boye.study` domain in Resend (DNS records they give you)
   - Create an API key
   - Supabase → **Project Settings → Authentication → SMTP Settings**
     - Enable custom SMTP
     - Host: `smtp.resend.com`
     - Port: `465`
     - Username: `resend`
     - Password: the Resend API key
     - Sender email: something like `Brain Bank <noreply@boye.study>`
     - Sender name: `Brain Bank`

Until custom SMTP is on, only a few test emails will send.

### 2. Google sign-in

This app uses the **browser OAuth flow** and returns to `brainbank://google-auth`. You do **not** need an Android OAuth client or SHA-1 for this flow.

1. [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials**
   - Configure the OAuth consent screen (Brain Bank, support email, `https://boye.study/privacy`)
   - Create an OAuth client of type **Web application**
   - Authorized JavaScript origins:
     - `https://YOUR_PROJECT_REF.supabase.co`
     - `https://boye.study`
   - Authorized redirect URIs:
     - `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
   - Copy the **Client ID** and **Client secret**
2. Supabase → **Authentication → Providers → Google**
   - Enable Google
   - Client IDs: the Web client ID
   - Client Secret: the Web client secret (never put this in the app)
   - Leave **Skip nonce check** off
3. Supabase → **Authentication → URL configuration → Redirect URLs**
   - `brainbank://google-auth`
   - `brainbank://**`
   - Expo Go testing: also add the `exp://…` URL from `npx expo start`
4. App env (public):
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` = the Web client ID  
     Cloud Agents may use `BOYE_GOOGLE_WEB_CLIENT_ID`

If that client ID is empty, **Continue with Google** stays hidden and email OTP still works.

### 3. New Android build

Testers on Play **1.0.0 (3)** will not see email OTP or Google. After the dashboard + env values are set:

1. Put these in the EAS env for the profile you build:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
2. Make a new Android build (`preview` APK or production AAB)
3. Install that build and try email OTP and Google

Do not upload to Play until you have reviewed the build.

## Where each value goes

| Value | Where it goes |
| --- | --- |
| Resend API key | Supabase custom SMTP password only |
| Google Web client ID | Supabase Google provider **and** `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` |
| Google Web client secret | Supabase Google provider only |
| `brainbank://google-auth` | Supabase Redirect URLs |
| Supabase `/auth/v1/callback` | Google Web client Authorized redirect URIs |

Never put the Google client secret, Resend key, service role, or BulkClix key in the Expo app.

## After sign-in

The session is stored on the device and refreshed automatically. Students stay signed in across restarts until they tap **Sign out** or uninstall. First-time users who do not yet have name + programme complete that once after verifying.
