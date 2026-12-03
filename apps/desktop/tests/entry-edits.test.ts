import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import type { ServerEntry } from "../src/main/store/entries";
import type { KeyProtector } from "../src/main/store/key";
import { LocalStore } from "../src/main/store/local-store";
import { LedgerSync } from "../src/main/sync/ledger-sync";

const keychain: KeyProtector = {
  isSecure: () => true,
  seal: (secret) => Buffer.from([...secret].reverse().join("")),
  open: (sealed) => [...sealed.toString()].reverse().join(""),
};
const API = "https://api.jalada.example";
const NOW = new Date("2026-11-20T09:00:00Z");
const ENTRY_ID = "0b9a3c1e-2f4d-4e6a-8b1c-3d5e7f9a1b2c";
type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const CATEGORIES = [
  {
    slug: "groceries",
    name: "Food and groceries",
    direction: "out",
    purpose: "personal",
  },
  {
    slug: "transport",
    name: "Transport",
    direction: "out",
    purpose: "personal",
  },
  { slug: "salary", name: "Salary", direction: "in", purpose: "personal" },
];

// An invented entry, as the server sends it.
function serverEntry(changes: Partial<ServerEntry> = {}): ServerEntry {
  return {
    id: ENTRY_ID,
    kind: "transaction",
    status: "confirmed",
    occurred_on: "2026-11-12",
    direction: "out",
    amount_cents: 450_00,
    counterparty: "Sample matatu",
    category: "groceries",
    category_name: "Food and groceries",
    purpose: "personal",
    mpesa_code: null,
    version: 3,
    ...changes,
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

/** A server holding one entry; `edit` answers the PATCH. */
function server(edit: (body: Record<string, unknown>) => Response) {
  let fed = false;
  return vi.fn<Fetch>(async (url, init) => {
    const path = new URL(url).pathname;
    if (path === "/v1/categories") return json(CATEGORIES);
    if (path === "/v1/sync/entries") {
      const changes = fed
        ? []
        : [{ id: ENTRY_ID, version: 3, entry: serverEntry() }];
      fed = true;
      return json({ changes, next: "p", more: false });
    }
    return edit(JSON.parse(String(init.body)) as Record<string, unknown>);
  });
}

const folders: string[] = [];
afterEach(() => {
  for (const made of folders.splice(0))
    rmSync(made, { recursive: true, force: true });
});

async function signedIn(fetch: ReturnType<typeof server>) {
  const folder = mkdtempSync(join(tmpdir(), "jalada-edits-"));
  folders.push(folder);
  let online = true;
  const ledger = new LedgerSync({
    apiOrigin: API,
    store: new LocalStore(folder, keychain),
    fetch: (url, init) =>
      online ? fetch(url, init) : Promise.reject(new TypeError("offline")),
    token: () => "t",
    sessionEnded: vi.fn(),
    changed: vi.fn(),
    changesChanged: vi.fn(),
    newId: randomUUID,
    failed: vi.fn(),
    now: () => NOW,
  });
  ledger.switchTo({ id: randomUUID(), email: "a@example.com", name: "A" });
  await vi.waitFor(() => expect(ledger.categories()).toHaveLength(3));
  return {
    ledger,
    goOffline: () => (online = false),
    goOnline: () => (online = true),
    settle: () =>
      vi.waitFor(() => expect(ledger.status().updating).toBe(false)),
  };
}

const shown = (ledger: LedgerSync) => ledger.list(10, 0)[0]!;
const patches = (fetch: ReturnType<typeof server>) =>
  fetch.mock.calls.filter(([, init]) => init.method === "PATCH");

describe("changing an entry's category on this computer", () => {
  it("shows at once offline, then goes with the version it was made from", async () => {
    const fetch = server((body) =>
      json(
        serverEntry({
          category: body.category as string,
          category_name: "Transport",
          version: 4,
        }),
      ),
    );
    const { ledger, goOffline, goOnline, settle } = await signedIn(fetch);
    goOffline();

    expect(ledger.editCategory(ENTRY_ID, "transport")).toBe(true);
    await settle();
    expect(shown(ledger)).toMatchObject({
      categoryName: "Transport",
      pending: true,
    });

    goOnline();
    await ledger.pull();

    const [[url, init]] = patches(fetch) as [[string, RequestInit]];
    expect(url).toBe(`${API}/v1/entries/${ENTRY_ID}`);
    expect(JSON.parse(String(init.body))).toEqual({
      category: "transport",
      version: 3,
    });
    expect(shown(ledger)).toMatchObject({
      categoryName: "Transport",
      pending: false,
    });
    expect(ledger.changes()[0]).toMatchObject({
      state: "confirmed",
      choice: null,
    });
    ledger.switchTo(null);
  });

  it("bases a second edit made offline on the first", async () => {
    const fetch = server((body) =>
      json(
        serverEntry({
          category: body.category as string,
          version: (body.version as number) + 1,
        }),
      ),
    );
    const { ledger, goOffline, goOnline } = await signedIn(fetch);
    goOffline();
    ledger.editCategory(ENTRY_ID, "transport");

    expect(ledger.editCategory(ENTRY_ID, "transport")).toBe(false);
    expect(ledger.editCategory(ENTRY_ID, "groceries")).toBe(true);
    goOnline();
    await ledger.pull();

    await vi.waitFor(() =>
      expect(ledger.changes().map((c) => c.state)).toEqual([
        "confirmed",
        "confirmed",
      ]),
    );

    const sent = patches(fetch).map(([, init]) =>
      JSON.parse(String(init.body)),
    );
    expect(sent).toEqual([
      { category: "transport", version: 3 },
      { category: "groceries", version: 4 },
    ]);
    expect(ledger.changes().map((c) => c.state)).toEqual([
      "confirmed",
      "confirmed",
    ]);
    ledger.switchTo(null);
  });

  it("refuses a category that does not fit, or one it already has", async () => {
    const { ledger } = await signedIn(server(() => json({})));

    expect(ledger.editCategory(ENTRY_ID, "salary")).toBe(false);
    expect(ledger.editCategory(ENTRY_ID, "groceries")).toBe(false);
    expect(ledger.editCategory(ENTRY_ID, "made_up")).toBe(false);
    expect(ledger.editCategory("not-an-entry", "transport")).toBe(false);
    ledger.switchTo(null);
  });
});

describe("an edit made from an older copy", () => {
  const changedElsewhere = () =>
    json(
      {
        error: { code: "changed_elsewhere", message: "This entry changed." },
        current: serverEntry({
          category: "salary",
          category_name: "Lunch out",
          version: 5,
        }),
      },
      409,
    );

  async function conflicted(fetch: ReturnType<typeof server>) {
    const made = await signedIn(fetch);
    made.ledger.editCategory(ENTRY_ID, "transport");
    await vi.waitFor(() =>
      expect(made.ledger.changes()[0]?.state).toBe("needs_attention"),
    );
    return made;
  }

  it("shows both sides and the server's copy in the ledger", async () => {
    const { ledger } = await conflicted(server(changedElsewhere));

    expect(ledger.changes()[0]!.choice).toEqual({
      mine: "Transport",
      theirs: "Lunch out",
    });
    expect(shown(ledger)).toMatchObject({
      categoryName: "Lunch out",
      pending: false,
    });
    // Sending the same again would only be refused again.
    expect(ledger.tryAgain(ledger.changes()[0]!.id)).toBe(false);
    ledger.switchTo(null);
  });

  it("keep mine sends it again, made from the server's copy", async () => {
    let answer = changedElsewhere;
    const fetch = server(() => answer());
    const { ledger, settle } = await conflicted(fetch);
    answer = () =>
      json(
        serverEntry({
          category: "transport",
          category_name: "Transport",
          version: 6,
        }),
      );

    expect(ledger.keepMine(ledger.changes()[0]!.id)).toBe(true);
    await settle();
    await vi.waitFor(() =>
      expect(ledger.changes()[0]?.state).toBe("confirmed"),
    );

    const [first, last] = patches(fetch).slice(-2);
    const key = (call: typeof last) =>
      (call![1].headers as Record<string, string>)["Idempotency-Key"];
    // A new request after the refusal, so the server does not repeat its old answer.
    expect(key(last)).not.toBe(key(first));
    expect(JSON.parse(String(last![1].body))).toEqual({
      category: "transport",
      version: 5,
    });
    expect(shown(ledger).categoryName).toBe("Transport");
    ledger.switchTo(null);
  });

  it("keep theirs drops the edit and keeps the server's copy", async () => {
    const { ledger } = await conflicted(server(changedElsewhere));

    expect(ledger.keepTheirs(ledger.changes()[0]!.id)).toBe(true);

    expect(ledger.changes()).toEqual([]);
    expect(shown(ledger).categoryName).toBe("Lunch out");
    ledger.switchTo(null);
  });
});
