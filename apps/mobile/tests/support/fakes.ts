import { createHash, randomBytes } from "node:crypto";

import { buildServices, type Services } from "@/composition/services";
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
    const answer = routes[path];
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
  id: "u1",
  email: "wanjiru@example.test",
  display_name: "Wanjiru Kamau",
};

export function testServices(
  routes: Record<string, () => Response>,
  browser = new FakeBrowser(),
): Services & { storage: MemoryStorage } {
  const storage = new MemoryStorage();
  const { fetch } = fakeFetch(routes);
  return {
    ...buildServices(CONFIG, { storage, browser, crypto: nodeCrypto, fetch }),
    storage,
  };
}
