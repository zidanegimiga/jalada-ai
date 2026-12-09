import type { Crypto } from "@/platform/ports";

/**
 * The values for one sign-in through the browser (RFC 7636, Proof Key for Code Exchange).
 * The verifier never leaves the phone; the browser only sees its hash, the challenge. The
 * state comes back with the answer, so the app can tell it answers its own request.
 */
export type SignInRequest = {
  verifier: string;
  challenge: string;
  state: string;
};

/** The link the web app opens when the person allows sign-in. */
export const SIGNED_IN_LINK = "jalada://signed-in";

export function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function newSignInRequest(crypto: Crypto): Promise<SignInRequest> {
  const verifier = base64Url(crypto.randomBytes(48));
  return {
    verifier,
    challenge: base64Url(await crypto.sha256(verifier)),
    state: base64Url(crypto.randomBytes(24)),
  };
}

export type SignInAnswer = { code: string; state: string };

/** The code and state from a `jalada://signed-in` link, or null for anything else. */
export function readSignInLink(link: string): SignInAnswer | null {
  const trimmed = link.trim();
  if (!trimmed.startsWith(`${SIGNED_IN_LINK}?`)) return null;
  const values = new Map<string, string>();
  for (const pair of trimmed.slice(SIGNED_IN_LINK.length + 1).split("&")) {
    const [name, value = ""] = pair.split("=");
    if (name) values.set(name, decodeURIComponent(value));
  }
  const code = values.get("code");
  const state = values.get("state");
  if (!code || !state || code.length > 100 || state.length > 64) return null;
  return { code, state };
}
