# Google Play listing — Brain Bank by KB

Package: `study.boye.brainbank` · Category: Education · Contact: korleyboye14@gmail.com · Website: https://boye.study

## App name (≤ 30)

Brain Bank by KB

## Short description (≤ 80)

Engineering slides, lecture notes and past questions in one study library.

## Full description (≤ 4000)

Brain Bank by KB is a study library for engineering students, from ENGINEER WITH KB by Korle Boye. It brings the course slides, lecture notes, past questions, tutorials and videos shared on boye.study into one app, sorted by programme, level and course, so you can find what you need for your next class or exam in seconds.

WHAT YOU CAN DO
• Browse libraries for each engineering programme: Civil, Electrical, Mechanical, Computer, Chemical, Industrial, Materials, Agricultural, Petrochemical and shared courses.
• Filter a programme's courses by level (100 to 400) and open any course to see its materials grouped by type.
• Search courses and materials by code or title from the home screen.
• See what other students are opening most in the Trending feed.
• Open materials straight from the app.
• Sign in with your phone number to save materials to your Downloads list.

FREE TO BROWSE
You can browse and open materials as a guest. An account is only needed to save materials to your Downloads list. Sign-up asks for your name, programme and phone number, and your number is verified with a one-time SMS code. There are no ads.

FROM STUDENTS, FOR STUDENTS
Brain Bank is a student-led knowledge bank under ENGINEER WITH KB. It is not an official university or faculty app. Materials are shared by students and reviewed before they are published. To contribute your own slides, notes or past questions, visit boye.study.

PRIVACY
We collect only your phone number, name and programme, and use them to run your account. We do not sell or share your data. Read the privacy policy at boye.study/privacy, and request account deletion at any time at boye.study/delete-account.

Learn • Share • Succeed.

## Store URLs

- Privacy policy: https://boye.study/privacy
- Account deletion: https://boye.study/delete-account

## Data safety answers (match /privacy)

| Data type | Collected | Shared | Purpose | Optional |
| --- | --- | --- | --- | --- |
| Phone number | Yes | No | App functionality, Account management | Required to create an account |
| Name | Yes | No | App functionality, Account management | Required to create an account |
| Other info (programme / profile) | Yes | No | App functionality, Account management | Required to create an account |

- Data is encrypted in transit (HTTPS).
- Users can request deletion (in-app Profile → Delete account, or the URL above).
- No location, contacts, photos, files, device IDs or advertising IDs are collected. No ads.

## Reviewer access

Phone-OTP sign-in. A test phone number with a fixed code (no SMS is sent) is kept outside the repo in the Project store (`docs/play-reviewer.txt`). Enter it on the Sign in screen, tap Continue, then enter the code.

## Graphics

| File | Size |
| --- | --- |
| `icon-512.png` | 512 × 512, opaque |
| `feature-graphic-1024x500.png` | 1024 × 500, 24-bit, no alpha |
| `phone-screenshots/01-home-1080x1920.png` | 1080 × 1920 |
| `phone-screenshots/02-libraries-1080x1920.png` | 1080 × 1920 |
| `phone-screenshots/03-course-materials-1080x1920.png` | 1080 × 1920 |
| `phone-screenshots/04-sign-up-1080x1920.png` | 1080 × 1920 |

Screenshots are marketing-style, laid out like the Docket set: gold-on-black background, centred headline and a slim tall Pixel-style frame (360 × 800 dp, 20:9) around a real capture from the Android app (emulator at 360 × 800 dp, 1080 × 2400 at 3 px/dp, live Supabase catalog, guest and sign-up views, so no personal data appears). Raw captures live in `screen-sources/`; rebuild with `python3 store-assets/play/build_screenshots.py`. Regenerate graphics with `python3 store-assets/play/build_graphics.py [--launcher]` (needs `mobile/node_modules` for the DM Sans fonts).
