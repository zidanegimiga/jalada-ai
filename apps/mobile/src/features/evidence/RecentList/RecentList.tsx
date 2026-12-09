import { Text, View } from "react-native";

import type { Schema } from "@/shared/api/api-schema";
import { formatMoment } from "@/shared/format/format";

export type EvidenceItem = Schema<"EvidenceResponse">;

// Every status the API can send has a label: a new one fails the type check until it does.
const STATUS_LABELS: Record<EvidenceItem["status"], string> = {
  received: "Waiting to be read",
  processing: "Reading",
  proposed: "Ready to check",
  needs_review: "Needs a look",
  confirmed: "Saved to your records",
  duplicate: "Already recorded",
  linked: "Linked to a payment",
  candidate: "Waiting for its payment",
  failed: "Could not read",
  not_a_transaction: "Not a transaction",
};

function describe(item: EvidenceItem): string {
  if (item.content_type.startsWith("text/")) return "Message";
  if (item.content_type === "application/pdf") return "PDF";
  return "Photo";
}

/** The messages and receipts added most recently, and how far each has got. */
export function RecentList({ items }: { items: EvidenceItem[] }) {
  return (
    <View className="rounded-card border border-border bg-card">
      {items.map((item, index) => (
        <View
          key={item.id}
          accessible
          className={`gap-1 px-4 py-4 ${index > 0 ? "border-t border-border" : ""}`}
        >
          <View className="flex-row justify-between gap-3">
            <Text className="font-medium text-body text-foreground">
              {describe(item)}
            </Text>
            <Text className="text-small text-muted-foreground">
              {formatMoment(item.received_at)}
            </Text>
          </View>
          <Text className="text-small text-muted-foreground">
            {STATUS_LABELS[item.status]}
          </Text>
        </View>
      ))}
    </View>
  );
}
