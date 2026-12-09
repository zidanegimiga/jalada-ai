import { Check } from "lucide-react-native";
import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInUp,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { MOTION } from "@/shared/motion/motion";
import { useNativeColors } from "@/shared/theme/useNativeColors";

import type { Progress } from "../types";

/** What the assistant is doing, in a few words, while the person waits. */
export function describe(progress: Progress): string {
  if (progress.stage === "looking_up") return progress.label ?? "Looking it up";
  if (progress.stage === "checking") return "Checking the figures";
  return "Thinking";
}

/** One of three dots that rise and fall in turn, like someone typing. */
function Dot({ index }: { index: number }) {
  const reduce = useReducedMotion();
  const lift = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    lift.set(
      withDelay(
        index * 140,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 320, easing: MOTION.arrive }),
            withTiming(0, { duration: 320, easing: MOTION.arrive }),
          ),
          -1,
        ),
      ),
    );
  }, [index, reduce, lift]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.35 + 0.65 * lift.get(),
    transform: [{ translateY: -3 * lift.get() }],
  }));
  return (
    <Animated.View style={style} className="size-1.5 rounded-full bg-primary" />
  );
}

/**
 * Quiet lines under the conversation while a turn runs: each lookup made so far, then what
 * is happening now. Screen readers hear each change.
 */
export function Thinking({
  progress,
  lookups,
}: {
  progress: Progress | null;
  lookups: string[];
}) {
  const colors = useNativeColors();
  if (!progress) return null;
  const now = progress.stage === "looking_up" ? null : describe(progress);
  return (
    <Animated.View
      entering={FadeIn.duration(MOTION.fast)}
      exiting={FadeOut.duration(MOTION.fast)}
      accessibilityLiveRegion="polite"
      accessibilityRole="progressbar"
      accessibilityLabel={now ?? lookups.at(-1) ?? "Thinking"}
      className="gap-1.5"
    >
      {lookups.map((label, index) => {
        const running =
          progress.stage === "looking_up" && index === lookups.length - 1;
        return (
          <Animated.View
            key={index}
            entering={FadeInUp.duration(MOTION.normal).easing(MOTION.arrive)}
            className="flex-row items-center gap-2"
          >
            {running ? <Dots /> : <Check color={colors.muted} size={14} />}
            <Text className="text-small text-muted-foreground">{label}</Text>
          </Animated.View>
        );
      })}
      {now && (
        <View className="flex-row items-center gap-2">
          <Dots />
          <Text className="text-small text-muted-foreground">{now}</Text>
        </View>
      )}
    </Animated.View>
  );
}

function Dots() {
  return (
    <View className="w-[14px] flex-row items-center justify-between">
      <Dot index={0} />
      <Dot index={1} />
      <Dot index={2} />
    </View>
  );
}
