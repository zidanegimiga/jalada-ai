import type { LedgerStatus, LedgerSync } from "@jalada/sync";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AppState } from "react-native";

import { useServices } from "@/composition/ServicesProvider";
import { useSession } from "@/features/auth/SessionProvider";

/** How often changes the server does not have yet are tried again. */
export const RETRY_CHANGES_EVERY_MS = 60 * 1000;
/** How often the copy on the phone catches up with the server while the app is open. */
export const REFRESH_EVERY_MS = 10 * 60 * 1000;

export type Ledger = {
  sync: LedgerSync;
  status: LedgerStatus;
  /** False while the records for whoever is signed in are being opened. */
  ready: boolean;
  /** Whether records are kept on this phone; when not, screens read from the server. */
  kept: boolean;
  /** Why records are not kept here, in plain words, or null. */
  problem: string | null;
  /** Goes up whenever a change made here is added or moves on, so lists read again. */
  revision: number;
};

const EMPTY: LedgerStatus = { entries: 0, updatedAt: null, updating: false };

const LedgerContext = createContext<Ledger | null>(null);

/**
 * The records on this phone for whoever is signed in (decision 0035): opened at sign-in,
 * deleted with their key at sign-out, and kept in step with the server at start, when the
 * app comes back into view and on a timer. Screens read from here, online or not.
 */
export function LedgerProvider({ children }: { children: ReactNode }) {
  const { records, ledger, ledgerEvents, files } = useServices();
  const session = useSession();
  const accountId = session.status === "signed-in" ? session.account.id : null;
  const [status, setStatus] = useState<LedgerStatus>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  // Which account the last opening was for, and whether its records opened.
  const [opened, setOpened] = useState<{
    account: string | null;
    open: boolean;
  } | null>(null);
  const [revision, setRevision] = useState(0);
  const { ended } = session;

  // The account whose records are open, so they can be deleted after it signs out.
  const openFor = useRef<string | null>(null);

  useEffect(
    () =>
      ledgerEvents.on((event) => {
        if (event.type === "status") setStatus(event.status);
        else if (event.type === "changes") {
          setRevision((n) => n + 1);
          // Photos no waiting or refused change needs any more are deleted.
          if (openFor.current) files.keepOnly(ledger.filesInUse());
        } else if (event.type === "failed") setProblem(event.message);
        else void ended();
      }),
    [ledgerEvents, ended, files, ledger],
  );

  useEffect(() => {
    let current = true;
    const previous = openFor.current;
    openFor.current = accountId;
    const switched = (async () => {
      if (previous && previous !== accountId) {
        ledger.switchTo(null);
        files.keepOnly([]);
        await records.forget(previous);
      }
      if (!accountId) return false;
      await records.prepare(accountId);
      if (!current) return false;
      // Cleared first: opening reports its own failure while it runs.
      setProblem(null);
      ledger.switchTo({ id: accountId });
      return true;
    })();
    switched.then(
      (done) => {
        if (current) setOpened({ account: accountId, open: done });
      },
      (error: unknown) => {
        if (!current) return;
        setOpened({ account: accountId, open: false });
        setProblem(
          error instanceof Error
            ? error.message
            : "Records could not be kept on this phone.",
        );
      },
    );
    return () => {
      current = false;
    };
  }, [accountId, ledger, records, files]);

  useEffect(() => {
    const back = AppState.addEventListener("change", (state) => {
      if (state === "active") void ledger.pull();
    });
    const retry = setInterval(() => {
      if (ledger.unsent() > 0) void ledger.pull();
    }, RETRY_CHANGES_EVERY_MS);
    const refresh = setInterval(() => void ledger.pull(), REFRESH_EVERY_MS);
    return () => {
      back.remove();
      clearInterval(retry);
      clearInterval(refresh);
    };
  }, [ledger]);

  const ready = opened?.account === accountId;
  const value = useMemo<Ledger>(
    () => ({
      sync: ledger,
      status,
      ready,
      kept: ready && !!opened?.open && problem === null,
      problem,
      revision,
    }),
    [ledger, status, ready, opened, problem, revision],
  );
  return (
    <LedgerContext.Provider value={value}>{children}</LedgerContext.Provider>
  );
}

export function useLedger(): Ledger {
  const ledger = useContext(LedgerContext);
  if (!ledger) throw new Error("useLedger needs a LedgerProvider above it.");
  return ledger;
}
