# Vision Board — Android Build Cheat Sheet

Quick-reference guide for building, signing, and installing the **Vision Board** Android app (Capacitor 9).

| Property | Value |
| --- | --- |
| App Name | `Vision Board` |
| App ID / Namespace | `io.github.mikeyjane112.visionboard` |
| Version | `versionCode 1` · `versionName "1.0"` (`android/app/build.gradle`) |
| Web Export Dir | `out` (`capacitor.config.ts`) |
| Capacitor | `^9.2.1` (core, android, cli) |
| Android SDK | `minSdk 26` · `compileSdk 37` · `targetSdk 37` (`android/variables.gradle`) |
| AGP / Gradle | AGP `9.4.1` (`android/build.gradle`) · Gradle `9.8.2` |

> **Plugins bundled:** `@capacitor/app`, `@capacitor/filesystem`, `@capacitor/haptics`, `@capacitor/local-notifications`, `@capacitor/share`, `@capacitor/splash-screen`, `@capacitor/status-bar`.

---

## 1. Prerequisites & first-time setup

Install:
- **Node.js 22+**
- **JDK 21**
- **Android Studio** (or standalone Android SDK with **platform 37** + **build-tools 37**)
- **Gradle 9.8.2** (only needed for CLI wrapper regeneration on a fresh clone)

Set `ANDROID_HOME` (adjust to your SDK path):

```bash
# macOS / Linux / Git Bash
export ANDROID_HOME="$HOME/Android/Sdk"
```

```powershell
# Windows PowerShell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
```

Install JS dependencies and regenerate git-ignored binary files:

```bash
npm install
npm run assets:generate    # renders icons/splash from resources/*.svg via sharp + @capacitor/assets
npm run cap:sync           # runs next build (static export to out/) + npx cap sync android
```

### Gradle wrapper note (fresh clone)

This repo is text-only and **does not commit** `android/gradle/wrapper/gradle-wrapper.jar` or generated PNG assets (both are in `.gitignore`).

- **Android Studio:** run `npm run cap:open` — Android Studio regenerates `gradle-wrapper.jar` automatically.
- **CLI (with Gradle 9.8.2 installed):**

```bash
# macOS / Linux / Git Bash
cd android && gradle wrapper --gradle-version 9.8.2 && cd ..
```

```powershell
# Windows PowerShell
Push-Location android; gradle wrapper --gradle-version 9.8.2; Pop-Location
```

### Asset generation note

Never edit generated PNGs directly — they are git-ignored. Edit the SVG sources instead:
- `resources/icon.svg` → `resources/icon.png` (`1024×1024`) + Android `mipmap-*/ic_launcher*.png`
- `resources/splash.svg` → `resources/splash.png` (`2732×2732`) + Android `drawable*/splash.png`

Re-run `npm run assets:generate` (`node scripts/generate-assets.mjs`) whenever you update either SVG.

---

## 2. Debug / Test APK (for device testing)

### One-command build (macOS / Linux / Git Bash)

```bash
npm run android:debug
# runs: npm run assets:generate && npm run cap:sync && cd android && ./gradlew assembleDebug
```

### Windows PowerShell equivalent

`package.json` uses bash syntax (`&&` and `./gradlew`), so on PowerShell run:

```powershell
npm run assets:generate
npm run cap:sync
Push-Location android
.\gradlew.bat assembleDebug
Pop-Location
```

### Output & install

- **Output APK:** `android/app/build/outputs/apk/debug/app-debug.apk`
- **Install via ADB (USB debugging enabled):**

```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

To replace an existing install without losing app data:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 3. Release APK (for direct install)

> Requires signing to be configured first (see [Section 5](#5-keystore--signing-setup)). Without signing configured, Gradle emits an unsigned APK that Android will refuse to install.

```bash
npm run assets:generate
npm run cap:sync
```

```bash
# macOS / Linux / Git Bash
cd android && ./gradlew assembleRelease && cd ..
```

```powershell
# Windows PowerShell
Push-Location android
.\gradlew.bat assembleRelease
Pop-Location
```

- **Output APK (signed):** `android/app/build/outputs/apk/release/app-release.apk`
- **Output APK (unsigned, if signing not wired):** `android/app/build/outputs/apk/release/app-release-unsigned.apk`
- **Minify / R8:** `minifyEnabled true` is already enabled in `android/app/build.gradle` using `proguard-android-optimize.txt` and `android/app/proguard-rules.pro`.

Install directly to a connected device:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

---

## 4. Release AAB (for Google Play Store)

> Requires signing to be configured first (see [Section 5](#5-keystore--signing-setup)). Remember to bump `versionCode` and `versionName` in `android/app/build.gradle` before each Play Console upload.

```bash
npm run assets:generate
npm run cap:sync
npm run android:release    # runs: cd android && ./gradlew bundleRelease
```

On Windows PowerShell:

```powershell
npm run assets:generate
npm run cap:sync
Push-Location android
.\gradlew.bat bundleRelease
Pop-Location
```

- **Output AAB:** `android/app/build/outputs/bundle/release/app-release.aab`

Upload `app-release.aab` in **Google Play Console** → your app → **Testing / Production** → **Create new release**.

---

## 5. Keystore & signing setup

> **Never commit** `*.jks`, `*.keystore`, or `key.properties`. All three are already in `.gitignore`.

### 5.1 Generate a release keystore

```bash
keytool -genkeypair -v \
  -keystore release.jks \
  -alias visionboard \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

Keep `release.jks` and its passwords backed up securely outside the repository (losing it prevents publishing updates to Play Store).

### 5.2 Create `android/key.properties` (git-ignored)

```properties
storePassword=<your-store-password>
keyPassword=<your-key-password>
keyAlias=visionboard
storeFile=<path-to-release.jks>
```

> If `release.jks` is stored inside `android/app/`, use `storeFile=release.jks`. Otherwise use an absolute path.

### 5.3 Wire `key.properties` in `android/app/build.gradle`

Currently, `android/app/build.gradle` does **not** yet include a `signingConfigs.release` block. Add it so `assembleRelease` and `bundleRelease` produce signed outputs:

```groovy
def keystoreProperties = new Properties()
def keystorePropertiesFile = rootProject.file('key.properties')
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}

android {
    // ... existing namespace, compileSdk, defaultConfig ...

    signingConfigs {
        release {
            if (keystorePropertiesFile.exists()) {
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            }
        }
    }

    buildTypes {
        release {
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
            if (keystorePropertiesFile.exists()) {
                signingConfig signingConfigs.release
            }
        }
    }
}
```

---

## 6. Optional server upload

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
| Regenerate icons & splash | `npm run assets:generate` |
| Static web build | `npm run build:android` |
| Build + sync into `android/` | `npm run cap:sync` |
| Open in Android Studio | `npm run cap:open` |
| Build debug APK (bash) | `npm run android:debug` |
| Build release AAB (bash) | `npm run android:release` |
| Clean Gradle build cache | `cd android && ./gradlew clean` (or `.\gradlew.bat clean`) |
| Run web checks before release | `npm run lint && npm run typecheck && npm test && npm run build` |
