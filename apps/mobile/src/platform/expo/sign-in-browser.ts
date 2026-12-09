import * as WebBrowser from "expo-web-browser";

import type { SignInBrowser } from "../ports";

/**
 * expo-web-browser's auth session: Chrome Custom Tabs on Android, ASWebAuthenticationSession
 * on iOS. Both share the browser's own sign-in, so passkeys and Google work as on the web.
 */
export const expoSignInBrowser: SignInBrowser = {
  async open(url, returnTo) {
    const result = await WebBrowser.openAuthSessionAsync(url, returnTo);
    return result.type === "success" ? result.url : null;
  },
};
