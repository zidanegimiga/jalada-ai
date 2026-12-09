import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

/**
 * Shrinks something a little under the finger and springs it back on release, like the
 * web's active:scale-95, so every tap answers at once.
 */
export function usePressScale(to = 0.96) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));
  return {
    style,
    onPressIn: () => {
      if (!reduce) scale.set(withTiming(to, { duration: 90 }));
    },
    onPressOut: () => {
      scale.set(withSpring(1, { damping: 12, stiffness: 320, mass: 0.6 }));
    },
  };
}
