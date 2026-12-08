import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useServices } from "@/composition/ServicesProvider";

import { SignInFailed } from "../phone-auth";
import type { Account } from "../session-store";

export type SessionState =
  | { status: "loading" }
  | { status: "signed-out"; problem: string | null; waiting: boolean }
  | { status: "signed-in"; account: Account };

type SessionActions = {
  signIn(): Promise<void>;
  /** Finishes with a link the browser opened or the person pasted. */
  finish(link: string): Promise<void>;
  signOut(): Promise<void>;
  /** The server no longer accepts the session, so it is forgotten here too. */
  ended(): Promise<void>;
};

const SessionContext = createContext<(SessionState & SessionActions) | null>(
  null,
);

function why(error: unknown): string {
  return error instanceof SignInFailed
    ? error.message
    : "That did not work. Try again.";
}

/** Who is signed in, read from secure storage at start, and the ways to change it. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const { auth } = useServices();
  const [state, setState] = useState<SessionState>({ status: "loading" });

  const show = useCallback(
    (account: Account | null, problem: string | null = null) =>
      setState(
        account
          ? { status: "signed-in", account }
          : { status: "signed-out", problem, waiting: auth.waiting() },
      ),
    [auth],
  );

  useEffect(() => {
    auth.restore().then(show, () => show(null));
  }, [auth, show]);

  const actions = useMemo<SessionActions>(
    () => ({
      async signIn() {
        setState({ status: "signed-out", problem: null, waiting: true });
        try {
          show(await auth.signIn());
        } catch (error) {
          show(null, why(error));
        }
      },
      async finish(link) {
        try {
          show(await auth.finish(link));
        } catch (error) {
          show(auth.current(), why(error));
        }
      },
      async signOut() {
        await auth.signOut();
        show(null);
      },
      async ended() {
        await auth.forget();
        show(null, "You were signed out. Sign in again to carry on.");
      },
    }),
    [auth, show],
  );

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider above it.");
  return session;
}
