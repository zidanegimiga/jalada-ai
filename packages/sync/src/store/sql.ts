/** A value SQLite can store, and bind as a parameter. */
export type SqlValue = string | number | null;

/**
 * What the stores need from a SQLite database, so the same tables and rules run on every
 * device (decision 0032). Each app adapts its own SQLite library to it. Parameters are
 * positional (`?`), and transactions are never nested.
 */
export type SqlDatabase = {
  /** Runs one statement, and says how many rows it changed. */
  run: (sql: string, ...params: SqlValue[]) => { changes: number };
  /** The first row, or null. */
  get: <Row>(sql: string, ...params: SqlValue[]) => Row | null;
  all: <Row>(sql: string, ...params: SqlValue[]) => Row[];
  /** Runs one or more statements with no parameters, such as a migration step. */
  exec: (sql: string) => void;
  /** Runs `work` in one transaction: all of it is kept, or, if it throws, none of it. */
  transaction: (work: () => void) => void;
};
