import { ArrowUp } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { TextField } from "@/shared/components/TextField";
import { usePressScale } from "@/shared/motion/usePressScale";
import { useNativeColors } from "@/shared/theme/useNativeColors";

/** The API's own limit for a question. */
const MAX_CHARACTERS = 2000;

/** The box to ask in, with a round send button that wakes up once there is a question. */
export function Composer({
  onSend,
  busy,
}: {
  onSend: (question: string) => Promise<boolean>;
  busy: boolean;
}) {
  const colors = useNativeColors();
  const press = usePressScale(0.9);
  const [question, setQuestion] = useState("");
  const ready = question.trim().length > 0 && !busy;

  async function send() {
    const asked = question;
    setQuestion("");
    // A question that was not sent goes back in the box.
    if (!(await onSend(asked))) setQuestion(asked);
  }

  return (
    <View className="flex-row items-end gap-2 rounded-card border border-border bg-card p-1.5">
      <TextField
        accessibilityLabel="Your question"
        placeholder="Ask about your records"
        value={question}
        onChangeText={setQuestion}
        maxLength={MAX_CHARACTERS}
        multiline
        className="max-h-32 min-h-tap flex-1 border-transparent px-3 py-2.5 text-body"
      />
      <Animated.View style={press.style}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ask"
          accessibilityState={{ disabled: !ready }}
          disabled={!ready}
          onPress={() => void send()}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          className={`size-tap items-center justify-center rounded-full ${
            ready ? "bg-primary" : "bg-muted"
          }`}
        >
          <ArrowUp color={ready ? colors.onPrimary : colors.muted} size={20} />
        </Pressable>
      </Animated.View>
    </View>
  );
}
