/** Where the app finds the API and the web app, read once at start-up. */
export type AppConfig = { apiOrigin: string; webOrigin: string };

/** The live service, for release builds. */
const LIVE = {
  api: "https://jalada-api.onrender.com",
  web: "https://jalada-ai.netlify.app",
};
/**
 * The local stack (`make up`) as the Android emulator sees it: 10.0.2.2 is the computer the
 * emulator runs on. On a real phone, set EXPO_PUBLIC_API_URL and EXPO_PUBLIC_WEB_URL to the
 * computer's address on the same network.
 */
const LOCAL = { api: "http://10.0.2.2:8000", web: "http://10.0.2.2:3000" };

/** Addresses that only reach the computer the app is developed on. */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "10.0.2.2"]);

/**
 * An origin from an address setting. Only HTTPS is accepted, except for the development
 * computer, so records and sign-in codes never travel unencrypted.
 */
export function origin(name: string, raw: string): string {
  const match = /^(https?):\/\/([^/:?#]+)(:\d+)?\/?$/.exec(raw.trim());
  if (!match) throw new Error(`${name} is not an address: ${raw}`);
  const [, scheme, host, port = ""] = match;
  if (scheme !== "https" && !LOCAL_HOSTS.has(host ?? "")) {
    throw new Error(
      `${name} must use https, except on the development computer.`,
    );
  }
  return `${scheme}://${host}${port}`;
}

/**
 * The API from EXPO_PUBLIC_API_URL and the web app from EXPO_PUBLIC_WEB_URL. Without them,
 * a development build uses the local stack and a release build the live service, so trying
 * a change never sends someone to a live site that does not have it yet.
 */
export function loadConfig(
  env: Record<string, string | undefined>,
  development: boolean,
): AppConfig {
  const defaults = development ? LOCAL : LIVE;
  return {
    apiOrigin: origin(
      "EXPO_PUBLIC_API_URL",
      env.EXPO_PUBLIC_API_URL || defaults.api,
    ),
    webOrigin: origin(
      "EXPO_PUBLIC_WEB_URL",
      env.EXPO_PUBLIC_WEB_URL || defaults.web,
    ),
  };
}
