// Reanimated runs animations on the UI thread, which Jest does not have, and version 4 does
// not load under Jest at all. This stands in for the parts the app uses: every animation
// lands on its end value at once, so tests see components as they settle.
import { Text, View } from "react-native";

type Shared<T> = { value: T; get(): T; set(next: T): void };

function useSharedValue<T>(initial: T): Shared<T> {
  const shared = {
    value: initial,
    get: () => shared.value,
    set: (next: T) => {
      shared.value = next;
    },
  };
  return shared;
}

const settle = <T,>(to: T) => to;
const builder = () => {
  const chain: Record<string, unknown> = {};
  for (const name of [
    "duration",
    "delay",
    "easing",
    "springify",
    "withInitialValues",
  ]) {
    chain[name] = () => chain;
  }
  return chain;
};

const Animated = {
  View,
  Text,
  createAnimatedComponent: <C,>(component: C) => component,
};

export default Animated;
export const useAnimatedStyle = (style: () => object) => style();
export { useSharedValue };
export const useAnimatedKeyboard = () => ({
  height: useSharedValue(0),
  state: useSharedValue(0),
});
export const useReducedMotion = () => false;
export const withTiming = settle;
export const withSpring = settle;
export const withRepeat = settle;
export const withSequence = (...steps: unknown[]) => steps.at(-1);
export const withDelay = (_ms: number, to: unknown) => to;
export const Easing = {
  bezier: () => (t: number) => t,
  linear: (t: number) => t,
  out: (f: unknown) => f,
};
export const FadeIn = builder();
export const FadeInDown = builder();
export const FadeInUp = builder();
export const FadeOutUp = builder();
export const FadeOutDown = builder();
export const FadeOut = builder();
export const ZoomIn = builder();
export const LinearTransition = builder();
export const ReduceMotion = {
  System: "system",
  Always: "always",
  Never: "never",
};
