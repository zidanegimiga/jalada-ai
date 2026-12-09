import { expoCrypto } from "@/platform/expo/crypto";
import { expoSecureStorage } from "@/platform/expo/secure-storage";
import { expoSignInBrowser } from "@/platform/expo/sign-in-browser";
import { sqlcipherDatabases } from "@/platform/expo/sqlcipher";
import { loadConfig } from "@/shared/config/config";

import { buildServices, type Services } from "./services";

/** The services on a real phone, with Expo's adapters. Tests build their own with fakes. */
export function expoServices(): Services {
  const config = loadConfig(
    {
      EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
      EXPO_PUBLIC_WEB_URL: process.env.EXPO_PUBLIC_WEB_URL,
    },
    __DEV__,
  );
  return buildServices(config, {
    storage: expoSecureStorage,
    browser: expoSignInBrowser,
    crypto: expoCrypto,
    fetch: (url, init) => fetch(url, init),
    databases: sqlcipherDatabases,
  });
}
