import { LedgerSync } from "@jalada/sync";

import { PhoneAuth } from "@/features/auth/phone-auth";
import { SessionStore } from "@/features/auth/session-store";
import { LedgerEvents } from "@/features/ledger/ledger-events";
import { PhoneRecords } from "@/features/ledger/phone-records";
import type {
  Crypto,
  EncryptedDatabases,
  Fetch,
  FileVault,
  PhotoPicker,
  SecureStorage,
  ShareInbox,
  SignInBrowser,
} from "@/platform/ports";
import { apiClient, apiFetch, type ApiClient } from "@/shared/api/api-client";
import type { AppConfig } from "@/shared/config/config";

/** Everything the screens use, built once in one place (the composition root). */
export type Services = {
  config: AppConfig;
  auth: PhoneAuth;
  api: ApiClient;
  records: PhoneRecords;
  ledger: LedgerSync;
  ledgerEvents: LedgerEvents;
  photos: PhotoPicker;
  files: FileVault;
  share: ShareInbox;
};

export type Platform = {
  storage: SecureStorage;
  browser: SignInBrowser;
  crypto: Crypto;
  fetch: Fetch;
  databases: EncryptedDatabases;
  photos: PhotoPicker;
  files: FileVault;
  share: ShareInbox;
};

export function buildServices(config: AppConfig, platform: Platform): Services {
  const auth = new PhoneAuth({
    ...config,
    sessions: new SessionStore(platform.storage),
    browser: platform.browser,
    crypto: platform.crypto,
    fetch: platform.fetch,
  });
  const api = apiClient(config.apiOrigin, platform.fetch, () => auth.token());
  const records = new PhoneRecords(platform);
  const ledgerEvents = new LedgerEvents();
  // The same sync as the desktop app (decision 0032), over the phone's own database.
  const ledger = new LedgerSync({
    apiOrigin: config.apiOrigin,
    store: records,
    fetch: apiFetch(config.apiOrigin, platform.fetch),
    token: () => auth.token(),
    sessionEnded: () => ledgerEvents.emit({ type: "session-ended" }),
    changed: (status) => ledgerEvents.emit({ type: "status", status }),
    changesChanged: () => ledgerEvents.emit({ type: "changes" }),
    newId: () => platform.crypto.uuid(),
    failed: (message) => ledgerEvents.emit({ type: "failed", message }),
    readFile: (uri) => platform.files.read(uri),
  });
  return {
    config,
    auth,
    api,
    records,
    ledger,
    ledgerEvents,
    photos: platform.photos,
    files: platform.files,
    share: platform.share,
  };
}
