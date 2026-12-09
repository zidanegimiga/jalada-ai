import type { LocalChange } from "@jalada/sync";
import { useMemo } from "react";
import { Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";

import { useLedger } from "@/features/ledger/LedgerProvider";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";
import { formatMoment } from "@/shared/format/format";
import { MOTION } from "@/shared/motion/motion";

import { changeSummary, groupChanges, STATE_TEXT } from "../change-summary";

/**
 * What was added or changed on this phone and where each one is: saved here, sending,
 * confirmed by the server, or needing the person. Nothing shows until there is something.
 */
export function ChangesPanel() {
  const { sync, revision, kept } = useLedger();
  // Read again whenever a change is added or moves on.
  const changes = useMemo(
    () => (kept ? sync.changes() : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sync, kept, revision],
  );
  if (changes.length === 0) return null;
  const groups = groupChanges(changes);
  return (
    <Card tab="Added on this phone">
      <Text
        accessibilityLiveRegion="polite"
        className="text-body text-foreground"
      >
        {changeSummary(groups)}
      </Text>
      <Group title="Needs your attention" changes={groups.needsAttention} />
      <Group title="Waiting" changes={groups.waiting} />
      <Group title="Reached Jalada AI" changes={groups.confirmed} />
    </Card>
  );
}

function Group({ title, changes }: { title: string; changes: LocalChange[] }) {
  if (changes.length === 0) return null;
  return (
    <View className="gap-3">
      <Text
        accessibilityRole="header"
        className="font-medium text-small text-muted-foreground"
      >
        {title}
      </Text>
      {changes.map((change) => (
        <Animated.View
          key={change.id}
          entering={FadeIn.duration(MOTION.normal)}
          exiting={FadeOut.duration(MOTION.fast)}
          layout={LinearTransition.duration(MOTION.normal).easing(
            MOTION.arrive,
          )}
        >
          <ChangeRow change={change} />
        </Animated.View>
      ))}
    </View>
  );
}

function ChangeRow({ change }: { change: LocalChange }) {
  return (
    <View
      accessibilityLabel={`${change.summary}. ${STATE_TEXT[change.state]}.`}
      className="gap-2 rounded-inset bg-background p-3"
    >
      <View className="flex-row justify-between gap-3">
        <Text numberOfLines={2} className="flex-1 text-body text-foreground">
          {change.summary}
        </Text>
        <Text
          className={`font-medium text-small ${change.state === "needs_attention" ? "text-destructive" : change.state === "confirmed" ? "text-money-in" : "text-emphasis"}`}
        >
          {STATE_TEXT[change.state]}
        </Text>
      </View>
      <Text className="text-tiny text-muted-foreground">
        Added {formatMoment(change.createdAt)}
      </Text>
      {change.choice ? (
        <Text className="text-small text-destructive">
          Changed somewhere else since. Now: {change.choice.theirs}. Yours:{" "}
          {change.choice.mine}.
        </Text>
      ) : (
        change.problem && (
          <Text className="text-small text-destructive">{change.problem}</Text>
        )
      )}
      <ChangeButtons change={change} />
    </View>
  );
}

/**
 * Pick a side after a change made elsewhere, try a refused change again, or drop one not
 * yet on its way. One that is sending may already be on the server, so it stays.
 */
function ChangeButtons({ change }: { change: LocalChange }) {
  const { sync } = useLedger();
  if (change.choice) {
    return (
      <View className="flex-row flex-wrap gap-3">
        <Button
          onPress={() => sync.keepMine(change.id)}
          label={`Keep mine: ${change.summary}`}
        >
          Keep mine
        </Button>
        <Button
          variant="outline"
          onPress={() => sync.keepTheirs(change.id)}
          label={`Keep theirs: ${change.summary}`}
        >
          Keep theirs
        </Button>
      </View>
    );
  }
  const refused = change.state === "needs_attention";
  if (!refused && change.state !== "saved") return null;
  return (
    <View className="flex-row flex-wrap gap-3">
      {refused && (
        <Button
          onPress={() => sync.tryAgain(change.id)}
          label={`Try again: ${change.summary}`}
        >
          Try again
        </Button>
      )}
      <Button
        variant="outline"
        onPress={() => sync.discard(change.id)}
        label={`Discard: ${change.summary}`}
      >
        Discard
      </Button>
    </View>
  );
}
