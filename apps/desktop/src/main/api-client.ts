import { net } from "electron";

import type { DesktopConfig } from "./config";
import { onlyTo, type Fetch } from "./outbound";

/**
 * The only way the main process talks to a server: Electron's network stack, so the
 * session's request filter applies too, behind a check that the address is the API's.
 */
export function apiClient({ apiOrigin }: DesktopConfig): Fetch {
  return onlyTo(apiOrigin, (url, init) => net.fetch(url, init));
}
