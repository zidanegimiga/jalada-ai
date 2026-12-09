# 0031. A phone app for Android and iOS

Status: Accepted
Date: 2026-12-03
Builds on: 0011 (evidence encryption), 0028 (installable web app), 0029 (desktop app that works offline), 0032 (shared TypeScript packages)

## Context
Most people in Kenya reach the internet on an Android phone, often a low-cost one with little storage and a patchy connection. The installable web app (0028) works on a phone, but only while online, and it cannot open the camera straight into a receipt or take an M-Pesa message shared from the Messages app.

The desktop app (0029) already solved the hard parts of working offline: an encrypted copy of the records, a queue of changes sent once each with an `Idempotency-Key`, entry versions with conflicts the person settles, and a change feed. A phone app needs the same things, and should not solve them a second time.

What a phone app must do:
- Show the same places as the web app: Home, Needs a look, Records and Account, with the same words and look.
- Work offline the way the desktop app does, with records encrypted on the phone.
- Take a receipt photo with the camera, and an M-Pesa message shared from the Messages app.
- Sign in the same way as the web app, so passkeys and Google sign-in work.
- Run on Android first, and on iOS from the same code.

## Options considered
**Framework.**
1. *Native apps in Kotlin and Swift.* Best performance, but two more languages and two copies of every screen and every sync rule.
2. *Flutter.* One codebase, but in Dart, so none of the TypeScript sync code, API types or wording could be shared.
3. *React Native with Expo.* One codebase in TypeScript and React, the same as the web and desktop apps. Expo provides the camera, secure storage, encrypted SQLite and browser sign-in as maintained modules, and builds both apps.
4. *Wrapping the web app (Capacitor).* Fastest to ship, but the web app reads from the server, not from a copy on the device, so it would not work offline without being rebuilt anyway.

**Reading M-Pesa messages.**
1. *Reading the phone's SMS inbox.* Google Play only allows this for the default SMS app, and it would read far more than money messages.
2. *Sharing a message into the app.* The person picks the message, taps Share and picks Jalada AI. Nothing is read that they did not choose.

## Decision
**Expo (React Native) in `apps/mobile`, for Android and iOS from one codebase. Android is built and checked first.**

| Need | Choice |
|---|---|
| Framework and builds | Expo SDK 58, with development builds; Expo Go only for quick checks |
| Places and navigation | `expo-router`: one file per screen, laid out like the web app's `src/app` |
| Look | NativeWind 4 (with Tailwind CSS 3 and the Reanimated version it needs), with the web app's colours, Onest and spacing as Tailwind tokens |
| Icons and font | `lucide-react-native`, the web app's icon set, drawn with `react-native-svg`; Onest from `@expo-google-fonts/onest` |
| Records on the phone | `expo-sqlite` with SQLCipher switched on, one database per account |
| Database key and session | `expo-secure-store` (Android Keystore and the iOS Keychain) |
| Sign-in | The system browser through `expo-web-browser`, then the same device session as the desktop app; `expo-crypto` for the PKCE values |
| Receipts and messages | `expo-image-picker` for the camera; a share target for text and images |
| Sync | The shared `@jalada/sync` package (0032), the same code the desktop app runs |
| Tests | `jest-expo` with Testing Library for components; Maestro for the main journeys on an emulator |
| API types | Generated from `apps/api/openapi.json` with `openapi-typescript`, as in the web app |

**Sign-in.** As on the desktop, the app opens the web app's sign-in (`/phone/sign-in`, which names the phone so nobody allows the wrong app) in the system browser, with a Proof Key for Code Exchange (PKCE) challenge. The web app hands back a short-lived code through a `jalada://` link, and the app exchanges it with its verifier at `/v1/auth/device/token` for a device session. Another app could register the same link, but without the verifier the code is useless. The session token is kept in secure storage and sent as a bearer token; it never reaches a cookie or plain storage.

**Records on the phone.** One SQLCipher database per account, with a random 256-bit key kept in secure storage. Signing out deletes the database and the key. The same tables, migrations and sync rules as the desktop app, from the shared package.

**Traffic.** All requests go through one client that only reaches the configured API origin, as on the desktop (0030). The app asks for the camera only when the person takes a photo, and asks for no other permission.

**Other libraries.** Anything outside this table, such as a chart library, gets its own decision first.

## Consequences
- Screens are written again in React Native: web components rely on the browser and cannot be reused. Words, colours, API types and sync rules are shared, so the screens are the only copy.
- The desktop and phone apps run the same sync code, so a fix to how changes are sent or conflicts are settled lands in both.
- Development builds are needed for SQLCipher and the share target, which means Java 17 on the computer that builds Android, or Expo's build service. Expo Go can show early screens without them. How the records, key and sync work on the phone is in 0035; photos and the Share menu are in 0036; linting, journeys and build profiles are in 0034.
- Publishing needs a Google Play account (a one-off fee) and an Apple developer account (yearly). Testers can install an Android build directly before either.
- The app adds to app size and memory on low-cost phones. Size and start-up time are checked before each release, as for the desktop app.
- Records on the phone are only as safe as the phone's own lock. The app says so where it explains offline use.
