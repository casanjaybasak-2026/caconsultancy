# S K Basak Money Learning — Android

Native Android WebView app for https://ca-sk-basak-consultancy.in

- Package: `in.caskbasak.moneylearning` (permanent after Play upload)
- Version: 1.0.0 (versionCode 1), minSdk 24, targetSdk 35
- Native bottom navigation: Home, Books, Courses, Videos, Tools
- App shortcuts: Books, Courses, Tools
- Offline fallback page, downloads, file picker, external links open in their apps
- Education only. No personal advice, filing, audit or client services.

## Build
GitHub Actions workflow `.github/workflows/android.yml` (repo root) builds:
- debug APK (test install, package suffix `.debug`)
- release AAB (signed only when keystore secrets are configured; otherwise unsigned)

Local: JDK 17 + Gradle 8.9 + Android SDK 35, then `gradle :app:assembleDebug :app:bundleRelease`.

## Release signing (CA only)
Create your own keystore and back it up offline + Drive. Never share keystore/passwords in chat.
Add GitHub repo secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
Losing the keystore means you can never update the Play app. Package name + key are permanent.

## Play Console
Free Education app, privacy https://ca-sk-basak-consultancy.in/privacy
Upload signed AAB to internal/closed testing first. Complete listing, data safety, content rating, target audience 18+.
