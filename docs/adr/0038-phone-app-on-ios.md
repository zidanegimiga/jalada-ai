# 0038. The phone app on iOS

Status: Accepted
Date: 2026-12-09
Builds on: 0031 (phone app), 0036 (photos and the Share menu), 0037 (building the phone app)

## Context
Decision 0031 chose Expo so one codebase serves Android and iOS, and checked Android first. The app now builds for Android through Expo's build service. iOS adds three things Android does not have.

- Installing on an iPhone needs the Apple Developer Program, which has a yearly fee, and each test iPhone registered with Apple or a TestFlight invite. The iOS Simulator needs no Apple account, but it comes with Xcode, so it runs only on a Mac.
- The iOS Simulator reaches the Mac it runs on at `localhost`, where the Android emulator uses `10.0.2.2`.
- Sharing into the app on iOS is a separate share extension, with an App Group shared with the app, which needs the Apple Developer Program too.

## Options considered
1. *Wait for the Apple Developer Program before building for iOS.* Nothing on iOS could be seen until then.
2. *Build for the iOS Simulator now, and for iPhones once the Apple account is there.* The app can be checked on a Mac straight away; the same profiles build for iPhones later.

## Decision
- **The development and preview profiles build for the iOS Simulator,** so no Apple account is needed to try them. `development-device` builds a development app for registered iPhones, and `production` builds for the App Store and TestFlight; both need the Apple Developer Program.
- **The Mobile build workflow builds both platforms,** for preview after the checks pass on `main`, and either or both on demand.
- **A development build picks the local stack by platform:** `10.0.2.2` on Android, `localhost` on iOS.
- **The Share menu stays Android only for now.** On iOS the app does not ask the share module for anything until the share extension is built, with the Apple account in place.
- Expo keeps the iOS signing certificate and provisioning profiles, as it keeps the Android key.

## Consequences
- Trying the iOS app on a Mac needs Xcode from the App Store, for the Simulator.
- Building for iPhones and sending to TestFlight waits for the Apple Developer Program. The first such build is made by hand, so Expo can create the certificate and profile with the Apple sign-in.
- iOS builds use the same monthly allowance on Expo's free plan as Android builds.
- On iOS, M-Pesa messages are pasted until the share extension is built.
