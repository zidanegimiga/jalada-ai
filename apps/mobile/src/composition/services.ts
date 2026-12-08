import { PhoneAuth } from "@/features/auth/phone-auth";
import { SessionStore } from "@/features/auth/session-store";
import type {
  Crypto,
  Fetch,
  SecureStorage,
  SignInBrowser,
} from "@/platform/ports";
import { apiClient, type ApiClient } from "@/shared/api/api-client";
import type { AppConfig } from "@/shared/config/config";

/** Everything the screens use, built once in one place (the composition root). */
export type Services = { config: AppConfig; auth: PhoneAuth; api: ApiClient };

export type Platform = {
  storage: SecureStorage;
  browser: SignInBrowser;
  crypto: Crypto;
  fetch: Fetch;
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
  return { config, auth, api };
}
