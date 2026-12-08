import { Text, View } from "react-native";

import type { Schema } from "@/shared/api/api-schema";
import { formatDay, signedAmount } from "@/shared/format/format";

export type Entry = Schema<"EntryResponse">;

/** One payment: who it was with, when, its category, and the amount in or out. */
export function EntryRow({ entry, first }: { entry: Entry; first: boolean }) {
  const amount = signedAmount(entry.amount_cents, entry.direction);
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
          {formatDay(entry.occurred_on)}
          {entry.category_name ? ` · ${entry.category_name}` : ""}
        </Text>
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
export function EntryList({ entries }: { entries: Entry[] }) {
  return (
    <View className="rounded-card border border-border bg-card">
      {entries.map((entry, index) => (
        <EntryRow key={entry.id} entry={entry} first={index === 0} />
      ))}
    </View>
  );
}
