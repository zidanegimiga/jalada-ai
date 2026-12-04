import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  BlockedRequest,
  closeGlobalFetch,
  isApiAddress,
  onlyTo,
  type Fetch,
} from "../src/main/outbound";

const API = "https://api.jalada.example";

describe("what the main process may reach", () => {
  it("is the API, by exact origin", () => {
    expect(isApiAddress(`${API}/v1/sync/entries?after=p1`, API)).toBe(true);
    for (const address of [
      "https://api.jalada.example.evil.example/v1",
      "https://api.jalada.example:8443/v1",
      "http://api.jalada.example/v1",
      "https://jalada.example/v1",
      "file:///etc/passwd",
      "data:text/plain,hello",
      "not an address",
    ]) {
      expect(isApiAddress(address, API), address).toBe(false);
    }
  });

  it("sends requests to the API and refuses the rest before they leave", async () => {
    const send = vi.fn<Fetch>().mockResolvedValue(new Response("{}"));
    const refused = vi.fn();
    const call = onlyTo(API, send, refused);

    await call(`${API}/v1/entries`, {});
    await expect(
      call("https://collector.example/track?account=0712345678", {}),
    ).rejects.toBeInstanceOf(BlockedRequest);

    expect(send).toHaveBeenCalledTimes(1);
    // Only the site is reported, never the path or query, which may carry data.
    expect(refused).toHaveBeenCalledWith("https://collector.example");
  });

  it("switches off Node's own fetch", async () => {
    const target: { fetch?: unknown } = { fetch: vi.fn() };

    closeGlobalFetch(target);

    await expect(
      (target.fetch as () => Promise<unknown>)(),
    ).rejects.toBeInstanceOf(BlockedRequest);
  });
});

/** Every source file of the app, with its path from `src`. */
function sources(folder = join(__dirname, "../src")): [string, string][] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return sources(path);
    if (!/\.tsx?$/.test(name)) return [];
    return [
      [relative(join(__dirname, "../src"), path), readFileSync(path, "utf8")],
    ];
  });
}

describe("the way out to the network", () => {
  const files = sources();

  it("is only the API client", () => {
    const network =
      /\bnet\.(fetch|request)\b|\bglobalThis\.fetch\b|\bwindow\.fetch\b/;
    const users = files
      .filter(([, text]) => network.test(text))
      .map(([p]) => p);

    expect(users).toEqual(["main/api-client.ts"]);
  });

  it("does not use Node's network modules or HTTP packages", () => {
    const modules =
      /from\s+["'](node:)?(http|https|http2|net|tls|dgram|undici|axios|node-fetch|got|ws)["']/;
    const users = files
      .filter(([, text]) => modules.test(text))
      .map(([p]) => p);

    expect(users).toEqual([]);
  });
});
