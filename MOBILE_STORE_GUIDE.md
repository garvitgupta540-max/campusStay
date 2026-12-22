# CampusStay Mobile Store Upload Guide (Android & iOS)

This project is configured with **Capacitor** (`in.campusstay.app`) so you can build and upload CampusStay as a real native app to the **Google Play Store** and **Apple App Store**.

## 1. Prerequisites
- **Android (Play Store):** Install **Android Studio** (Windows, macOS, or Linux) and create a **Google Play Console** account.
- **iOS (App Store):** Install **Xcode** (macOS required) and create an **Apple Developer** account.

## 2. Build & Sync Web Changes into Native Projects
Whenever you update the app code, run:

```bash
npm install
npm run mobile:sync
```

This builds `dist/` and copies the latest web bundle, icons, and config into both `android/` and `ios/`.

## 2b. Quick Standalone Android APK (No Android Studio Needed)
1. Push this project to a GitHub repository.
2. Open the **Actions** tab on GitHub → select **Build Standalone Android APK** → click **Run workflow** (it also runs automatically on every push to `main`).
3. Once it finishes, download **`CampusStay-APK`**, unzip it, and send `app-debug.apk` to any Android phone to install as a standalone app.

## 3. Upload to Google Play Store (Android)
1. Open the Android project:
   ```bash
   npm run mobile:android
   ```
   (Or open the `android/` folder directly inside Android Studio.)
2. Wait for Gradle sync to complete.
3. For Google Sign-In on Android: add your debug and release **SHA-1** and **SHA-256** fingerprints in **Firebase Console → Project Settings → Add Android app (`in.campusstay.app`)**.
4. In Android Studio, click **Build → Generate Signed App Bundle / APK → Android App Bundle (`.aab`)**, create or select your upload keystore, and build the `release` bundle.
5. Upload the generated `.aab` file in **Google Play Console → Production (or Internal testing) → Create new release**.

## 4. Upload to Apple App Store (iOS)
1. Open the iOS project on macOS:
   ```bash
   npm run mobile:ios
   ```
   (Or open `ios/App/App.xcworkspace` in Xcode.)
2. Select the **App** target → **Signing & Capabilities** → choose your Apple Developer **Team** and confirm Bundle Identifier `in.campusstay.app`.
3. Select **Any iOS Device (arm64)** as the run destination, then click **Product → Archive**.
4. In the Organizer window, click **Distribute App → App Store Connect → Upload**.
5. Submit the uploaded build inside **App Store Connect**.

## 5. App Icons & Splash Screen
The web/PWA icon assets are already inside `public/` (`pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`). You can replace native launcher icons in Android Studio (**Right-click `app/res` → New → Image Asset**) or Xcode (**`App/Assets.xcassets/AppIcon`**).
