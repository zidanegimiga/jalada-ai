import { createHash, randomBytes, randomUUID } from "node:crypto";

import { buildServices, type Services } from "@/composition/services";
import { NodeDatabases } from "./node-databases";
import type {
  Crypto,
  Fetch,
  SecureStorage,
  SignInBrowser,
} from "@/platform/ports";

export const CONFIG = {
  apiOrigin: "https://api.test",
  webOrigin: "https://web.test",
};

export class MemoryStorage implements SecureStorage {
  readonly values = new Map<string, string>();
  async get(key: string) {
    return this.values.get(key) ?? null;
  }
  async set(key: string, value: string) {
    this.values.set(key, value);
  }
  async remove(key: string) {
    this.values.delete(key);
  }
}

export const nodeCrypto: Crypto = {
  randomBytes: (count) => new Uint8Array(randomBytes(count)),
  uuid: () => randomUUID(),
  sha256: async (text) =>
    new Uint8Array(createHash("sha256").update(text).digest()),
};

/** A browser that records the page it was sent to and answers with `reply(page)`. */
export class FakeBrowser implements SignInBrowser {
  pages: string[] = [];
  constructor(public reply: (page: string) => string | null = () => null) {}
  async open(url: string) {
    this.pages.push(url);
    return this.reply(url);
  }
}

/** A network that answers each path with `routes[path]`, and remembers every request. */
export function fakeFetch(routes: Record<string, () => Response>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetch: Fetch = async (url, init) => {
    calls.push({ url, init });
    const path = url.replace(CONFIG.apiOrigin, "");
    const answer = routes[path] ?? routes[path.split("?")[0] ?? ""];
    if (!answer) throw new TypeError("Network request failed");
    return answer();
  };
  return { fetch, calls };
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** The state value from a sign-in page address, as the web app would send it back. */
export function stateOf(page: string): string {
  return /state=([^&]+)/.exec(page)?.[1] ?? "";
}

export const ACCOUNT = {
  id: "6f1c2b9e-4a7d-4e2b-9c1f-2d3e4f5a6b7c",
  email: "wanjiru@example.test",
  display_name: "Wanjiru Kamau",
};

export function testServices(
  routes: Record<string, () => Response>,
  browser = new FakeBrowser(),
  databases = new NodeDatabases(),
): Services & {
  storage: MemoryStorage;
  databases: NodeDatabases;
  calls: { url: string; init?: RequestInit }[];
} {
  const storage = new MemoryStorage();
  const { fetch, calls } = fakeFetch(routes);
  return {
    ...buildServices(CONFIG, {
      storage,
      browser,
      crypto: nodeCrypto,
      fetch,
      databases,
    }),
    storage,
    databases,
    calls,
  };
}

/** Services already signed in as ACCOUNT, with `routes` for everything else. */
export async function signedInServices(
  routes: Record<string, () => Response>,
  databases = new NodeDatabases(),
) {
  const browser = new FakeBrowser(
    (page) => `jalada://signed-in?code=c&state=${stateOf(page)}`,
  );
  const services = testServices(
    {
      "/v1/auth/device/token": () => json({ token: "t", user: ACCOUNT }),
      ...routes,
    },
    browser,
    databases,
  );
  await services.auth.signIn();
  return services;
}

/** A confirmed entry as the API sends it. Invented, like every name here. */
export function serverEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: "0b8f3c1a-2d4e-4f6a-8b9c-0d1e2f3a4b5c",
    kind: "mpesa",
    status: "confirmed",
    occurred_on: "2026-11-14",
    direction: "out",
    amount_cents: 245000,
    counterparty: "NAIVAS WESTGATE",
    category: "food",
    category_name: "Food",
    purpose: "personal",
    mpesa_code: "SKE3H8Q2LM",
    version: 1,
    ...overrides,
  };
}

/** The change feed with these entries on one page. */
export function feed(...entries: ReturnType<typeof serverEntry>[]) {
  return () =>
    json({
      changes: entries.map((entry) => ({
        id: entry.id,
        version: entry.version,
        entry,
      })),
      next: "p1",
      more: false,
    });
}
