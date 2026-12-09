import type {
  Category,
  LedgerStatus,
  LocalChange,
  LocalEntry,
} from "../records";
import type { OpenStore, RecordsStore } from "../store/open-store";
import { categoriesHere, refreshCategories } from "./categories";
import { CHANGE_KINDS } from "./change-kinds";
import * as edits from "./entry-edits";
import { LAST_PULLED, pullLedger } from "./pull-ledger";
import { sendChanges } from "./send-changes";

/** Who is signed in: only the id matters here, whatever else the app keeps. */
type SignedIn = { id: string; [detail: string]: unknown };

type LedgerSyncPorts = {
  apiOrigin: string;
  store: RecordsStore;
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  /** The signed-in session's token, or null. */
  token: () => string | null;
  /** The server no longer accepts the session: sign out on this device. */
  sessionEnded: () => void;
  /** The ledger on this device changed, or a pull started or stopped. */
  changed: (status: LedgerStatus) => void;
  /** A change made here was added or moved to another state. */
  changesChanged: () => void;
  /** Ids for new changes, which are also their Idempotency-Keys. */
  newId: () => string;
  /** Records could not be kept on this device, with why. */
  failed: (message: string) => void;
  /** Reads a file a change sends, such as a receipt photo (decision 0036). */
  readFile?: (uri: string) => Promise<Uint8Array>;
  now?: () => Date;
};

/** Sent changes stay in the list a week, so people can see what went. */
const KEEP_SENT_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Keeps the signed-in person's ledger on this device and up to date (decision 0029). The
 * screen always reads from here, online or not. Each sync sends the changes made here
 * first, in order, then refreshes the copy, so it includes what was just sent.
 */
export class LedgerSync {
  private open: OpenStore | null = null;
  private pulling: Promise<void> | null = null;
  /** A change was added while a sync ran, perhaps after it sent: run once more after it. */
  private again = false;

  constructor(private readonly ports: LedgerSyncPorts) {}

  /** Opens the person's records after sign-in, or closes them after sign-out. */
  switchTo(account: SignedIn | null): void {
    this.open?.close();
    this.open = null;
    if (account) {
      try {
        this.open = this.ports.store.open(account.id);
      } catch (error) {
        // No secure keychain, say: signed in, but nothing is kept on this device.
        this.ports.failed((error as Error).message);
      }
    }
    this.ports.changed(this.status());
    this.ports.changesChanged();
    if (this.open) void this.pull();
  }

  /** Sends changes and refreshes from the server, once at a time; nothing when signed out. */
  pull(): Promise<void> {
    if (this.pulling) return this.pulling;
    this.pulling = this.run().finally(() => {
      this.pulling = null;
      this.ports.changed(this.status());
      if (this.again) {
        this.again = false;
        void this.pull();
      }
    });
    this.ports.changed(this.status());
    return this.pulling;
  }

  /**
   * Keeps a change on this device straight away, then tries to send it. Returns false
   * when the input is not acceptable or nobody's records are open.
   */
  addChange(kind: string, input: unknown): boolean {
    const known = CHANGE_KINDS[kind];
    const payload = known?.accept(input);
    if (!this.open || !known || payload === null || payload === undefined)
      return false;
    this.open.changes.add({
      id: this.ports.newId(),
      kind,
      payload,
      summary: known.summary(payload),
      createdAt: this.now().toISOString(),
    });
    this.changeMade();
    return true;
  }

  private changeMade(): void {
    this.ports.changesChanged();
    // An edit waiting here already shows in the ledger.
    this.ports.changed(this.status());
    if (this.pulling) this.again = true;
    else void this.pull();
  }

  /** Sends a change that needs attention again, after the person has looked at it. */
  tryAgain(id: string): boolean {
    const done = this.open?.changes.tryAgain(id, this.ports.newId()) ?? false;
    if (done) this.changeMade();
    return done;
  }

  discard(id: string): boolean {
    const done = this.open?.changes.discard(id) ?? false;
    if (done) this.ports.changesChanged();
    return done;
  }

  /** Gives a confirmed entry another category, here first and on the server when online. */
  editCategory(entryId: string, category: string): boolean {
    const edit = this.open && edits.categoryEdit(this.open, entryId, category);
    return edit ? this.addChange("entry_category", edit) : false;
  }

  keepMine(id: string): boolean {
    const done =
      !!this.open && edits.keepMine(this.open, id, this.ports.newId());
    if (done) this.changeMade();
    return done;
  }

  keepTheirs(id: string): boolean {
    const done = !!this.open && edits.keepTheirs(this.open, id);
    if (done) this.changeMade();
    return done;
  }

  categories(): Category[] {
    return this.open ? categoriesHere(this.open) : [];
  }

  changes(): LocalChange[] {
    return this.open?.changes.list(50, edits.describeChoice) ?? [];
  }

  /** Payloads of one kind the server does not have yet, such as entries confirmed here. */
  waiting(kind: string): unknown[] {
    return this.open?.changes.waiting(kind) ?? [];
  }

  /** Files on this device that changes not yet accepted still need. */
  filesInUse(): string[] {
    const open = this.open;
    if (!open) return [];
    return Object.entries(CHANGE_KINDS).flatMap(([name, kind]) =>
      kind.files
        ? open.changes.notAccepted(name).flatMap((p) => kind.files!(p))
        : [],
    );
  }

  /** Changes the server does not have yet. */
  unsent(): number {
    return this.open?.changes.unsent() ?? 0;
  }

  /** A page of entries, newest first, with edits made here shown; `search` narrows them. */
  list(limit: number, offset: number, search = ""): LocalEntry[] {
    const open = this.open;
    return open
      ? edits.withPendingEdits(open, open.entries.list(limit, offset, search))
      : [];
  }

  status(): LedgerStatus {
    return {
      entries: this.open?.entries.count() ?? 0,
      updatedAt: this.open?.syncState.get(LAST_PULLED) ?? null,
      updating: this.pulling !== null,
    };
  }

  private async run(): Promise<void> {
    const store = this.open;
    const token = this.ports.token();
    if (!store || !token) return;
    const connection = {
      apiOrigin: this.ports.apiOrigin,
      token,
      store,
      fetch: this.ports.fetch,
      now: () => this.now(),
    };
    try {
      const sent = await sendChanges({
        ...connection,
        readFile: this.ports.readFile,
        changed: this.ports.changesChanged,
      });
      if (sent.outcome === "signed-out") return this.ports.sessionEnded();
      store.changes.clearSentBefore(
        new Date(this.now().getTime() - KEEP_SENT_MS).toISOString(),
      );
      const result = await pullLedger(connection);
      if (result.outcome === "signed-out") return this.ports.sessionEnded();
      await refreshCategories(connection);
    } catch {
      // Signed out while pulling, so the database closed under it: nothing more to do.
    }
  }

  private now(): Date {
    return this.ports.now?.() ?? new Date();
  }
}
