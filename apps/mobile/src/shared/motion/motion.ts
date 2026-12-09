import { Animated, Easing as NativeEasing } from "react-native";
import { Easing } from "react-native-reanimated";

/**
 * The web app's motion, in one place for the phone (its page-transitions.css). Things arrive
 * fast and settle softly; the navigation highlight overshoots a little and springs back.
 */
export const MOTION = {
  /** Arriving: a quick start that settles slowly, cubic-bezier(0.16, 1, 0.3, 1). */
  arrive: Easing.bezier(0.16, 1, 0.3, 1),
  /** The navigation highlight: a small overshoot, cubic-bezier(0.34, 1.4, 0.64, 1). */
  glide: Easing.bezier(0.34, 1.4, 0.64, 1),
  /** Leaving: picks up speed as it goes. */
  leave: Easing.bezier(0.4, 0, 1, 1),
  fast: 160,
  normal: 260,
  slow: 420,
  highlight: 500,
} as const;

/**
 * Moving between the places in the navigation. The new place slides in from the side the
 * person moved towards and the old one slides the other way, both fading, the same as the
 * web app. It runs on the native thread.
 */
export const PLACE_TRANSITION = {
  transitionSpec: {
    animation: "timing" as const,
    config: {
      duration: 380,
      easing: NativeEasing.bezier(0.16, 1, 0.3, 1),
    },
  },
  sceneStyleInterpolator: ({
    current,
  }: {
    current: { progress: Animated.Value };
  }) => ({
    sceneStyle: {
      opacity: current.progress.interpolate({
        inputRange: [-1, -0.5, 0, 0.5, 1],
        outputRange: [0, 0.2, 1, 0.2, 0],
      }),
      transform: [
        {
          translateX: current.progress.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [-56, 0, 56],
          }),
        },
      ],
    },
  }),
};
