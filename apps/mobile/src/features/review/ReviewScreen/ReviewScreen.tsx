import { useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";

import { useApiQuery } from "@/composition/useApiQuery";
import { useServices } from "@/composition/ServicesProvider";
import { NoteText } from "@/features/evidence/AddMessage";
import { NOTES, type Note } from "@/features/evidence/useAddEvidence";
import { useLedger } from "@/features/ledger/LedgerProvider";
import { EntryRow, fromServer, type Entry } from "@/features/records/EntryRow";
import type { Schema } from "@/shared/api/api-schema";
import { Button } from "@/shared/components/Button";
import { Screen } from "@/shared/components/Screen";
import { StateMessage } from "@/shared/components/StateMessage";
import { MOTION } from "@/shared/motion/motion";

type ReviewItem = Schema<"ReviewItemResponse">;

const NOT_CONFIRMED: Note = {
  text: "That payment could not be confirmed. Pull down to see it as it is now.",
  problem: true,
};

/**
 * What Jalada AI read but wants the person to confirm before it counts. Where records are
 * kept on the phone, confirming is saved here first and sent when Jalada AI can be reached,
 * with the version the person saw, so a payment changed elsewhere since is never confirmed
 * blind.
 */
export function ReviewScreen() {
  const { api } = useServices();
  const { sync, kept, revision } = useLedger();
  const queue = useApiQuery<{ items: ReviewItem[] }>("/v1/review", revision);
  const [note, setNote] = useState<Note | null>(null);
  const items = (queue.data?.items ?? []).filter(
    (item): item is ReviewItem & { entry: Entry } => item.entry !== null,
  );
  const waiting = new Set(
    kept
      ? sync
          .waiting("entry_confirm")
          .map((payload) => (payload as { entryId: string }).entryId)
      : [],
  );

  async function confirm(entry: Entry) {
    const version = entry.version ?? 0;
    if (kept) {
      const saved = sync.addChange("entry_confirm", {
        entryId: entry.id,
        counterparty: entry.counterparty,
        version,
      });
      setNote(saved ? NOTES.saved : NOT_CONFIRMED);
      return;
    }
    try {
      const response = await api.send(`/v1/entries/${entry.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(version > 0 ? { version } : {}),
      });
      setNote(response.ok ? null : NOT_CONFIRMED);
      if (response.ok) await queue.refresh();
    } catch {
      setNote(NOTES.offline);
    }
  }

  const open = items.filter((item) => !waiting.has(item.entry.id)).length;
  return (
    <Screen
      title="Needs a look"
      refreshing={queue.loading && queue.data !== null}
      onRefresh={() => {
        void queue.refresh();
        void sync.pull();
      }}
    >
      {items.length > 0 ? (
        <>
          <Text className="text-body text-muted-foreground">
            {open === 1
              ? "1 payment is waiting for you."
              : `${open} payments are waiting for you.`}
          </Text>
          {note && <NoteText note={note} />}
          <View className="overflow-hidden rounded-card border border-border bg-card">
            {items.map((item, index) => (
              <Animated.View
                key={item.entry.id}
                entering={FadeIn.duration(MOTION.normal)}
                exiting={FadeOut.duration(MOTION.fast)}
                layout={LinearTransition.duration(MOTION.normal).easing(
                  MOTION.arrive,
                )}
              >
                <ReviewRow
                  item={item}
                  first={index === 0}
                  confirmedHere={waiting.has(item.entry.id)}
                  onConfirm={() => void confirm(item.entry)}
                />
              </Animated.View>
            ))}
          </View>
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

function ReviewRow({
  item,
  first,
  confirmedHere,
  onConfirm,
}: {
  item: ReviewItem & { entry: Entry };
  first: boolean;
  confirmedHere: boolean;
  onConfirm: () => void;
}) {
  const entry = { ...fromServer(item.entry), pending: confirmedHere };
  const name = item.entry.counterparty ?? "this payment";
  return (
    <View className={first ? "" : "border-t border-border"}>
      <EntryRow entry={entry} first />
      <View className="px-4 pb-4">
        {confirmedHere ? null : item.ready ? (
          <Button onPress={onConfirm} label={`Confirm ${name}`}>
            Confirm
          </Button>
        ) : (
          <Text className="text-small text-muted-foreground">
            This one needs a little more. Finish it on the Jalada AI website.
          </Text>
        )}
      </View>
    </View>
  );
}
