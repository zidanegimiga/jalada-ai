# 0037. Building the phone app

Status: Accepted
Date: 2026-12-09
Builds on: 0030 (dependencies and outgoing traffic), 0031 (phone app), 0034 (linting, journeys and builds for the phone app)

## Context
Decision 0034 added `eas.json` with three build profiles, but nothing runs them. Building Android on a computer needs Java 17, the Android SDK and a first Gradle download of a few gigabytes, and a release build needs a signing key that must not be lost. Testers need an APK they can install, and Google Play needs a signed App Bundle with a version code higher than the last one.

Expo's build service (EAS Build) builds in the cloud from the profiles in `eas.json` and keeps the signing key. Its free plan has a monthly allowance and a slower queue, so builds should be made when they are wanted, not on every pull request.

## Options considered
1. *Builds only on a computer.* No account, but every person who builds needs Java and the Android SDK, the signing key lives on one laptop, and nothing ties a build to a commit that passed its checks.
2. *EAS Workflows.* Pipelines kept in `.eas/workflows` and run by Expo, through Expo's GitHub app with access to the repository. It splits CI across two places.
3. *EAS Build started from GitHub Actions.* The same build service, started by a workflow next to the other checks, with one token kept as a repository secret.

For starting the build from Actions, Expo's own GitHub action installs the command line tool, but it is one more outside action with access to the token. Running a pinned `eas-cli` through `npx` does the same with nothing new in the workflow.

## Decision
- **EAS Build, started from GitHub Actions** in `.github/workflows/mobile-build.yml`.
- **A preview APK after the phone app's checks pass on `main`**, and any profile on demand from the Actions tab. Nothing builds on pull requests.
- **Only code pushed to this repository is built.** The workflow runs after the Mobile checks, and it checks that they ran for a push to this repository, so a pull request from a fork, even one from a branch named `main`, never reaches the token.
- **`eas-cli` is pinned in `package.json`** as `npm run eas`, used the same way on a computer and in CI.
- **Expo keeps the signing key and the version code.** `appVersionSource` is `remote`, and production builds raise the version code themselves, so a release needs no commit.
- **The token is `EXPO_TOKEN`,** an Expo access token kept as a GitHub secret. Without it the workflow says so and builds nothing.

## Consequences
- An Expo account owns the project. `app.json` holds its project id once `eas init` has run.
- The upload to Expo's build service is the repository as git sees it, so ignored files such as `.env` never leave the computer or the CI runner.
- Release builds use the live service, so a preview APK is only useful once the web app's phone sign-in page is live.
- A development build from the service is a debug APK that loads the app from Metro on the computer, so it can be tried on the emulator without Java.
