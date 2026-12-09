# 0034. Linting, journeys and builds for the phone app

Status: Accepted
Date: 2026-12-09
Builds on: 0030 (dependencies and outgoing traffic), 0031 (phone app)

## Context
The phone app has type checks, unit and component tests, and an audit in continuous integration (CI), but no linter, so mistakes such as a missing hook dependency or an unused import only show up in review. `make check` runs the web app's checks but not the phone app's.

Decision 0031 chose Maestro for the main journeys on an emulator, but not how the flows are kept or run. It also chose development builds, which need build settings that say what each build is for.

## Options considered
**Linting.**
1. *Share the web app's ESLint config.* It is built on Next.js rules, which do not fit React Native.
2. *`eslint-config-expo` with ESLint 9.* Expo's own rules for React, hooks and React Native, kept in step with each SDK.

**Journeys.**
1. *Detox.* Runs inside the app's test build, but needs a native build step of its own and more setup per platform.
2. *Maestro.* Plain YAML flows that drive the installed app from outside, the way a person would. It is a program on the computer, not a package in the app.

**Build settings.**
1. *Only `npx expo run:android`.* Fine for one computer, but nothing records what a release build is.
2. *`eas.json` with named profiles.* The same file serves local builds and Expo's build service, if it is used later.

## Decision
- **ESLint 9 with `eslint-config-expo` 58**, run with `npm run lint` in the phone app, in CI and in `make check`.
- **Maestro flows in `apps/mobile/e2e/`**, one file per journey, run on the Android emulator against the local stack. They are not run in CI: an emulator there is slow and flaky, and the unit and component tests already cover the rules.
- **`eas.json` with three profiles:** `development` (a development build to install on an emulator or phone), `preview` (an installable APK for testers) and `production` (an Android App Bundle for Google Play). No account details are kept in it.

## Consequences
- Two more development dependencies in the phone app, both MIT licensed, checked by the weekly audit.
- Running the journeys needs Java 17 and Maestro on the computer, and a development build of the app on the emulator. The README says how.
- A journey that breaks is found when someone runs them, not on every pull request.
