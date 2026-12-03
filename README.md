# Jalada AI

Jalada AI keeps money records for people in Kenya who don't have an accountant.

You send it a receipt photo, a PDF or a forwarded M-Pesa message. It works out what the money was for (business or personal, earned income or support from family, a work cost or a household cost), puts it in a category, keeps the original as evidence and saves it to a ledger. Over the month that ledger shows where your money went. At filing time it gives you the figures grouped the way the KRA iTax return asks for them.

## Why I'm building it

I've been salaried for some time, freelanced for some, had clients deduct withholding tax, and got support from family between jobs. When it came to filing my return, I had to rebuild the whole year from bank and M-Pesa statements and work out which deposits were income and which weren't. Receipts and withholding certificates were spread across email, WhatsApp and paper.

A lot of people are in the same position: mixed income, many small payments, money for the business and for the house going through the same M-Pesa line, and often a small phone with little data. Jalada AI is meant to make keeping records take seconds, and make filing time boring.

A few rules the product sticks to:

- It never decides on its own that something is taxable or deductible. Anything it is unsure about goes to a review queue, and you confirm or correct it with one tap.
- Every ledger entry links back to the original receipt, message or file, and to how it was categorised.
- Financial data is personal data under the Data Protection Act. You can export or delete everything.

## How it will work

Every piece of evidence goes through a short pipeline:

1. **Detect** what it is: an M-Pesa message, a statement, a receipt photo, a withholding certificate, a payslip or free text.
2. **Extract** the date, amount, counterparty, reference and any tax amounts. Fixed formats like M-Pesa messages are parsed with rules. OCR and a language model are only used when rules can't cope.
3. **Classify** the purpose and category, checking your own past choices for that counterparty first.
4. **Verify** the result: valid fields, amounts that add up, a plausible date, no duplicate M-Pesa code, and enough confidence. Anything that fails goes to review.

Each run records its steps, timings and model usage, so any entry can be traced back to its evidence. The scoring script in [`evals/`](evals/) runs the pipeline over invented fixtures and fails CI if accuracy drops.

## Status

Early. You can create an account with email or Google, upload receipts and PDFs, and paste M-Pesa messages. M-Pesa messages and withholding certificates are read with rules, photos with Tesseract, and anything else with a language model when one is set up. Each proposed entry is confirmed or corrected with one tap, and every choice teaches the classifier for next time. Confirmed entries make up the ledger and the monthly view of money in and out, split between business and personal, and can be downloaded as an Excel workbook for one tax year, grouped the way the iTax return asks. Receipts and messages can also be sent through a Telegram bot. You can download everything held about you, originals included, or delete your account and all of it. It is set up to run on free hosting.

Visitors who are not signed in see a landing page that explains the app. The web app can be installed on a phone or computer, and shows a clear page when the connection drops. An assistant answers questions about your own records on the web and in Telegram, once you agree to a language model reading them; nothing goes to a model before that. A desktop app is under way: it signs in through the browser and keeps an encrypted copy of your records on the computer, so they can be read and added to offline.

## Stack

| Part | Tools |
| --- | --- |
| API and worker | Python 3.12, FastAPI, Pydantic, uv |
| Web app | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui with Base UI; GSAP and Lenis on the landing page only |
| Desktop app | Electron, React with Vite, SQLite encrypted with SQLCipher, keys in the system keychain |
| Reading evidence | pdfplumber, Tesseract, Gemini or Ollama behind one interface |
| Assistant | LangGraph inside one adapter, over the same model chain |
| Tests | pytest, Vitest, Testing Library, Playwright |
| Quality | ruff, mypy (strict), ESLint, pip-audit, npm audit, gitleaks |
| Storage | PostgreSQL, S3-compatible object storage (SeaweedFS locally), evidence encrypted with AES-GCM |
| Running it | Docker, docker compose, GitHub Actions |

Every one of these choices has a short decision record in [`docs/adr/`](docs/adr/) explaining what else was considered and why.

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
│   └── desktop/              Electron app that works offline
│       ├── src/
│       │   ├── main/         the database, sign-in, sync and all network access
│       │   ├── preload/      the bridge, the window's only way to the main process
│       │   ├── renderer/     the window, a React app
│       │   └── shared/       types both sides use
│       ├── tests/            unit tests, run inside Electron's own Node
│       └── e2e/              starts the built app and checks it
├── evals/                    invented fixtures and the pipeline scoring script
├── infra/                    docker compose
├── docs/
│   ├── adr/                  decision records
│   ├── design/               design documents
│   └── domain/               notes on Kenyan tax and M-Pesa
├── .github/                  CI workflows and Dependabot
├── AGENTS.md                 conventions for working in this repo
├── Makefile                  common commands
└── pyproject.toml            Python workspace and tool settings
```

The backend follows ports and adapters. Business logic only talks to interfaces, and each outside service (database, storage, model provider) sits behind an adapter, so swapping a provider means writing one adapter and changing one line in `composition.py`.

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

Models are chosen in settings, not code (decision 0021). `JALADA_MODEL_CHAIN` lists models from the catalogue in `apps/api/src/jalada/modules/pipeline/adapters/models/catalogue.toml`, in the order to try them; if one fails (rate limit, outage, timeout, an answer that does not match, input too large), the next takes over. `JALADA_MODEL_PROVIDERS` holds each provider's key and address as JSON. Gemini, Ollama and any OpenAI-compatible provider (OpenAI, OpenRouter, Groq and others) are supported; a new model of those kinds is a catalogue entry or a `JALADA_EXTRA_MODELS` entry, with no code.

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

Once deployed, set `JALADA_TELEGRAM_WEBHOOK_SECRET` to a long random value and run `jalada-telegram set-webhook`, so Telegram calls the app instead. Run it again after upgrading, so the webhook also receives button taps.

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

The assistant is off unless the API has `JALADA_AGENT_ENABLED=true` and a `JALADA_MODEL_CHAIN`, and the Ask tab only shows when the web app starts with `ASSISTANT=on`. The web app does not read the root `.env`, so pass it when starting:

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

## Checks

```bash
make check
```

This runs ruff, mypy, the API and worker tests, ESLint, the TypeScript check and the web tests, the same as CI. `make test-integration` runs the database tests against Postgres in Docker. `make format` fixes formatting.

The API's contract lives in `apps/api/openapi.json`, and a test fails when the code no longer matches it. After changing the API on purpose, `make openapi` rewrites it and regenerates the web app's types in `apps/web/src/shared/api/api-types.ts`; CI fails if those are stale.

`make e2e` runs the main journey in a browser with Playwright: sign up, paste an M-Pesa message, wait for the worker to read it, confirm it, find it in the ledger, download the year's workbook and delete the account. It also opens every page in the light and dark themes and checks it with axe against WCAG 2.2 AA, and checks that every link, button and field is at least 44px for a thumb. It builds a separate copy of the whole stack under its own Docker project, so your local data is untouched, and removes it afterwards. Stop your own stack first (`make down`), because both use the same ports. Running it several times within a minute trips the sign-in rate limit. CI runs the same journey on every pull request.

The desktop app has its own checks, also run in CI. The tests run inside Electron's own Node, so the native database driver is built once, for Electron, and the end-to-end test starts the built app with a fresh data folder:

```bash
cd apps/desktop && npm run typecheck && npm test
```

```bash
cd apps/desktop && npm run build && npm run e2e
```

After changing a table in a module's `adapters/tables.py`, generate a migration with `make migration name="what changed"`.

## Design

The web app is built for small Android phones first: large text, big tap targets and light pages. It uses the Onest font and a black, pumpkin, ivory and flax palette, with a dark theme that follows the phone's setting.

## Test data

All receipts, statements and certificates in this repo are made up. Never commit real financial documents or `.env` files.
