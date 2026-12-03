# 0032. Shared TypeScript packages

Status: Accepted
Date: 2026-12-03
Builds on: 0002 (one repository with separate apps), 0029 (desktop app that works offline)

## Context
The desktop app's sync code decides how changes made offline are queued, sent once each, retried and settled when they conflict, and how the copy on the device follows the server's change feed. The phone app (0031) needs exactly the same rules. Two copies would drift apart, and the same record could then be settled one way on a laptop and another way on a phone.

Decision 0029 said code both apps need would move to a package, rather than being copied. The repository has no shared TypeScript code yet: each Node app installs and builds on its own, and there are no npm workspaces.

The sync code talks to the device's database. The desktop app uses `better-sqlite3-multiple-ciphers` in Node.js, the phone app will use `expo-sqlite`. Both run SQLite with SQLCipher, and both offer synchronous calls, but their interfaces differ.

## Options considered
1. *Copy the code into the phone app.* Quick, but every fix has to be made twice and tested twice.
2. *npm workspaces at the root.* The usual way, but it changes how the web and desktop apps install, moves their lockfiles and hoists packages. Expo's bundler and Electron's native module rebuild both need extra care with hoisted packages.
3. *Packages in `packages/`, each linked into the apps that use it with a `file:` dependency.* Each app keeps its own install and lockfile. npm links the package folder, and the app's own bundler compiles its TypeScript.

For the database:
1. *An interface for each store (entries, changes, sync state), implemented in each app.* The SQL would be written twice.
2. *A small SQL port, implemented once per database library.* The stores, tables and migrations stay in the package, and each app only adapts its library to five calls.

## Decision
**Packages live in `packages/<name>`, written in TypeScript with no build step, and each app that uses one adds it as a `file:` dependency.** The first is `packages/sync` (`@jalada/sync`).

`@jalada/sync` holds:
- The record types the screens use, and the entry as the API sends it.
- `SqlDatabase`, the port each app implements: `run`, `get`, `all`, `exec` and `transaction`, with positional parameters only. Transactions are never nested.
- The local tables and their migrations, and the entry, change and sync state stores built on the port.
- The change kinds registry, sending changes, the change feed and full copy, categories, edits and conflicts, and `LedgerSync`, which ties them together.

Each app keeps what belongs to its platform: opening the encrypted database, keeping its key, signing in, and the client that only reaches the API.

Rules for every package:
- No runtime dependencies, unless a decision records one. Platform features come in through ports.
- No imports from an app, and no imports between packages without a decision.
- Tests for the rules run in each app that uses the package, against that app's real database adapter, so both adapters are checked against the same behaviour.

## Consequences
- The desktop and phone apps share one copy of the sync rules and the local tables. A new kind of change is one entry in the registry, for both.
- An app that uses a package needs it in its continuous integration paths, so a change to the package runs that app's checks.
- Each app's bundler compiles the package. Vite needs it marked as not external in the desktop's main process build, and Metro needs the `packages` folder in its watch list.
- If more packages appear and linking each one by hand becomes a chore, revisit npm workspaces in a new record.
