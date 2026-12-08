import { useApiQuery } from "@/composition/useApiQuery";
import { Screen } from "@/shared/components/Screen";
import { StateMessage } from "@/shared/components/StateMessage";

import { EntryList, type Entry } from "../EntryRow";

/** The newest records first. Searching and the copy kept on the phone come next. */
export function RecordsScreen() {
  const records = useApiQuery<{ items: Entry[] }>("/v1/entries");
  const entries = records.data?.items ?? [];
  return (
    <Screen
      title="Records"
      refreshing={records.loading && records.data !== null}
      onRefresh={() => void records.refresh()}
    >
      {entries.length > 0 ? (
        <EntryList entries={entries} />
      ) : (
        <StateMessage
          loading={records.loading && records.data === null}
          problem={records.problem}
          empty="No records yet. Once you confirm a message or receipt, it shows here."
        />
      )}
    </Screen>
  );
}
