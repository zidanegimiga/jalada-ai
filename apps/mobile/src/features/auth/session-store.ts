import type { SecureStorage } from "@/platform/ports";

export type Account = { id: string; email: string; name: string };

/** The device session and who it belongs to. */
export type Session = { token: string; account: Account };

const KEY = "jalada.session";

function isSession(value: unknown): value is Session {
  if (typeof value !== "object" || value === null) return false;
  const { token, account } = value as Partial<Session>;
  return (
    typeof token === "string" &&
    typeof account?.id === "string" &&
    typeof account.email === "string" &&
    typeof account.name === "string"
  );
}

/** Keeps the session in secure storage only, never in plain storage or a cookie. */
export class SessionStore {
  constructor(private readonly storage: SecureStorage) {}

  async load(): Promise<Session | null> {
    const saved = await this.storage.get(KEY);
    if (!saved) return null;
    try {
      const value: unknown = JSON.parse(saved);
      return isSession(value) ? value : null;
    } catch {
      return null;
    }
  }

  save(session: Session): Promise<void> {
    return this.storage.set(KEY, JSON.stringify(session));
  }

  clear(): Promise<void> {
    return this.storage.remove(KEY);
  }
}
