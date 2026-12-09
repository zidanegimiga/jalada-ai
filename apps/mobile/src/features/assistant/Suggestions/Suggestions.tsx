import { Pressable, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { MOTION } from "@/shared/motion/motion";
import { usePressScale } from "@/shared/motion/usePressScale";

export const SUGGESTIONS = [
  "How much did I spend this month?",
  "Does anything need a look?",
  "Where did my money go this year?",
  "Can I get last year's KRA summary?",
] as const;

function Chip({
  question,
  index,
  disabled,
  onPick,
}: {
  question: string;
  index: number;
  disabled: boolean;
  onPick: (question: string) => void;
}) {
  const press = usePressScale(0.96);
  return (
    <Animated.View
      entering={FadeInDown.duration(MOTION.slow)
        .easing(MOTION.arrive)
        .delay(120 + index * 60)}
    >
      <Animated.View style={press.style}>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => onPick(question)}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          className="min-h-tap justify-center rounded-full border border-border bg-card px-4 py-2 disabled:opacity-50"
        >
          <Text className="text-small text-foreground">{question}</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

/** Questions to start with, for someone who has not asked anything yet. */
export function Suggestions({
  onPick,
  disabled,
}: {
  onPick: (question: string) => void;
  disabled: boolean;
}) {
  return (
    <View className="gap-3">
      <Text className="text-body text-muted-foreground">
        Ask about your own payments, receipts and messages. Answers come from
        your records only.
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {SUGGESTIONS.map((question, index) => (
          <Chip
            key={question}
            question={question}
            index={index}
            disabled={disabled}
            onPick={onPick}
          />
        ))}
      </View>
    </View>
  );
}
