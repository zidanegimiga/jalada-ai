import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { MOTION } from "@/shared/motion/motion";

import { ActionCard } from "../ActionCard";
import type { ChatMessage } from "../types";

/** One message: the person's on the right in dark ink, the assistant's on a card. */
export function MessageBubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "person";
  const actions = message.actions ?? [];
  return (
    <Animated.View
      entering={FadeInDown.duration(MOTION.normal).easing(MOTION.arrive)}
      className={`gap-2 ${mine ? "items-end" : "items-start"}`}
    >
      <View
        accessibilityLabel={`${mine ? "You" : "Jalada AI"}: ${message.text}`}
        className={`max-w-[85%] rounded-card px-4 py-3 ${
          mine
            ? "rounded-br-sm bg-foreground"
            : "rounded-bl-sm border border-border bg-card"
        }`}
      >
        <Text
          selectable
          className={`text-body ${mine ? "text-background" : "text-foreground"}`}
        >
          {message.text}
        </Text>
      </View>
      {actions.length > 0 && (
        <View className="w-[85%] gap-2">
          {actions.map((action) => (
            <ActionCard key={action.id} action={action} />
          ))}
        </View>
      )}
    </Animated.View>
  );
}
