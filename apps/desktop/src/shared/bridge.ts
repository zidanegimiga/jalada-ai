/**
 * Everything the window may ask of the main process, and nothing more (decision 0029).
 * The preload script puts an object of this shape on `window.jalada`; the window never
 * reaches Node.js, the file system or the network itself.
 */
import type { Category, LocalChange, LocalEntry } from "./records";

export type Connection = "online" | "offline";

export type AppInfo = {
  version: string;
  /** The server the app syncs with, shown so people know where their records go. */
  apiOrigin: string;
};

/** The ledger on this computer: how much is here, and how fresh it is. */
export type LedgerStatus = {
  entries: number;
  /** When it was last copied from the server, or null if never. */
  updatedAt: string | null;
  updating: boolean;
};

/** Who is signed in on this computer. */
export type Account = { id: string; email: string; name: string };

export type JaladaBridge = {
  app: { info: () => Promise<AppInfo> };
  connection: {
    current: () => Promise<Connection>;
    /** Calls back whenever the connection changes. Returns a function that stops it. */
    onChange: (changed: (connection: Connection) => void) => () => void;
  };
  account: {
    current: () => Promise<Account | null>;
    /** Opens the browser to sign in; the answer arrives through `onChange`. */
    signIn: () => Promise<void>;
    signOut: () => Promise<void>;
    /** Stops waiting for the browser. */
    cancelSignIn: () => Promise<void>;
    /** Finishes sign-in with the link the web page shows when it could not open the app. */
    pasteSignInLink: (link: string) => Promise<void>;
    onChange: (changed: (account: Account | null) => void) => () => void;
    /** Calls back when a sign-in through the browser fails. */
    onFailed: (failed: (message: string) => void) => () => void;
  };
  ledger: {
    /** Entries from this computer's copy, newest first. Works offline. */
    list: (limit: number, offset: number) => Promise<LocalEntry[]>;
    status: () => Promise<LedgerStatus>;
    /** Asks for a fresh copy from the server now. */
    refresh: () => Promise<void>;
    /** Categories kept on this computer; empty until it has been online once. */
    categories: () => Promise<Category[]>;
    onChange: (changed: (status: LedgerStatus) => void) => () => void;
  };
  changes: {
    /**
     * Keeps a pasted M-Pesa message on this computer to send when online. False when the
     * text is empty or too long.
     */
    pasteMessage: (text: string) => Promise<boolean>;
    /** Changes made here, newest first, with where each one is. */
    list: () => Promise<LocalChange[]>;
    /** How many the server does not have yet. */
    unsent: () => Promise<number>;
    /** Sends a change that needs attention again. False if it no longer needs it. */
    tryAgain: (id: string) => Promise<boolean>;
    /** Drops a change not yet sent. False if it is already on its way or sent. */
    discard: (id: string) => Promise<boolean>;
    /** Gives a confirmed entry another category. False if it does not fit the entry. */
    editCategory: (entryId: string, category: string) => Promise<boolean>;
    /** After a change made elsewhere: send this one again over it. */
    keepMine: (id: string) => Promise<boolean>;
    /** After a change made elsewhere: drop this one and keep the server's. */
    keepTheirs: (id: string) => Promise<boolean>;
    onChange: (changed: () => void) => () => void;
  };
};

/** The names of the messages between the bridge and the main process. */
export const CHANNELS = {
  appInfo: "app:info",
  connection: "connection:current",
  connectionChanged: "connection:changed",
  account: "account:current",
  signIn: "account:sign-in",
  signOut: "account:sign-out",
  cancelSignIn: "account:cancel-sign-in",
  pasteSignInLink: "account:paste-sign-in-link",
  accountChanged: "account:changed",
  signInFailed: "account:sign-in-failed",
  ledgerList: "ledger:list",
  ledgerStatus: "ledger:status",
  ledgerRefresh: "ledger:refresh",
  ledgerChanged: "ledger:changed",
  ledgerCategories: "ledger:categories",
  changesPaste: "changes:paste-message",
  changesList: "changes:list",
  changesUnsent: "changes:unsent",
  changesTryAgain: "changes:try-again",
  changesDiscard: "changes:discard",
  changesEditCategory: "changes:edit-category",
  changesKeepMine: "changes:keep-mine",
  changesKeepTheirs: "changes:keep-theirs",
  changesChanged: "changes:changed",
} as const;
