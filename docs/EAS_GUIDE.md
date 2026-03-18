# EAS (Expo Application Services) Guide

This guide covers everything you need to know about EAS for building, deploying, and managing the Voice Journal app.

## Table of Contents

- [Quick Start](#quick-start)
- [EAS Build](#eas-build)
- [EAS Submit](#eas-submit)
- [EAS Update (OTA)](#eas-update-ota)
- [EAS Metadata](#eas-metadata)
- [Credentials & Signing](#credentials--signing)
- [E2E Testing with Maestro](#e2e-testing-with-maestro)
- [BrowserStack Integration](#browserstack-integration)
- [CI/CD Pipeline](#cicd-pipeline)
- [Pricing](#pricing)
- [Troubleshooting](#troubleshooting)

---

## Quick Start

### 1. Install EAS CLI

```bash
npm install -g eas-cli
# or use the project-local version:
npx eas-cli
```

### 2. Log in to your Expo account

```bash
eas login
```

### 3. Link this project to Expo

```bash
eas init
```

This will create a project on expo.dev and fill in the `projectId` in `app.json`. **You must do this before your first build.**

Replace `REPLACE_WITH_PROJECT_ID` in `app.json` (both in `extra.eas.projectId` and `updates.url`) with the project ID from this step.

### 4. First build

```bash
# Development build (includes dev tools, runs on simulators)
npm run build:dev

# Preview build (production-like, installable via QR code)
npm run build:all

# Production build (for app stores)
npm run build:production
```

---

## EAS Build

EAS Build compiles your app in the cloud. No local Xcode or Android Studio needed.

### What it does

- Runs native builds on Expo's cloud infrastructure
- Manages code signing automatically (or manually if you prefer)
- Produces `.apk`/`.aab` (Android) and `.ipa` (iOS) artifacts
- Supports custom native modules and config plugins

### Build Profiles

We have three profiles configured in `eas.json`:

| Profile | Use Case | Android Output | iOS Output |
|---------|----------|---------------|------------|
| `development` | Local development with dev tools | APK | Simulator build |
| `preview` | Internal testing / QA | APK | Ad-hoc IPA |
| `production` | App store submission | AAB | App Store IPA |

### Commands

```bash
# Build for a specific platform
eas build --platform android --profile preview
eas build --platform ios --profile preview

# Build for both platforms
eas build --platform all --profile preview

# Check build status
eas build:list

# Download a build artifact
eas build:view --latest --platform android

# Cancel a running build
eas build:cancel
```

### Build Hooks

You can run custom scripts during the build:

```json
// eas.json
{
  "build": {
    "production": {
      "pre-install": "echo 'Before npm install'",
      "post-install": "echo 'After npm install'",
      "pre-build": "echo 'Before native build'"
    }
  }
}
```

---

## EAS Submit

EAS Submit automates uploading your built app to the App Store and Google Play.

### Prerequisites

**For iOS (App Store Connect):**
1. Apple Developer Program membership ($99/year)
2. Create an app in App Store Connect
3. You'll need your Apple ID, ASC App ID, and Team ID
4. Update these in `eas.json` under `submit.production.ios`

**For Android (Google Play):**
1. Google Play Developer account ($25 one-time)
2. Create a Google Cloud service account with Play Developer API access
3. Download the service account JSON key
4. Place it at `./google-service-account.json` (gitignored)

### Commands

```bash
# Submit the latest build
eas submit --platform ios --latest
eas submit --platform android --latest

# Submit a specific build
eas submit --platform ios --id BUILD_ID

# Submit a local binary
eas submit --platform android --path ./app.aab
```

### Setting up iOS submission

1. Log into App Store Connect
2. Create your app (use bundle ID: `com.mweeksdev.voicejournal`)
3. Note the ASC App ID (numeric, found in the URL)
4. Update `eas.json`:

```json
"ios": {
  "appleId": "your@email.com",
  "ascAppId": "1234567890",
  "appleTeamId": "ABC123DEF"
}
```

### Setting up Android submission

1. Follow [Expo's Google Service Account guide](https://docs.expo.dev/submit/android/#creating-a-google-service-account)
2. Download the JSON key file
3. Place at project root as `google-service-account.json`
4. Create your app in Google Play Console
5. Run `eas submit --platform android`

---

## EAS Update (OTA)

EAS Update lets you push JavaScript and asset changes instantly without a new native build — similar to CodePush.

### How it works

- Updates only the JS bundle and assets (not native code)
- Users get the update next time they open the app
- Uses a **branch/channel** system for environments
- Instant rollbacks if something goes wrong

### When to use OTA vs new build

| Change | OTA Update? | New Build? |
|--------|:-----------:|:----------:|
| Fix a typo in UI text | Yes | No |
| Update business logic | Yes | No |
| Add a new npm package (JS-only) | Yes | No |
| Add a native module (e.g., camera) | No | Yes |
| Update Expo SDK version | No | Yes |
| Change app.json native config | No | Yes |

### Commands

```bash
# Configure updates (first time only)
eas update:configure

# Push an update
eas update --branch production --message "Fix login bug"

# Push to a preview/staging branch
eas update --branch preview --message "Test new feature"

# List recent updates
eas update:list

# Roll back by re-publishing a previous update
eas update:republish --group UPDATE_GROUP_ID
```

### Branch & Channel System

- **Branch**: A stream of updates (like a git branch)
- **Channel**: What a build listens to (configured at build time)
- Map: `production` build profile → `production` channel → `production` branch

By default, the `production` profile's builds will use the `production` channel.

---

## EAS Metadata

EAS Metadata lets you manage app store listings from a config file.

### Setup

```bash
# Generate store config
eas metadata:pull

# This creates store.config.json with your current store listings
```

### Usage

Edit `store.config.json` to update:
- App name, description, keywords
- Screenshots and promotional text
- Categories and content ratings
- Privacy policy URL
- What's new / release notes

```bash
# Push changes to stores
eas metadata:push
```

This is optional but useful for managing store listings as code.

---

## Credentials & Signing

EAS manages your signing credentials. You can let it auto-generate them or bring your own.

### iOS Credentials

EAS can manage these automatically:
- **Distribution Certificate**: Signs your app for distribution
- **Provisioning Profile**: Links your app to devices/App Store
- **Push Notification Key**: For push notifications

```bash
# View current credentials
eas credentials --platform ios

# Let EAS generate everything automatically
eas build --platform ios
# (It will prompt you to create credentials on first build)
```

### Android Credentials

- **Keystore**: Signs your APK/AAB
- EAS auto-generates a keystore on first build
- **Keep your keystore safe** — you need the same one for all future updates

```bash
# View current credentials
eas credentials --platform android

# Download your keystore (backup!)
eas credentials --platform android
# Select "Keystore" → "Download"
```

### Manual Credential Management

If you prefer to manage credentials yourself:

```bash
# Upload your own iOS distribution certificate
eas credentials --platform ios
# Select "Distribution Certificate" → "Upload"

# Upload your own Android keystore
eas credentials --platform android
# Select "Keystore" → "Upload"
```

---

## E2E Testing with Maestro

We use [Maestro](https://maestro.mobile.dev/) for E2E testing. It's the simplest way to write UI tests for React Native.

### Install Maestro

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

### Run tests locally

1. Start a development build on a simulator/emulator
2. Run:

```bash
# Run all E2E tests
npm run test:e2e

# Run a specific test
maestro test .maestro/app-launch.yaml
```

### Available test flows

- `.maestro/app-launch.yaml` — Smoke test: verifies app launches
- `.maestro/record-flow.yaml` — Records audio and verifies UI state changes

### Writing new tests

Maestro uses simple YAML. Example:

```yaml
appId: com.mweeksdev.voicejournal
---
- launchApp
- assertVisible: "Tap to record"
- tapOn: "●"
- assertVisible: "Tap to stop"
```

See [Maestro docs](https://maestro.mobile.dev/getting-started/writing-your-first-flow) for the full API.

### CI with Maestro Cloud

For running E2E tests in CI without managing emulators:

```bash
# Upload tests to Maestro Cloud
maestro cloud --app-binary-id BUILD_URL .maestro/
```

Sign up at [maestro.mobile.dev](https://maestro.mobile.dev/) for cloud execution.

---

## BrowserStack Integration

As an alternative to Maestro, you can use BrowserStack App Automate to run tests on real devices in the cloud.

### Setup

1. Sign up at [browserstack.com](https://www.browserstack.com/app-automate)
2. Get your username and access key
3. Upload your APK/IPA:

```bash
curl -u "USERNAME:ACCESS_KEY" \
  -X POST "https://api-cloud.browserstack.com/app-automate/upload" \
  -F "file=@/path/to/app.apk"
```

4. Use Appium or Detox to write tests that run on BrowserStack's device farm

### When to use BrowserStack vs Maestro

| Feature | Maestro | BrowserStack |
|---------|---------|--------------|
| Cost | Free (local), paid (cloud) | Paid |
| Real devices | No (simulators) | Yes |
| Setup complexity | Low | Medium |
| Test language | YAML | JS/Python/etc |
| Best for | Smoke tests, flow validation | Device-specific bugs, real-world testing |

---

## CI/CD Pipeline

Our GitHub Actions workflow (`.github/workflows/ci.yml`) automates:

### On every PR:
1. Install dependencies
2. Type check (TypeScript)
3. Run unit tests with coverage

### On push to main:
1. All of the above
2. EAS Build (preview profile) for both platforms
3. EAS Update (OTA) to production branch

### On release (git tag):
1. All of the above
2. EAS Build (production profile)
3. EAS Submit to App Store and Google Play

### Required GitHub Secrets

| Secret | Description | How to get it |
|--------|-------------|---------------|
| `EXPO_TOKEN` | Authenticates EAS CLI in CI | `eas login` → expo.dev → Settings → Access Tokens → Create |

### Setting up the token

1. Go to [expo.dev/accounts/mweeksdev/settings/access-tokens](https://expo.dev/settings/access-tokens)
2. Create a new token (select "Robot" type for CI)
3. Add it as a GitHub secret: Repository → Settings → Secrets → `EXPO_TOKEN`

---

## Pricing

### Free Tier (as of 2026)
- **EAS Build**: 30 builds/month, standard queue (may wait 5-15 min)
- **EAS Update**: 1,000 monthly active users
- **EAS Submit**: Unlimited submissions

### Production Plan ($99/month)
- **EAS Build**: Unlimited builds, priority queue
- **EAS Update**: 50,000 monthly active users
- **Additional**: Faster build times, more concurrent builds

Check [expo.dev/pricing](https://expo.dev/pricing) for current pricing.

---

## Troubleshooting

### "Project not found" error
Run `eas init` to link the project. Make sure the `projectId` in `app.json` matches your expo.dev project.

### Build fails with credential errors
Run `eas credentials --platform ios` (or android) to reset or reconfigure credentials.

### OTA update not appearing
- Ensure `runtimeVersion` matches between the build and the update
- Check that the build is listening to the correct channel
- Updates apply on app restart, not immediately

### Build queue is slow
Free tier builds share a queue. Upgrade to a paid plan for priority builds, or build locally:

```bash
# Build locally (requires Xcode / Android Studio)
eas build --platform android --local
eas build --platform ios --local
```

### "Incompatible runtime version" on update
This means the native code has changed. You need a new native build — an OTA update won't work. Run `npm run build:production`.
