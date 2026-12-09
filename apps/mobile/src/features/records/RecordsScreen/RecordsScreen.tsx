import { useEffect, useMemo, useState } from "react";
import { Text, TextInput } from "react-native";

import { useApiQuery } from "@/composition/useApiQuery";
import { useLedger } from "@/features/ledger/LedgerProvider";
import { Button } from "@/shared/components/Button";
import { Screen } from "@/shared/components/Screen";
import { StateMessage } from "@/shared/components/StateMessage";
import { formatMoment } from "@/shared/format/format";

import { EntryList, fromServer, type Entry } from "../EntryRow";

const PAGE = 50;
const EMPTY =
  "No records yet. Once you confirm a message or receipt, it shows here.";
const NO_MATCH = "Nothing matches that search.";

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

function SearchBox({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  return (
    <TextInput
      accessibilityLabel="Search records"
      value={value}
      onChangeText={onChange}
      placeholder="Search by name, category or M-Pesa code"
      autoCorrect={false}
      returnKeyType="search"
      className="min-h-tap rounded-control border border-border bg-card px-3 text-body text-foreground"
    />
  );
}

/** Searching and paging run on the phone, so they work offline and need no request. */
function RecordsOnPhone() {
  const { sync, status, revision } = useLedger();
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  // One more than is shown says whether there are more.
  const page = useMemo(
    () => sync.list(shown + 1, 0, search),
    // Read again whenever the copy or a change made here moves on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sync, status, revision, shown, search],
  );
  const entries = page.slice(0, shown);
  const more = page.length > shown;
  const showMore = () => {
    if (more) setShown((n) => n + PAGE);
  };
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
      onEndReached={showMore}
    >
      <Text className="text-small text-muted-foreground">{freshness}</Text>
      <SearchBox
        value={search}
        onChange={(text) => {
          setSearch(text);
          setShown(PAGE);
        }}
      />
      {entries.length > 0 ? (
        <EntryList entries={entries} />
      ) : (
        <StateMessage
          loading={status.updating && !status.updatedAt}
          problem={null}
          empty={search.trim() ? NO_MATCH : EMPTY}
        />
      )}
      {more && (
        <Button variant="outline" onPress={showMore}>
          Show more
        </Button>
      )}
    </Screen>
  );
}

/** Waits until typing pauses, so the server is not asked on every key. */
function useSettled(value: string, ms = 400): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

function RecordsFromServer() {
  const { problem: notKept } = useLedger();
  const [search, setSearch] = useState("");
  const settled = useSettled(search.trim());
  const path = settled
    ? `/v1/entries?search=${encodeURIComponent(settled)}`
    : "/v1/entries";
  const records = useApiQuery<{ items: Entry[] }>(path);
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
      <SearchBox value={search} onChange={setSearch} />
      {entries.length > 0 ? (
        <EntryList entries={entries} />
      ) : (
        <StateMessage
          loading={records.loading && records.data === null}
          problem={records.problem}
          empty={settled ? NO_MATCH : EMPTY}
        />
      )}
    </Screen>
  );
}
