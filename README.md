# Jalada AI

Bookkeeping for people in Kenya who will never hire an accountant.

Forward an M-Pesa message, snap a receipt or drop in a PDF. Jalada reads it, works out what the money was for, files it under the right category and keeps the original as proof. Over the month that becomes a clear picture of where the money went. At filing time it becomes the figures the KRA iTax return asks for, already grouped the way the form wants them.

## The problem

I have been salaried, I have freelanced, and I have had clients deduct withholding tax before paying me. Every June the same thing happened: I rebuilt the year from bank and M-Pesa statements, guessed which deposits were income, and hunted for certificates and receipts across email, WhatsApp and paper.

That is normal here. Most people earn from more than one place, money for the business and for the house runs through the same M-Pesa line, payments are small and many, and the phone in their hand is often a cheap Android with little data. Accounting software assumes a desk, a bookkeeper and a bank feed. Jalada assumes a phone, a patchy connection and thirty seconds of attention.

The goal is simple: keeping records should take seconds, and filing should be boring.

## What the product will and won't do

These rules shape every screen and every line of the pipeline.

- It never decides your tax for you. Jalada proposes; you confirm. Anything it is unsure about lands in a short review queue that takes one tap per item, and nothing counts as a financial record until you confirm it.
- Every figure can be traced. Each entry links back to the message, photo or file it came from, and to the steps that read and categorised it.
- It learns from you, not from everyone. When you correct a category, your choice is used first next time for that counterparty, before any rule or model.
- Money is counted once. A receipt and the M-Pesa payment that settled it become one transaction. A transfer between your own accounts is not income. A payment covered by a withholding certificate is linked to it, so the tax already deducted is not counted twice.
- Your data is yours. Financial records are personal data under the Data Protection Act. You can download everything, originals included, or delete your account and all of it. No language model sees your records until you have agreed to the provider by name.

## What works today

- Sign up with email or Google. Add evidence on the web, through a Telegram bot, or by pasting an M-Pesa message.
- M-Pesa messages and withholding certificates are read with rules, photos with Tesseract, and anything else with a language model when one is set up.
- The review queue, the ledger, and a monthly view of money in and out, split between business and personal.
- Receipts matched to the payments that settled them, with suggestions you accept or undo.
- An Excel workbook for one tax year, grouped by iTax section, with formulas protected against spreadsheet injection.
- An assistant that answers questions about your own records on the web, in the phone app and in Telegram. Its figures are checked against your data before you see them, and any change it suggests waits for your confirmation.
- A landing page, and a web app that installs on a phone and shows a clear page when the connection drops.
- A desktop app, in progress, that keeps an encrypted copy of your records on the computer so you can read and add to them offline.
- A phone app for Android and iOS, built with Expo from one codebase (decisions 0031 and 0038). It keeps an encrypted copy of your records on the phone and works offline on the same sync engine as the desktop (decisions 0032 and 0035). Messages pasted in, receipt photos from the camera and messages shared from the Messages app are saved on the phone first, and each one says whether it is saved there, on its way, or confirmed by the server (decision 0036). Payments under Needs a look can be confirmed offline, and records can be searched offline.
- Running on free hosting, so the cost of trying it is nothing.

## How a receipt becomes a ledger entry

Every piece of evidence goes through four steps:

1. **Detect** what it is: an M-Pesa message, a statement, a receipt photo, a withholding certificate, a payslip or free text.
2. **Extract** the date, amount, counterparty, reference and any tax. Known formats are parsed with rules, which are free, instant and give the same answer every time. OCR and a language model are only used when rules can't cope.
3. **Classify** the purpose and category: your own past choices first, then rules, then a model.
4. **Verify** the result: valid fields, totals that add up, a plausible date, no duplicate M-Pesa code, and enough confidence. A failed model extraction gets one retry with the problems as feedback. Anything still failing goes to review.

Each run has a budget for attempts, tokens and cost, and records every step with its timing and model usage. Any entry can be traced back to exactly how it was produced.

Accuracy is measured, not assumed. [`evals/`](evals/) holds invented M-Pesa messages, certificates, receipt photos and assistant conversations with the answers they should produce. CI fails if extraction, classification or verifier accuracy drops, or if the assistant ever leaks another person's figures, follows an instruction planted in a payment description, or quotes a number it cannot ground in your records. [`evals/README.md`](evals/README.md) explains each score.

## Engineering decisions

The interesting constraints are cost, trust and connectivity. A few choices that follow from them:

- Ports and adapters, organised by feature. Each module (accounts, evidence, pipeline, ledger, exports, telegram, agent) keeps its business rules apart from the database, storage, model and OCR code that serve them. Import rules between modules are enforced in CI with import-linter. Swapping a provider is one adapter and one line in `composition.py`.
- Models are configuration. A catalogue lists the models the app knows, and a chain in settings says which to try in order. A rate limit, outage, timeout, oversized input or malformed answer moves to the next model. Gemini, Amazon Bedrock, Ollama and any OpenAI-compatible provider are supported, and adding a model of those kinds needs no code (decision 0021).
- Data rules enforced by the app, not by memory. Free model tiers and local models are for invented data only. In production the API refuses to start with a model until it is explicitly marked safe for real data, and it only calls a model for people who accepted the current provider notice (decisions 0012 and 0026).
- Evidence encrypted before it leaves the API. Each file is sealed with AES-256-GCM, bound to its object name, and tagged with the key that sealed it, so keys can be rotated without re-encrypting the archive.
- One database, until it hurts. Jobs run from a Postgres queue with `SKIP LOCKED` instead of a separate broker. On free hosting the job loop runs inside the API process, and a dedicated worker takes over when there is money for one (decision 0019).
- Offline without data loss. The desktop app queues changes with idempotency keys, follows a change feed from the server, and shows a real conflict to the person instead of silently picking a winner.
- The contract is tested. The API's OpenAPI document is committed, a test fails when the code drifts from it, and the web app's types are generated from it. Another test keeps the local and production settings files in step with the code.

Each of these has a short decision record in [`docs/adr/`](docs/adr/) with the options that lost and why. The product thinking lives in [`docs/design/`](docs/design/), and notes on Kenyan tax, M-Pesa formats and withholding certificates in [`docs/domain/`](docs/domain/).

## Stack

| Part | Tools |
| --- | --- |
| API and worker | Python 3.12, FastAPI, Pydantic, SQLAlchemy, Alembic, uv |
| Web app | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui with Base UI; GSAP and Lenis on the landing page only |
| Desktop app | Electron, React with Vite, SQLite encrypted with SQLCipher, keys in the system keychain |
| Phone app | Expo with Expo Router, React Native, NativeWind with the web app's tokens, SQLite encrypted with SQLCipher (`expo-sqlite`), keys and the session in the Android Keystore or iOS Keychain, the system camera and Share menu |
| Shared app code | `@jalada/sync`, plain TypeScript with no dependencies, linked into each app with a `file:` dependency |
| Reading evidence | pdfplumber, Tesseract, and a model chain over Gemini, Amazon Bedrock, Ollama or any OpenAI-compatible API |
| Assistant | LangGraph inside one adapter, over the same model chain |
| Storage | PostgreSQL, S3-compatible object storage (SeaweedFS locally), evidence encrypted with AES-GCM |
| Tests | pytest, Vitest, Jest, Testing Library, Playwright, axe, Maestro |
| Quality | ruff, mypy (strict), import-linter, ESLint, pip-audit, npm audit, gitleaks |
| Monitoring | Sentry for errors, optional OpenTelemetry traces of the assistant (such as Langfuse) |
| Hosting | Render for the API, Netlify for the web app, Neon for Postgres, Cloudflare R2 for evidence, all on free plans |

## Project layout

```
jalada-ai/
├── apps/
│   ├── api/                  FastAPI service, home of the jalada Python package
│   │   ├── src/jalada/
│   │   │   ├── core/         settings, logging, clock, jobs, storage, resilience
│   │   │   ├── shared/       money, dates, errors and HTTP helpers every module uses
│   │   │   ├── modules/      accounts, evidence, pipeline, ledger, exports, telegram, agent, health
│   │   │   │   └── <module>/
│   │   │   │       ├── domain/       business rules, no input or output
│   │   │   │       ├── application/  use cases and the interfaces (ports) they need
│   │   │   │       ├── adapters/     database, storage, model and OCR implementations
│   │   │   │       ├── api/          HTTP routes and schemas
│   │   │   │       ├── module.py     the routes the module adds to the app
│   │   │   │       └── wiring.py     builds the module's use cases
│   │   │   ├── migrations/   Alembic
│   │   │   └── composition.py  wires the modules together
│   │   └── tests/
│   ├── worker/               runs pipeline jobs, reuses the jalada package
│   ├── web/                  Next.js app
│   │   ├── src/
│   │   │   ├── app/          routes: (app) for signed-in pages, (auth) for sign-in and sign-up
│   │   │   ├── features/     one folder per feature: api/, server/, hooks/, components/
│   │   │   └── shared/       components, api client, format, styles and config used everywhere
│   │   ├── tests/            component/, unit/ and support/
│   │   └── e2e/              Playwright journeys
│   ├── desktop/              Electron app that works offline
│   │   ├── src/
│   │   │   ├── main/         the database, sign-in, sync and all network access
│   │   │   ├── preload/      the bridge, the window's only way to the main process
│   │   │   ├── renderer/     the window, a React app
│   │   │   └── shared/       types both sides use
│   │   ├── tests/            unit tests, run inside Electron's own Node
│   │   └── e2e/              starts the built app and checks it
│   └── mobile/               Expo app for Android and iOS
│       ├── src/
│       │   ├── app/          routes only: sign-in, and the four places as tabs
│       │   ├── features/     one folder per feature, as in the web app
│       │   ├── platform/     ports for the phone's features, from secure storage to the Share menu, with Expo adapters
│       │   ├── composition/  builds the services once and hands them to the screens
│       │   └── shared/       config, the API client, formatting and building blocks
│       ├── tests/            unit/ and component/, with fakes in support/
│       └── e2e/              Maestro journeys on the emulator
├── packages/
│   └── sync/                 offline changes, change feed and conflicts, shared by the desktop and phone apps
├── evals/                    invented fixtures and the pipeline, photo and assistant scoring scripts
├── infra/                    docker compose
├── docs/
│   ├── adr/                  decision records
│   ├── design/               design documents
│   ├── domain/               notes on Kenyan tax and M-Pesa
│   └── privacy/              where personal data goes outside Kenya
├── .github/                  CI workflows and Dependabot
├── AGENTS.md                 conventions for working in this repo
├── Makefile                  common commands
├── render.yaml               the API on Render
├── netlify.toml              the web app on Netlify
└── pyproject.toml            Python workspace and tool settings
```

## Beyond the free tier

Free hosting is the right place to find out whether people want this. It is not where a financial product should stay, so the code is built to move.

Every outside service sits behind a port, every setting comes from the environment, and everything runs in Docker. The AWS adapters are already built (decision 0033), so moving there is configuration, not a rewrite:

| Service | Today | On AWS |
| --- | --- | --- |
| Database | Neon Postgres | RDS or Aurora Postgres, no code change |
| Evidence files | Cloudflare R2 through the S3 API, with an access key | S3, using the task's own role, with no key in settings |
| Evidence keys | encryption keys in an environment variable | data keys wrapped by KMS, unwrapped once at start-up, every use in CloudTrail |
| Language models | Gemini and OpenAI-compatible APIs | Amazon Bedrock through the Converse API, in the same fallback chain |
| API and worker | Render | the same Docker images on ECS Fargate or App Runner, with the worker as its own service |
| Secrets | host settings | Secrets Manager, injected as environment variables |

On AWS the app needs no long-lived secret for storage, evidence keys or models. Revoking the role's access to the KMS key locks every stored receipt.

AWS is the right destination for an AI product that holds financial records. KMS keeps the keys that protect evidence out of the app's settings, Bedrock offers models from several vendors under terms that exclude training on customer data, the audit and compliance tooling is mature, and the Cape Town region is the closest major region to Kenya. GCP and Azure would follow the same route: their key services behind the same key source port, and Vertex AI or Azure OpenAI as model providers.

## Running it

You need [Docker](https://www.docker.com/), [uv](https://docs.astral.sh/uv/) and Node 24.

Start everything:

```bash
make up
```

The API is on http://localhost:8000 (docs at `/docs`) and the web app is on http://localhost:3000. Postgres is on port 5433 and S3 storage on port 8333. Stop it with `make down`.

Settings come from environment variables prefixed with `JALADA_`. `.env.example` lists every one with its local value; copy it and edit:

```bash
cp .env.example .env
```

### Reading photos and unfamiliar messages

Fixed formats (M-Pesa messages, withholding certificates) are read with rules. Photos go through Tesseract first. When neither works, a language model reads the evidence, if one is set up. Without one, that evidence simply waits for review.

Models are chosen in settings, not code (decision 0021). `JALADA_MODEL_CHAIN` lists models from the catalogue in `apps/api/src/jalada/modules/pipeline/adapters/models/catalogue.toml`, in the order to try them; if one fails (rate limit, outage, timeout, an answer that does not match, input too large), the next takes over. `JALADA_MODEL_PROVIDERS` holds each provider's key and address as JSON. Gemini, Amazon Bedrock, Ollama and any OpenAI-compatible provider (OpenAI, OpenRouter, Groq and others) are supported; a new model of those kinds is a catalogue entry or a `JALADA_EXTRA_MODELS` entry, with no code.

For Gemini, in `.env`:

```bash
JALADA_MODEL_CHAIN=gemini-3.5-flash-lite,gemini-3.1-flash-lite
JALADA_MODEL_PROVIDERS='{"gemini": {"api_key": "your-key"}}'
```

To use a local model, install [Ollama](https://ollama.com) on your computer and run `ollama pull qwen2.5vl:3b` (about 3 GB). It runs outside Docker because on a Mac only the native app can use the graphics chip. Add `ollama-qwen2.5vl` to `JALADA_MODEL_CHAIN` and an `ollama` entry to `JALADA_MODEL_PROVIDERS`: `{"ollama": {"base_url": "http://host.docker.internal:11434"}}` when the API runs in compose (`make up`), or `http://localhost:11434` when it runs with `uv run`. Local models never run in production.

Free tiers and local models are only for invented data. In production the app refuses to start with a model until `JALADA_MODEL_ALLOWED_FOR_REAL_DATA=true`, which should only be set when every model in the chain is on terms that exclude training on what it is sent.

### Deploying

The API is described for Render in [`render.yaml`](render.yaml), and the web app for Netlify in [`netlify.toml`](netlify.toml). Every production setting, and what it is for, is listed in [`.env.production.example`](.env.production.example), in the same order as the local [`.env.example`](.env.example). Real values live only in the hosts' settings.

The API answers two health checks, neither needing a session. `/health` only says the process is up, and is what Render polls. `/health/ready` also checks that the database and the evidence bucket answer, returning 503 and the name of whatever failed; point uptime monitors at it. Both report the running version.

### Telegram bot

People can send receipts, PDFs and forwarded M-Pesa messages to a Telegram bot instead of the web app.

1. Create a bot with [@BotFather](https://t.me/BotFather) and copy its token.
2. Put `JALADA_TELEGRAM_BOT_TOKEN` and `JALADA_TELEGRAM_BOT_USERNAME` (without the @) in `.env`.
3. Run `make up-telegram`. Locally the bot reads messages by polling, so no public address is needed.
4. In the app, tap Link Telegram and open the link it gives you.

Once deployed, Telegram should call the app instead. Render generates `JALADA_TELEGRAM_WEBHOOK_SECRET` from `render.yaml`. Run `jalada-telegram set-webhook` once, from your own computer, with that secret, the bot token and the production `JALADA_PUBLIC_URL` set for the command. Run it again after upgrading, so the webhook also receives button taps.

With the assistant on, a message that ends with "?" or starts with `/ask` is a question rather than evidence. The worker answers it in the chat, and any change the assistant suggests comes with Confirm and Not now buttons. Every other message, typed cash notes included, is still kept as evidence.

### Google sign-in

Google sign-in is off until you give it credentials:

1. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), create an OAuth client ID of type "Web application".
2. Add `http://localhost:3000/v1/auth/google/callback` as an authorised redirect URI.
3. Put the client ID and secret in `.env` as `JALADA_GOOGLE_CLIENT_ID` and `JALADA_GOOGLE_CLIENT_SECRET`, then run `make up` again.

`make up` also creates the database tables and the storage bucket.

### Without Docker

Start only the database, apply migrations, then run each app:

```bash
cp .env.example .env
make migrate
```

```bash
uv run --env-file .env uvicorn jalada.composition:build_api --factory --reload
```

```bash
uv run --env-file .env jalada-worker
```

```bash
cd apps/web && npm install && npm run dev
```

The assistant is off unless the API has `JALADA_AGENT_ENABLED=true` and a `JALADA_MODEL_CHAIN`, and the Ask tab only shows when the web app starts with `ASSISTANT=on`. The phone app shows Ask whenever the API answers for the assistant, and asks for agreement to reading with AI first, as the web app does. The web app does not read the root `.env`, so pass it when starting:

```bash
cd apps/web && ASSISTANT=on npm run dev
```

The service worker that makes the web app installable and shows the offline page only runs in production builds (`make up`, or `npm run build && npm start`), so development reloads are never served stale code.

### Desktop app

The desktop app talks to an API and opens the web app in your browser to sign in. Run from source, it uses the local stack, so start that first (`make up`); packaged builds use the live service. It does not read `.env`; `JALADA_API_URL` and `JALADA_WEB_URL` point it elsewhere.

```bash
cd apps/desktop && npm install && npm start
```

Choose Sign in, then Allow in the browser. The browser tries to open the app with a `jalada://` link; if it does not, the page shows the link to copy into the app, which waits up to five minutes and can be cancelled.

Installing rebuilds the encrypted SQLite driver for Electron. Each person's records are kept in the app's data folder, encrypted with a key held by the system keychain; on Linux this needs a keyring such as GNOME Keyring, and without one nothing is kept. Signing out deletes them.

What leaves the computer: requests to the API, over HTTPS, and nothing else. The window cannot reach the network at all, and the app's own code reaches only the API's exact address; anything else is refused before it is sent and logged by site only (decision 0030). The browser is opened only for pages of the web app, such as sign-in.

### Phone app

The phone app talks to the API directly and signs in through the web app in the browser, like the desktop app. Run from source, it uses the local stack, so start that first (`make up`): the Android emulator reaches your computer at `10.0.2.2`, and the iOS Simulator at `localhost`. Plain HTTP is allowed only to those addresses, so a real phone cannot use the local stack; point it at the live service instead (below). Release builds use the live service, and only over HTTPS.

The full app needs a development build, because Expo Go has no SQLCipher and no Share menu target. Building one on your computer needs Java 17 and the Android SDK; the first build downloads Gradle and its packages, which takes a while:

```bash
cd apps/mobile && npm install && npx expo run:android
```

This installs the app on the running emulator and loads it from your computer, so changes show straight away. Without Java, Expo's build service can make the same development build (see Builds below): install the APK it gives on the emulator, start the local stack and `npx expo start`, then open Jalada AI on the emulator.

For a quick look without building, `npm run android` opens the app in Expo Go on the emulator, and `npm run ios` in the iOS Simulator. There it works online only and says it is not keeping records on the phone. Expo Go also cannot receive the app's own `jalada://` link, so after you choose Allow in the browser, copy the link the page shows and paste it into the app.

On your own phone, install Expo Go from Google Play or the App Store, start the app pointed at the live service, and scan the QR code it shows (with the Camera app on an iPhone, or from Expo Go on Android). The phone loads the app's code from your computer, so both must be on the same Wi-Fi; your records come from the live service, so sign in with your own account there:

```bash
cd apps/mobile && EXPO_PUBLIC_API_URL=https://jalada-api.onrender.com EXPO_PUBLIC_WEB_URL=https://jalada-ai.netlify.app npx expo start
```

Records on the phone are kept in one SQLCipher database per account, with a random key in the Android Keystore; signing out deletes both, along with any photos still waiting to be sent (decision 0035). What leaves the phone: requests to the API, and the web app's sign-in page in the browser.

The main journeys run with [Maestro](https://maestro.mobile.dev) on the emulator, against the local stack and a development build. Make a test account on the local web app first, with an invented email, then:

```bash
cd apps/mobile && npm run e2e -- -e JALADA_EMAIL=you@example.test -e JALADA_PASSWORD=your-test-password
```

#### Builds

Builds are made by Expo's build service from the profiles in `apps/mobile/eas.json` (decisions 0034, 0037 and 0038). Expo keeps the Android signing key and the iOS certificates, and raises the build number of each production build.

| Profile | Android | iOS | Apple account |
| --- | --- | --- | --- |
| `development` | debug APK that loads the app from your computer | app for the iOS Simulator that loads the app from your Mac | no |
| `development-device` | as `development` | development app for registered iPhones | yes |
| `preview` | APK to install directly on any Android phone | release app for the iOS Simulator | no |
| `production` | App Bundle for Google Play | build for the App Store and TestFlight | yes |

Setting it up once, with an Expo account (`init` writes the project id and owner into `app.json`; they are not secret, and are committed):

```bash
cd apps/mobile && npm run eas -- login && npm run eas -- init
```

The first Android build is made by hand, so Expo can create the signing key; answer yes when asked to generate a keystore:

```bash
cd apps/mobile && npm run eas -- build --platform android --profile development
```

The first iOS build for iPhones (`development-device` or `production`) is also made by hand, once you are in the Apple Developer Program, so Expo can create the certificate and profile with your Apple sign-in. Register each test iPhone first with `npm run eas -- device:create`. Builds for the Simulator need none of this.

For CI, make an access token on expo.dev and add it to the repository's Actions secrets as `EXPO_TOKEN`. The Mobile build workflow then makes preview builds for Android and iOS each time the phone app's checks pass on `main`, and any profile and platform on demand from the Actions tab. It builds nothing on pull requests, and nothing at all until the secret is there. Each build's page on expo.dev has the download.

To try a development build: install it (drag the APK onto the Android emulator, or the unpacked `.app` onto the iOS Simulator, which comes with Xcode), start the local stack and `npx expo start` in `apps/mobile`, then open Jalada AI. Release builds (`preview` and `production`) use the live service, so they can sign in only once the web app's `/phone/sign-in` page is live.

The Share menu works on Android only for now; on iOS it needs a share extension and the Apple Developer Program (decision 0038).

## Checks

```bash
make check
```

This runs ruff, mypy, the import rules between modules (import-linter), the API and worker tests, the pipeline and assistant evaluations, ESLint, the TypeScript check and the tests for the web and phone apps, the same as CI. `make test-integration` runs the database tests against Postgres in Docker. `make format` fixes formatting.

The API's contract lives in `apps/api/openapi.json`, and a test fails when the code no longer matches it. After changing the API on purpose, `make openapi` rewrites it and regenerates the web app's types in `apps/web/src/shared/api/api-types.ts`; CI fails if those are stale.

`make e2e` runs the main journey in a browser with Playwright: sign up, paste an M-Pesa message, wait for the worker to read it, confirm it, find it in the ledger, download the year's workbook and delete the account. It also opens every page in the light and dark themes and checks it with axe against WCAG 2.2 AA, and checks that every link, button and field is at least 44px for a thumb. It builds a separate copy of the whole stack under its own Docker project, so your local data is untouched, and removes it afterwards. Stop your own stack first (`make down`), because both use the same ports. Running it several times within a minute trips the sign-in rate limit. CI runs the same journey on every pull request.

The desktop app has its own checks, also run in CI. The tests run inside Electron's own Node, so the native database driver is built once, for Electron, and the end-to-end test starts the built app with a fresh data folder:

```bash
cd apps/desktop && npm run typecheck && npm test
```

```bash
cd apps/desktop && npm run build && npm run e2e
```

The phone app's checks, also run in CI, include a check that its API types match `apps/api/openapi.json`:

```bash
cd apps/mobile && npm run lint && npm run typecheck && npm test && npm run audit
```

CI also scans every pull request for committed secrets with gitleaks, reviews any new dependency, and audits the Python and npm packages the apps ship with each week.

After changing a table in a module's `adapters/tables.py`, generate a migration with `make migration name="what changed"`.

## Design

The web app is built for small Android phones first: large text, tap targets of at least 44px, and light pages. It uses the Onest font and a black, pumpkin, ivory and flax palette, with a dark theme that follows the phone's setting. Every page is checked in both themes against WCAG 2.2 AA.
