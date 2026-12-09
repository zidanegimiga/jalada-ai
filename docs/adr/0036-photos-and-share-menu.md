# 0036. Photos and the Share menu on the phone

Status: Accepted
Date: 2026-12-09
Builds on: 0029 (desktop app that works offline), 0031 (phone app), 0035 (keeping records on the phone)

## Context
Most receipts people want to keep are on paper, and most M-Pesa messages arrive in the Messages app. Decision 0031 said the phone app takes a receipt photo with the camera and an M-Pesa message shared from the Messages app, but did not choose a library for the Share menu, or say how a photo taken offline waits until it can be sent.

A photo taken offline has to wait somewhere. The picker leaves it in a cache the system may clear. The change queue in `@jalada/sync` only sends JSON, and the API's Idempotency-Key compares the exact bytes of a request, so a photo sent again must be sent byte for byte the same, including the multipart boundary.

## Options considered
**Camera and photos.**
1. *`expo-camera`.* A camera view drawn by the app: more control, more code, and the camera permission whenever the screen opens.
2. *`expo-image-picker`.* The system camera and photo picker. The camera permission is asked only when the person taps Take a photo, and choosing a photo needs no permission on recent Android and iOS.

**Keeping a photo until it is sent.**
1. *Keep the bytes in the database.* Simple, but receipts are up to 10 MB each, and the database is read on every screen.
2. *Copy the file into the app's own documents folder with `expo-file-system`,* and keep only its address in the change. Files no change needs any more are deleted.

**The Share menu.**
1. *A config plugin of our own.* Full control, but native Android and iOS code to keep up with every SDK.
2. *`expo-share-intent`.* An MIT licensed module with a config plugin that registers the app for shared text and images on Android and as a share extension on iOS, kept in step with Expo SDKs.

## Decision
- **`expo-image-picker` 58** for the camera and the photo library, with the camera permission asked only on tap. JPEG at 0.8 quality, and no editing step.
- **`expo-file-system` 58** to copy each photo into the app's own folder until the server has it. After every change to the queue, files that no waiting or refused change uses are deleted.
- **`expo-share-intent` 9** for the Share menu, text and images only, on Android first. Its iOS share extension needs extra steps in the iOS build, so it waits until the app is built for iOS. What comes in is shown first and added only when the person says so.
- **`@jalada/sync` sends files.** A kind of change can ask for one file to be uploaded. The package builds the multipart body itself, with a boundary made from the change id, so a resend is the same request. Reading the file comes in through a port, so the package keeps no dependencies. The first such kind is `photo_receipt`.
- Each is behind a port in `src/platform`, with an Expo adapter, like secure storage and the browser.

## Consequences
- Three more dependencies, all MIT licensed, checked by the weekly audit.
- The Share menu needs a development build; in Expo Go only the camera and picker work.
- Photos wait on the phone, in the app's own folder, until sent. They are not encrypted there, as the database is, so they are deleted as soon as the server has them, and signing out deletes them all.
- The desktop app could send files the same way later, by giving its sync a way to read them.
