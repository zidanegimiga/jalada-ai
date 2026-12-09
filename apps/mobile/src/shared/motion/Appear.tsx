import type { ReactNode } from "react";
import Animated, {
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { MOTION } from "./motion";

/**
 * Rises into place when it first appears, a beat after the one before it, so a screen
 * builds up top to bottom instead of popping in at once. Reanimated follows the phone's
 * reduce motion setting, which shows it at once instead.
 */
export function Appear({
  index = 0,
  children,
}: {
  index?: number;
  children: ReactNode;
}) {
  return (
    <Animated.View
      entering={FadeInDown.duration(MOTION.slow)
        .easing(MOTION.arrive)
        .delay(Math.min(index, 6) * 60)}
      layout={LinearTransition.duration(MOTION.normal).easing(MOTION.arrive)}
    >
      {children}
    </Animated.View>
  );
}
