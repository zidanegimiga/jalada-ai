# 0035. Keeping records on the phone

Status: Accepted
Date: 2026-12-09
Builds on: 0029 (desktop app that works offline), 0031 (phone app), 0032 (shared TypeScript packages)

## Context
Decision 0031 said the phone app keeps an encrypted copy of the records with `expo-sqlite` and SQLCipher, and runs the same sync code as the desktop from `@jalada/sync`. It left open how the key is kept, what happens where SQLCipher is missing, and when the phone sends its changes, since a phone app is paused whenever it is out of sight.

Expo Go, used for quick checks, ships `expo-sqlite` without SQLCipher. There, a key is silently ignored and the database would be written in plain text.

## Options considered
**The key.**
1. *Derive it from the session token.* The token changes at each sign-in, so the database could not be opened again.
2. *A random key per account in secure storage.* The same as the desktop, with the Android Keystore or iOS Keychain in place of the system keychain.

**Where SQLCipher is missing.**
1. *Keep the records anyway.* Plain text on a phone is what this decision exists to avoid.
2. *Check for SQLCipher when opening, and keep nothing if it is missing.* The app still works online, reading from the server.

**When to send changes.**
1. *A network status library.* One more dependency to say what a failed request already says.
2. *Try at the moments that matter.* On opening the records, when the app comes back into view, on pull to refresh, every minute while changes are waiting, and every ten minutes to catch up. A request that fails leaves the change waiting, in order, for the next try.

## Decision
- **`expo-sqlite` 58 with SQLCipher switched on** in its config plugin. One database per account, named by the account id, which is checked before it becomes a file name.
- **The key is 32 random bytes from `expo-crypto`,** kept as hex in secure storage under the account id, made on first use and used as a raw key, so no password stretching is needed.
- **Opening checks `PRAGMA cipher_version`.** Without SQLCipher, or with the wrong key, nothing is kept and the app says so; the screens then read from the server as before.
- **Signing out deletes the database and its key.** A session the server ends does the same.
- **`RecordsStore` is a port.** The phone's adapter is SQLCipher through `expo-sqlite`; the tests use Node's built-in `node:sqlite` through the same `SqlDatabase` port, so the shared rules are checked against a real SQLite without another dependency.
- **The sync runs at the moments above,** with no network status library. Each change on the screen says where it is: saved on this phone, sending, confirmed by the server, or needs attention.

## Consequences
- The encrypted copy needs a development build. In Expo Go the app works online only, and says it is not keeping records on the phone.
- The phone and desktop run the same tables, migrations and rules, so a fix in `@jalada/sync` lands in both, and the phone app's CI now runs when the package changes.
- Records on the phone are only as safe as the phone's own lock. The Account screen says so.
- One more dependency, `expo-sqlite`, MIT licensed, maintained by Expo with each SDK.
