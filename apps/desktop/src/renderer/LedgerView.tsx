import type { Connection } from "@shared/bridge";

import { updatedLine } from "./format";
import { LedgerRow } from "./LedgerRow";
import { useLedger } from "./useLedger";

/**
 * The person's confirmed entries, read from this computer (decision 0029). Offline it says
 * so and keeps showing the last copy; online it can be refreshed.
 */
export function LedgerView({ connection }: { connection: Connection | null }) {
  const { entries, status, refresh, categories, editCategory } = useLedger();
  if (!status) return null;
  const offline = connection === "offline";

  return (
    <section aria-labelledby="ledger-heading" className="ledger">
      <header className="ledger-header">
        <h2 id="ledger-heading">Records</h2>
        <p className="muted small-text" role="status">
          {status.updating
            ? "Updating from the server"
            : updatedLine(status.updatedAt)}
          {offline && " · Offline, showing the copy on this computer"}
        </p>
        <button
          type="button"
          className="button button-quiet"
          onClick={refresh}
          disabled={offline || status.updating}
        >
          Refresh
        </button>
      </header>
      {entries.length === 0 ? (
        <p className="muted">
          {status.updatedAt
            ? "No records yet. Messages and receipts you add here, on the web or in Telegram, appear once they are confirmed."
            : "Your records appear here once they have been copied from the server."}
        </p>
      ) : (
        <ol className="ledger-rows">
          {entries.map((entry) => (
            <LedgerRow
              key={entry.id}
              entry={entry}
              categories={categories}
              editCategory={editCategory}
            />
          ))}
        </ol>
      )}
      {status.entries > entries.length && (
        <p className="muted small-text">
          Showing the newest {entries.length} of {status.entries}.
        </p>
      )}
    </section>
  );
}
