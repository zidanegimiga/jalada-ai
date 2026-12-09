import Animated, { FadeIn } from "react-native-reanimated";

import { MOTION } from "@/shared/motion/motion";

import { SkeletonList } from "../Skeleton";

/** What a list shows while it loads, when it failed, or when there is nothing in it. */
export function StateMessage({
  loading,
  problem,
  empty,
}: {
  loading: boolean;
  problem: string | null;
  empty: string;
}) {
  if (loading) {
    return <SkeletonList />;
  }
  return (
    <Animated.Text
      entering={FadeIn.duration(MOTION.normal)}
      accessibilityRole={problem ? "alert" : "text"}
      className={`text-body ${problem ? "text-destructive" : "text-muted-foreground"}`}
    >
      {problem ?? empty}
    </Animated.Text>
  );
}
