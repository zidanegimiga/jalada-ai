import type { LocalEntry } from "@jalada/sync";
import { Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";

import type { Schema } from "@/shared/api/api-schema";
import { formatDay, signedAmount } from "@/shared/format/format";
import { MOTION } from "@/shared/motion/motion";

export type Entry = Schema<"EntryResponse">;

/** An entry from the API, as the rows show it: the same shape as one kept on the phone. */
export function fromServer(entry: Entry): LocalEntry {
  return {
    id: entry.id,
    status: entry.status,
    occurredOn: entry.occurred_on,
    direction:
      entry.direction === "in" || entry.direction === "out"
        ? entry.direction
        : null,
    amountCents: entry.amount_cents,
    counterparty: entry.counterparty,
    category: entry.category,
    categoryName: entry.category_name,
    purpose: entry.purpose,
    pending: false,
  };
}

/**
 * One payment: who it was with, when, its category, and the amount in or out. An edit the
 * server does not have yet says so.
 */
export function EntryRow({
  entry,
  first,
}: {
  entry: LocalEntry;
  first: boolean;
}) {
  const amount = signedAmount(entry.amountCents, entry.direction);
  return (
    <View
      accessible
      className={`flex-row items-center gap-3 px-4 py-4 ${first ? "" : "border-t border-border"}`}
    >
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={1}
          className="font-medium text-body text-foreground"
        >
          {entry.counterparty ?? "Someone not named"}
        </Text>
        <Text className="text-small text-muted-foreground">
          {formatDay(entry.occurredOn)}
          {entry.categoryName ? ` · ${entry.categoryName}` : ""}
        </Text>
        {entry.pending && (
          <Text className="text-tiny text-emphasis">Saved on this phone</Text>
        )}
      </View>
      <Text
        className={`font-bold text-body ${entry.direction === "in" ? "text-money-in" : "text-foreground"}`}
      >
        {amount}
      </Text>
    </View>
  );
}

/** Rows of payments in one rounded panel. */
export function EntryList({ entries }: { entries: LocalEntry[] }) {
  return (
    <View className="overflow-hidden rounded-card border border-border bg-card">
      {entries.map((entry, index) => (
        <Animated.View
          key={entry.id}
          entering={FadeIn.duration(MOTION.normal).delay(
            Math.min(index, 10) * 25,
          )}
          exiting={FadeOut.duration(MOTION.fast)}
          layout={LinearTransition.duration(MOTION.normal).easing(
            MOTION.arrive,
          )}
        >
          <EntryRow entry={entry} first={index === 0} />
        </Animated.View>
      ))}
    </View>
  );
}
