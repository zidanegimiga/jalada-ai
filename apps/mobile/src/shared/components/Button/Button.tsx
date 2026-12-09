import type { ReactNode } from "react";
import { Pressable, Text } from "react-native";
import Animated from "react-native-reanimated";

import { usePressScale } from "@/shared/motion/usePressScale";

const VARIANTS = {
  primary: { box: "bg-primary", label: "text-primary-foreground" },
  outline: {
    box: "border border-border bg-transparent",
    label: "text-foreground",
  },
} as const;

/** A button at least 44 points tall, so it is easy to hit with a thumb. */
export function Button({
  children,
  onPress,
  variant = "primary",
  disabled = false,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  disabled?: boolean;
  /** What a screen reader says, when the words on the button need more to be clear. */
  label?: string;
}) {
  const style = VARIANTS[variant];
  const press = usePressScale();
  return (
    <Animated.View style={press.style}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        className={`min-h-tap items-center justify-center rounded-control px-5 active:opacity-90 ${style.box} ${disabled ? "opacity-50" : ""}`}
      >
        <Text className={`font-bold text-body ${style.label}`}>{children}</Text>
      </Pressable>
    </Animated.View>
  );
}
