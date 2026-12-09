import {
  apiClient,
  apiFetch,
  ApiFailed,
  SessionEnded,
} from "@/shared/api/api-client";

import { CONFIG, fakeFetch, json } from "../support/fakes";

test("sends the session as a bearer token to the API only", async () => {
  const network = fakeFetch({ "/v1/me": () => json({ id: "u1" }) });
  const api = apiClient(CONFIG.apiOrigin, network.fetch, () => "token");

  expect(await api.get("/v1/me")).toEqual({ id: "u1" });
  const headers = new Headers(network.calls[0]?.init?.headers);
  expect(network.calls[0]?.url).toBe("https://api.test/v1/me");
  expect(headers.get("Authorization")).toBe("Bearer token");
});

test.each(["https://elsewhere.test/v1/me", "//elsewhere.test/v1/me", "v1/me"])(
  "refuses %s, which is not a path on the API",
  async (path) => {
    const network = fakeFetch({});
    const api = apiClient(CONFIG.apiOrigin, network.fetch, () => "token");

    await expect(api.get(path)).rejects.toThrow("only takes paths");
    expect(network.calls).toHaveLength(0);
  },
);

test("a refused session and a failure are told apart", async () => {
  const network = fakeFetch({
    "/v1/me": () => new Response(null, { status: 401 }),
    "/v1/review": () => new Response(null, { status: 503 }),
  });
  const api = apiClient(CONFIG.apiOrigin, network.fetch, () => "token");

  await expect(api.get("/v1/me")).rejects.toBeInstanceOf(SessionEnded);
  await expect(api.get("/v1/review")).rejects.toEqual(new ApiFailed(503));
  await expect(api.get("/v1/offline")).rejects.toEqual(new ApiFailed(null));
});

test("the fetch for the sync reaches the API and nothing else", async () => {
  const network = fakeFetch({ "/v1/sync/entries": () => json({}) });
  const fetch = apiFetch(CONFIG.apiOrigin, network.fetch);

  await fetch("https://api.test/v1/sync/entries");
  await expect(fetch("https://api.test.elsewhere.test/v1")).rejects.toThrow(
    "Only the API",
  );
  expect(network.calls).toHaveLength(1);
});
