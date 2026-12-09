import * as SecureStore from "expo-secure-store";

import type { SecureStorage } from "../ports";

/** expo-secure-store: the Android Keystore and the iOS Keychain. */
export const expoSecureStorage: SecureStorage = {
  get: (key) => SecureStore.getItemAsync(key),
  set: (key, value) => SecureStore.setItemAsync(key, value),
  remove: (key) => SecureStore.deleteItemAsync(key),
};
