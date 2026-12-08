import type { Crypto, Fetch, SignInBrowser } from "@/platform/ports";

import {
  newSignInRequest,
  readSignInLink,
  SIGNED_IN_LINK,
  type SignInRequest,
} from "./sign-in-request";
import type { Account, Session, SessionStore } from "./session-store";

/** What signing in needs from outside, passed in so it can be tested. */
export type PhoneAuthPorts = {
  apiOrigin: string;
  webOrigin: string;
  sessions: SessionStore;
  browser: SignInBrowser;
  crypto: Crypto;
  /** Only used for the token exchange and sign-out, which go to the API. */
  fetch: Fetch;
  now?: () => number;
};

/** How long a sign-in in the browser may take before the app stops waiting for it. */
export const SIGN_IN_WAIT_MS = 5 * 60 * 1000;

export class SignInFailed extends Error {}

type DeviceToken = {
  token: string;
  user: { id: string; email: string; display_name: string };
};

/**
 * Signing the phone app in through the browser, and out again (decisions 0029 and 0031).
 * Only one sign-in can be waiting at a time; a link that does not answer it is refused.
 */
export class PhoneAuth {
  private pending: (SignInRequest & { startedAt: number }) | null = null;
  private session: Session | null = null;

  constructor(private readonly ports: PhoneAuthPorts) {}

  async restore(): Promise<Account | null> {
    this.session = await this.ports.sessions.load();
    return this.current();
  }

  current(): Account | null {
    return this.session?.account ?? null;
  }

  token(): string | null {
    return this.session?.token ?? null;
  }

  /** Whether a sign-in in the browser is still being waited for. */
  waiting(): boolean {
    return this.pending !== null && !this.expired();
  }

  /**
   * Opens the web app's sign-in page, which asks the person before signing the app in, and
   * finishes when it sends them back. Null when they closed the browser instead: the link
   * may still arrive on its own, or be pasted.
   */
  async signIn(): Promise<Account | null> {
    this.pending = {
      ...(await newSignInRequest(this.ports.crypto)),
      startedAt: this.clock(),
    };
    const query = `challenge=${this.pending.challenge}&state=${this.pending.state}`;
    const page = `${this.ports.webOrigin}/phone/sign-in?${query}`;
    const back = await this.ports.browser.open(page, SIGNED_IN_LINK);
    return back ? this.finish(back) : null;
  }

  /** Finishes with the `jalada://signed-in` link, which must answer this app's own request. */
  async finish(link: string): Promise<Account> {
    const answer = readSignInLink(link);
    if (this.expired()) {
      this.pending = null;
      throw new SignInFailed("That sign-in took too long. Start again.");
    }
    const pending = this.pending;
    if (!answer || !pending || answer.state !== pending.state) {
      throw new SignInFailed(
        "That link does not answer a sign-in from this app.",
      );
    }
    this.pending = null;
    const body = await this.exchange(answer.code, pending.verifier);
    const account = {
      id: body.user.id,
      email: body.user.email,
      name: body.user.display_name,
    };
    this.session = { token: body.token, account };
    await this.ports.sessions.save(this.session);
    return account;
  }

  /** Ends the session on the server when it can, and always on this phone. */
  async signOut(): Promise<void> {
    const session = this.session;
    if (!session) return;
    this.session = null;
    await this.ports.sessions.clear();
    try {
      await this.ports.fetch(`${this.ports.apiOrigin}/v1/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.token}` },
      });
    } catch {
      // Offline: the session expires on the server by itself; nothing is left here.
    }
  }

  /** Forgets the session on this phone only, after the server has already ended it. */
  async forget(): Promise<void> {
    this.session = null;
    await this.ports.sessions.clear();
  }

  private async exchange(code: string, verifier: string): Promise<DeviceToken> {
    let response: Response;
    try {
      response = await this.ports.fetch(
        `${this.ports.apiOrigin}/v1/auth/device/token`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, verifier }),
        },
      );
    } catch {
      throw new SignInFailed(
        "The server could not be reached to finish signing in.",
      );
    }
    if (!response.ok)
      throw new SignInFailed("The server did not accept the sign-in.");
    return (await response.json()) as DeviceToken;
  }

  private expired(): boolean {
    return (
      this.pending !== null &&
      this.clock() - this.pending.startedAt > SIGN_IN_WAIT_MS
    );
  }

  private clock(): number {
    return this.ports.now?.() ?? Date.now();
  }
}
