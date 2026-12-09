import { Text } from "react-native";

import { useApiQuery } from "@/composition/useApiQuery";
import { EntryList, fromServer, type Entry } from "@/features/records/EntryRow";
import type { Schema } from "@/shared/api/api-schema";
import { Screen } from "@/shared/components/Screen";
import { StateMessage } from "@/shared/components/StateMessage";

type ReviewItem = Schema<"ReviewItemResponse">;

/** What Jalada AI read but wants the person to confirm before it counts. */
export function ReviewScreen() {
  const queue = useApiQuery<{ items: ReviewItem[] }>("/v1/review");
  const entries = (queue.data?.items ?? [])
    .map((item) => item.entry)
    .filter((entry): entry is Entry => entry !== null)
    .map(fromServer);
  return (
    <Screen
      title="Needs a look"
      refreshing={queue.loading && queue.data !== null}
      onRefresh={() => void queue.refresh()}
    >
      {entries.length > 0 ? (
        <>
          <Text className="text-body text-muted-foreground">
            {entries.length === 1
              ? "1 payment is waiting for you."
              : `${entries.length} payments are waiting for you.`}
          </Text>
          <EntryList entries={entries} />
        </>
      ) : (
        <StateMessage
          loading={queue.loading && queue.data === null}
          problem={queue.problem}
          empty="Nothing needs a look. Everything you added has been checked."
        />
      )}
    </Screen>
  );
}
