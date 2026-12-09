import { useMemo } from "react";
import { Text } from "react-native";

import { useApiQuery } from "@/composition/useApiQuery";
import { useLedger } from "@/features/ledger/LedgerProvider";
import { Screen } from "@/shared/components/Screen";
import { StateMessage } from "@/shared/components/StateMessage";
import { formatMoment } from "@/shared/format/format";

import { EntryList, fromServer, type Entry } from "../EntryRow";

const EMPTY =
  "No records yet. Once you confirm a message or receipt, it shows here.";

/**
 * The newest records first: from the copy on this phone when records are kept here, and
 * otherwise straight from the server (strategy).
 */
export function RecordsScreen() {
  const { ready, kept } = useLedger();
  if (!ready) {
    return (
      <Screen title="Records">
        <StateMessage loading problem={null} empty="" />
      </Screen>
    );
  }
  return kept ? <RecordsOnPhone /> : <RecordsFromServer />;
}

function RecordsOnPhone() {
  const { sync, status, revision } = useLedger();
  // Read again whenever the copy or a change made here moves on.
  const entries = useMemo(
    () => sync.list(50, 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sync, status, revision],
  );
  const freshness = status.updating
    ? "Updating from Jalada AI."
    : status.updatedAt
      ? `Kept on this phone. Updated ${formatMoment(status.updatedAt)}.`
      : "Kept on this phone. Not copied from Jalada AI yet.";
  return (
    <Screen
      title="Records"
      refreshing={status.updating}
      onRefresh={() => void sync.pull()}
    >
      <Text className="text-small text-muted-foreground">{freshness}</Text>
      {entries.length > 0 ? (
        <EntryList entries={entries} />
      ) : (
        <StateMessage
          loading={status.updating && !status.updatedAt}
          problem={null}
          empty={EMPTY}
        />
      )}
    </Screen>
  );
}

function RecordsFromServer() {
  const { problem: notKept } = useLedger();
  const records = useApiQuery<{ items: Entry[] }>("/v1/entries");
  const entries = (records.data?.items ?? []).map(fromServer);
  return (
    <Screen
      title="Records"
      refreshing={records.loading && records.data !== null}
      onRefresh={() => void records.refresh()}
    >
      {notKept && (
        <Text className="text-small text-muted-foreground">{notKept}</Text>
      )}
      {entries.length > 0 ? (
        <EntryList entries={entries} />
      ) : (
        <StateMessage
          loading={records.loading && records.data === null}
          problem={records.problem}
          empty={EMPTY}
        />
      )}
    </Screen>
  );
}
