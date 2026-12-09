import type { Fetch } from "@/platform/ports";

/** The API refused the session: it ended or was signed out somewhere else. */
export class SessionEnded extends Error {}

/** The API could not be reached, or answered with an error. */
export class ApiFailed extends Error {
  constructor(readonly status: number | null) {
    super(
      status === null
        ? "The server could not be reached."
        : `The server said ${status}.`,
    );
  }
}

/**
 * `fetch` for code that builds whole addresses, such as the shared sync: anything not on the
 * API's origin is refused before it is sent (decision 0030).
 */
export function apiFetch(apiOrigin: string, fetch: Fetch): Fetch {
  return (url, init) =>
    url.startsWith(`${apiOrigin}/`)
      ? fetch(url, init)
      : Promise.reject(new Error("Only the API can be reached."));
}

export type ApiClient = {
  /** GET a path of the API as the signed-in person, and read the JSON it returns. */
  get<T>(path: string): Promise<T>;
  /** Any request to a path of the API, as the signed-in person. */
  send(path: string, init?: RequestInit): Promise<Response>;
};

/**
 * The app's only way onto the network (decision 0031, as 0030 for the desktop). It takes a
 * path, never an address, so a request can only ever reach the configured API, and it adds
 * the session as a bearer token, which is never kept in a cookie.
 */
export function apiClient(
  apiOrigin: string,
  fetch: Fetch,
  token: () => string | null,
): ApiClient {
  async function send(path: string, init: RequestInit = {}): Promise<Response> {
    if (!path.startsWith("/") || path.startsWith("//")) {
      throw new Error("The API client only takes paths on the API.");
    }
    const headers = new Headers(init.headers);
    const session = token();
    if (session) headers.set("Authorization", `Bearer ${session}`);
    try {
      return await fetch(`${apiOrigin}${path}`, { ...init, headers });
    } catch {
      throw new ApiFailed(null);
    }
  }

  return {
    send,
    async get<T>(path: string): Promise<T> {
      const response = await send(path);
      if (response.status === 401) throw new SessionEnded();
      if (!response.ok) throw new ApiFailed(response.status);
      return (await response.json()) as T;
    },
  };
}
