# Brain Bank — Play Store path (prep)

**Store title:** Brain Bank by KB · **Launcher label:** Brain Bank  
**Package:** `study.boye.brainbank`  
**Privacy policy:** https://boye.study/privacy · **Account deletion:** https://boye.study/delete-account  
**Listing + graphics:** `store-assets/play/` (see `listing.md`)

## Before first AAB

1. Expo / EAS project linked (`eas init` if needed); set `extra.eas.projectId` in `app.json` / `app.config.js`
2. EAS secrets (client-safe only):
   - `EXPO_PUBLIC_SUPABASE_URL` ← from `BOYE_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` ← from `BOYE_SUPABASE_ANON_KEY`
3. Do **not** put service role, DB password, access token, or BulkClix key in EAS public env
4. Android keystore via EAS credentials
5. Play Console: create app for `study.boye.brainbank` (new listing or existing draft)

## Listing pack

- App icon + adaptive icon (already under `assets/images/`)
- Feature graphic 1024×500
- Phone screenshots (`store-assets/play/phone-screenshots/`, built by `store-assets/play/build_screenshots.py`)
- Short + full description
- Content rating questionnaire
- Target audience / store presence countries

## Ship order

1. `eas build -p android --profile preview` → internal sideload smoke (OTP + catalog)
2. `eas build -p android --profile production` → AAB
3. `eas submit -p android --profile production` → Play **internal** track (draft)
4. Closed testing → production when email OTP (and Google, if enabled) is verified on device

## Auth dependency

The next build uses email 6-digit OTP + optional Google (see `auth-setup.md`). Live Play **1.0.0 (3)** still uses phone SMS, so keep BulkClix + the Send SMS Hook until that build is replaced (`bulkclix-otp.md`).
