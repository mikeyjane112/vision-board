# Vision Board — Android Build Cheat Sheet

```bash
pnpm install
pnpm run assets:generate    # renders icons/splash from resources/*.svg via sharp + @capacitor/assets
pnpm run cap:sync           # runs next build (static export to out/) + pnpm exec cap sync android
```


```powershell
# Windows PowerShell
Push-Location android; gradle wrapper --gradle-version 9.8.2; Pop-Location
```

## 2. Debug / Test APK (for device testing)

### One-command build (macOS / Linux / Git Bash)

```bash
pnpm run android:debug
# runs: npm run assets:generate && npm run cap:sync && cd android && ./gradlew assembleDebug
```

### Windows PowerShell equivalent

```powershell
pnpm run assets:generate
pnpm run cap:sync
Push-Location android
.\gradlew.bat assembleDebug
Pop-Location
```

---

## 3. Release APK (for direct install)

> Requires signing to be configured first (see [Section 5](#5-keystore--signing-setup)). Without signing configured, Gradle emits an unsigned APK that Android will refuse to install.

```bash
pnpm run assets:generate
pnpm run cap:sync
```


```powershell
# Windows PowerShell
Push-Location android
.\gradlew.bat assembleRelease
Pop-Location
```

- **Output APK (signed):** `android/app/build/



---

## 4. Release AAB (for Google Play Store)

> Requires signing to be configured first (see [Section 5](#5-keystore--signing-setup)). Remember to bump `versionCode` and `versionName` in `android/app/build.gradle` before each Play Console upload.

```bash
pnpm run assets:generate
pnpm run cap:sync
pnpm run android:release    # runs: cd android && ./gradlew bundleRelease
```

On Windows PowerShell:

```powershell
pnpm run assets:generate
pnpm run cap:sync
Push-Location android
.\gradlew.bat bundleRelease
Pop-Location
```

- **Output AAB:** `android/app/build/outputs/bundle/release/app-release.aab`



If you want to host a test/release APK or the static web build (`out/`) on your own server, replace the placeholders below:

```bash
# Upload an APK for direct download
scp android/app/build/outputs/apk/debug/app-debug.apk <user>@<host>:<remote-dir>/app-debug.apk

# Upload a signed release APK
scp android/app/build/outputs/apk/release/app-release.apk <user>@<host>:<remote-dir>/app-release.apk

# Upload the static web export (optional)
scp -r out/* <user>@<host>:<remote-web-dir>/
```

Placeholders:
- `<user>` — SSH username
- `<host>` — server hostname or IP
- `<remote-dir>` — destination directory for APK files (e.g. `/var/www/downloads`)
- `<remote-web-dir>` — destination directory for static web hosting

---

## Quick command summary

| Goal | Command |
| --- | --- |
| Regenerate icons & splash | `pnpm run assets:generate` |
| Static web build | `pnpm run build:android` |
| Build + sync into `android/` | `pnpm run cap:sync` |
| Open in Android Studio | `pnpm run cap:open` |
| Build debug APK (bash) | `pnpm run android:debug` |
| Build release AAB (bash) | `pnpm run android:release` |
| Clean Gradle build cache | `cd android && ./gradlew clean` (or `.\gradlew.bat clean`) |
| Run web checks before release | `pnpm run lint && pnpm run typecheck && pnpm test && pnpm run build` |
