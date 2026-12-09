import { Check, Clock, X } from "lucide-react-native";
import { useState } from "react";
import { Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { useServices } from "@/composition/ServicesProvider";
import { useSession } from "@/features/auth/SessionProvider";
import { useLedger } from "@/features/ledger/LedgerProvider";
import { SessionEnded } from "@/shared/api/api-client";
import { Button } from "@/shared/components/Button";
import { MOTION } from "@/shared/motion/motion";
import { useNativeColors } from "@/shared/theme/useNativeColors";

import { decide } from "../assistant-api";
import type { SuggestedAction } from "../types";

const SETTLED = {
  confirmed: { Icon: Check, text: "Done" },
  declined: { Icon: X, text: "Left as it was" },
  expired: { Icon: Clock, text: "Expired. Ask again if you still want it." },
} as const;

/**
 * A change the assistant suggested, under its answer. Nothing changes until Confirm is
 * tapped; then the records make the change exactly as if it were done by hand.
 */
export function ActionCard({ action }: { action: SuggestedAction }) {
  const { api } = useServices();
  const { ended } = useSession();
  const { sync, kept } = useLedger();
  const colors = useNativeColors();
  const [current, setCurrent] = useState(action);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const status = current.status === "proposed" ? null : SETTLED[current.status];

  async function answer(decision: "confirm" | "decline") {
    setBusy(true);
    setError(null);
    try {
      setCurrent(await decide(api, current.id, decision));
      // The copy on the phone catches up, so Records and Needs a look show the change.
      if (decision === "confirm" && kept) void sync.pull();
    } catch (problem) {
      if (problem instanceof SessionEnded) return void (await ended());
      setError(
        problem instanceof Error
          ? problem.message
          : "That did not save. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View
      accessibilityLabel="Suggested change"
      className="gap-3 rounded-card border border-primary bg-card p-4"
    >
      <Text className="font-medium text-body text-foreground">
        {current.summary}
      </Text>
      {status ? (
        <Animated.View
          entering={FadeIn.duration(MOTION.normal)}
          className="flex-row items-center gap-2"
        >
          <status.Icon color={colors.muted} size={16} />
          <Text className="text-small text-muted-foreground">
            {status.text}
          </Text>
        </Animated.View>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          <Button disabled={busy} onPress={() => void answer("confirm")}>
            Confirm
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onPress={() => void answer("decline")}
          >
            Not now
          </Button>
        </View>
      )}
      {error && (
        <Text accessibilityRole="alert" className="text-small text-destructive">
          {error}
        </Text>
      )}
    </View>
  );
}
