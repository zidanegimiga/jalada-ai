import { ShieldCheck } from "lucide-react-native";
import { useState } from "react";
import { Text, View } from "react-native";

import { useServices } from "@/composition/ServicesProvider";
import { useSession } from "@/features/auth/SessionProvider";
import { SessionEnded } from "@/shared/api/api-client";
import { Button } from "@/shared/components/Button";
import { useNativeColors } from "@/shared/theme/useNativeColors";

import { setModelConsent } from "../assistant-api";
import type { ModelConsent } from "../types";

/** Ask needs it to go on; Account shows it and can take it back. */
type Place = "ask" | "account";

const SAY = {
  ask: "Allow reading with AI to ask about your records",
  account: "Reading with AI",
} satisfies Record<Place, string>;

/**
 * The question decision 0026 asks before a model reads anyone's records: who reads them, that
 * it is outside Kenya, and what happens without it. The API keeps the answer.
 */
export function ConsentCard({
  consent,
  place,
  onChange,
}: {
  consent: ModelConsent;
  place: Place;
  onChange: (consent: ModelConsent) => void;
}) {
  const { api } = useServices();
  const { ended } = useSession();
  const colors = useNativeColors();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function answer(agree: boolean) {
    setBusy(true);
    setError(null);
    try {
      onChange(await setModelConsent(api, agree));
    } catch (problem) {
      if (problem instanceof SessionEnded) return void (await ended());
      setError("That did not save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View
      className={`gap-4 rounded-card border bg-card p-card ${
        place === "ask" ? "border-primary" : "border-border"
      }`}
    >
      <View className="flex-row items-center gap-2">
        <ShieldCheck color={colors.text} size={22} />
        <Text
          accessibilityRole="header"
          className="flex-1 font-bold text-title text-foreground"
        >
          {SAY[place]}
        </Text>
      </View>
      <View className="gap-2">
        <Text className="text-body text-muted-foreground">
          To read photos the app cannot read on its own, and to answer your
          questions, Jalada AI sends your receipts, M-Pesa messages and
          questions to a language model provider outside Kenya:
        </Text>
        <Text className="rounded-control bg-muted px-4 py-3 text-body text-foreground">
          {consent.notice === "the language model provider set up for this app"
            ? "Gemini"
            : consent.notice}
        </Text>
        <Text className="text-body text-muted-foreground">
          Without this, photos are read on Jalada AI&apos;s side only, and Ask
          is off. You can change this at any time under Account. The privacy
          notice on the Jalada AI website lists everywhere your data goes.
        </Text>
      </View>
      {place === "account" && consent.given ? (
        <View className="gap-3">
          <Text className="font-medium text-body text-foreground">
            Allowed.
          </Text>
          <Button
            variant="outline"
            disabled={busy}
            onPress={() => void answer(false)}
          >
            Stop reading with AI
          </Button>
        </View>
      ) : (
        <Button disabled={busy} onPress={() => void answer(true)}>
          Allow
        </Button>
      )}
      {error && (
        <Text accessibilityRole="alert" className="text-small text-destructive">
          {error}
        </Text>
      )}
    </View>
  );
}
