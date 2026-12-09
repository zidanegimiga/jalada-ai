import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";

import { expoCrypto } from "@/platform/expo/crypto";
import { expoFileVault } from "@/platform/expo/file-vault";
import { expoPhotoPicker } from "@/platform/expo/photo-picker";
import { expoShareInbox } from "@/platform/expo/share-inbox";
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
    Platform.OS,
  );
  return buildServices(config, {
    storage: expoSecureStorage,
    browser: expoSignInBrowser,
    crypto: expoCrypto,
    // Expo's fetch sends raw bytes, such as a photo's multipart body, as they are.
    fetch: (url, init) =>
      init?.body instanceof Uint8Array
        ? (expoFetch(url, init as never) as unknown as Promise<Response>)
        : fetch(url, init),
    databases: sqlcipherDatabases,
    photos: expoPhotoPicker,
    files: expoFileVault(),
    share: expoShareInbox,
  });
}
