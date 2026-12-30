# SentriCore Hub

Native iPhone and Android app for the SentriCore Employee Hub at [https://people.sentricore.uk.com](https://people.sentricore.uk.com).

SentriCore is a trading name of SRD Technology UK Ltd (company no. 09261724). Staff already use the Hub in a browser for HR documents, offer letters, employment contracts with e-signature, and related people processes. This app is a branded native shell around that live site, so the Hub stays the system of record.

## What the app does

- Opens the live Hub in a secure in-app WebView
- Keeps the Microsoft Entra ID session between launches
- Completes Hub sign-in, including Entra SSO on tenant `c8f451eb-e5ef-4e5f-a215-6484153899f4`, inside the app
- Provides a native splash screen, app icon, loading, error and offline screens
- Adds a bottom tab bar that deep-links to routes confirmed on the live Hub
- Supports pull-to-refresh, Android back navigation, and sharing of downloaded PDFs and signed documents
- Opens ordinary external links in the system browser

### Live Hub routes used by the tabs

These paths were read from the live site on 30 December 2026. Guessed routes were not used.

| Tab | Live path | Live page |
| --- | --- | --- |
| Home | `/` | Overview / HR Admin home |
| New starter | `/new` | New starter packs, offer letters and contracts |
| Templates | `/templates` | Templates and clauses |
| Audit | `/audit` | Audit trail |

The public Hub bundle also exposes `/login`, `/mfa`, `/register`, `/forgot-password`, `/reset-password`, `/starters/$id` and candidate signing at `/sign/$token`.

`/my-documents`, `/rota` and `/policies` currently return **404** on the live Hub. The requested Home / My Documents / Rota / Policies tabs were therefore mapped to the Hub’s actual navigation. When those employee pages are published, update `HUB_TABS` in `src/lib/hub.ts`.

## Architecture

The recommended approach is a branded WebView shell rather than a rewrite of the Hub. The Hub is a Base44 web app with its own Entra sign-in, MFA, document generation and e-signature flow. Rebuilding those screens natively would duplicate a live system and drift as soon as HR changes a template.

The shell adds the phone-native pieces the website cannot: icon, splash, tabs, offline handling, session persistence in the WebView cookie and storage jar, and a share sheet for PDFs.

Microsoft sign-in stays in the WebView. Android uses a Chrome mobile user agent so Entra does not reject the default WebView user agent. Auth hosts such as `login.microsoftonline.com` remain in-app; other hosts open outside the shell.

The live Hub sends `X-Frame-Options: DENY`, so a browser iframe cannot embed it. Expo web preview therefore shows the branded shell and a link to the live site. Use Expo Go on a phone or simulator for the real WebView.

## Brand

- Deep navy `#03051E`, MSP violet `#A32BFF`, indigo `#526BFF`, cyan `#00D8EE`
- Open Sans
- UK English
- App name: **SentriCore Hub**
- Bundle and package id: `com.sentricore.employeehub`

The splash screen and in-app header use the official combined SentriCore logo from the live Hub assets. The app icon uses the official MSP hexagon mark cropped from that logo, placed on the brand navy. No substitute logo was drawn.

## Run in Expo Go

You need Node.js 22 or later.

```bash
npm install
npx expo start
```

Then:

1. Install **Expo Go** from the App Store or Google Play.
2. Scan the QR code from the terminal (Camera on iPhone, Expo Go on Android).
3. Sign in with your SentriCore Microsoft account when the Hub asks.

Useful scripts:

```bash
npm start          # Expo dev server
npm run ios        # iOS simulator, macOS only
npm run android    # Android emulator
npm run web        # browser preview of the shell
npm run typecheck  # TypeScript
npm run lint       # ESLint
```

This project uses Expo SDK 58 and is compatible with Expo Go. No custom native build is required for day-to-day testing.

## Ship to the stores

Do this only when you are ready. This repository does not create an Expo account, EAS project, App Store listing or Play listing for you.

### 1. Apple Developer account

1. Enrol at [developer.apple.com](https://developer.apple.com) as SRD Technology UK Ltd.
2. In App Store Connect, create an app named **SentriCore Hub** with bundle id `com.sentricore.employeehub`.
3. Note the Apple team, App Store Connect app id, and an App Store Connect API key or Apple ID for submit.

### 2. Google Play developer account

1. Enrol at [play.google.com/console](https://play.google.com/console).
2. Create an app named **SentriCore Hub** with package name `com.sentricore.employeehub`.
3. Create a Play service account with permission to upload builds, and download its JSON key. Keep that key out of git.

### 3. EAS Build

```bash
npm install -g eas-cli
eas login
eas init
eas build --platform ios --profile production
eas build --platform android --profile production
```

`eas.json` already defines `development`, `preview` and `production` profiles. `eas init` links the project to **your** Expo account; it is intentionally not pre-linked here.

Internal testers can use:

```bash
eas build --platform android --profile preview
eas build --platform ios --profile preview
```

### 4. EAS Submit

```bash
eas submit --platform ios --profile production
eas submit --platform android --profile production
```

Then complete the store listings, privacy answers, screenshots and review notes in App Store Connect and Play Console.

## Project layout

```
src/app/                 Expo Router screens
src/components/HubApp.tsx
src/lib/hub.ts           Live Hub origin, tabs and in-app hosts
src/lib/downloads.ts     PDF download and share
assets/images/           Official logos and generated icons
eas.json                 Build and submit profiles
```

## Security notes

- No API keys, Entra client secrets or employee records are stored in this repository.
- Sign-in happens on the live Hub and Microsoft Entra, not in app-owned credential screens.
- Session cookies and Hub local storage stay in the WebView between launches.
