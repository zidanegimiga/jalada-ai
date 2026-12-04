/**
 * What the main process may send over the network (decision 0029). The page cannot reach
 * the network at all; the main process reaches the API and nothing else. These are plain
 * functions so they can be tested without starting Electron; `api-client.ts` wires them in.
 */

export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** A request the app refused to make. Its message names only the site, never the address. */
export class BlockedRequest extends Error {}

/** The site an address is for, never its path or query, which may carry data. */
export function siteOf(address: string): string {
  try {
    return new URL(address).origin;
  } catch {
    return "an address that could not be read";
  }
}

/** Only the API itself, by exact origin: no other host, port or scheme. */
export function isApiAddress(address: string, apiOrigin: string): boolean {
  try {
    const url = new URL(address);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      url.origin === apiOrigin
    );
  } catch {
    return false;
  }
}

/**
 * A fetch that only ever reaches the API. Anything else is refused before it is sent and
 * reported, so a mistake or a compromised package cannot send records elsewhere quietly.
 */
export function onlyTo(
  apiOrigin: string,
  send: Fetch,
  refused: (site: string) => void = (site) =>
    console.warn(`Blocked a request to ${site}`),
): Fetch {
  return (url, init) => {
    if (isApiAddress(url, apiOrigin)) return send(url, init);
    const site = siteOf(url);
    refused(site);
    return Promise.reject(new BlockedRequest(`Blocked a request to ${site}`));
  };
}

/**
 * Node's own fetch would go around the checks above and Electron's session, so it is
 * switched off in the main process. Code that needs the network is given the API client.
 */
export function closeGlobalFetch(target: { fetch?: unknown }): void {
  target.fetch = () =>
    Promise.reject(
      new BlockedRequest("Use the API client; other requests are not allowed."),
    );
}
