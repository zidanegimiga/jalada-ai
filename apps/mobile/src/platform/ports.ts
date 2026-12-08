/**
 * What the app needs from the phone, as ports (decision 0031). Features depend on these,
 * never on Expo modules, so they can be tested without a phone and a module can be swapped
 * by writing one adapter in platform/expo and changing the composition root.
 */

/** Small secrets, such as the session token, in the Android Keystore or iOS Keychain. */
export type SecureStorage = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
};

/**
 * Opens a page of the web app in the system browser and waits until it sends the person back
 * to `returnTo`. Resolves with the address it came back on, or null when the person closed
 * the browser first.
 */
export type SignInBrowser = {
  open(url: string, returnTo: string): Promise<string | null>;
};

/** Random bytes and hashing, from the phone's own secure sources. */
export type Crypto = {
  randomBytes(count: number): Uint8Array;
  sha256(text: string): Promise<Uint8Array>;
};

/** The network, as `fetch` offers it. Only the API client is given this. */
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
