import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

/** A soft block that breathes where something is still loading, as on the web. */
export function Skeleton({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const glow = useSharedValue(1);
  useEffect(() => {
    if (!reduce)
      glow.set(withRepeat(withTiming(0.45, { duration: 900 }), -1, true));
  }, [reduce, glow]);
  const style = useAnimatedStyle(() => ({ opacity: glow.get() }));
  return (
    <Animated.View style={style}>
      <View className={`rounded-control bg-muted ${className}`} />
    </Animated.View>
  );
}

/** Rows of a list that is still on its way. */
export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <View
      accessible
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
      className="gap-3 rounded-card border border-border bg-card p-4"
    >
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} className="flex-row items-center gap-3">
          <View className="flex-1 gap-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </View>
          <Skeleton className="h-4 w-16" />
        </View>
      ))}
    </View>
  );
}
