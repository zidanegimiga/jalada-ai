import { useColorScheme } from "react-native";

import { NATIVE_COLORS, type NativeColors } from "./colors";

/** The plain colour values for the phone's light or dark setting. */
export function useNativeColors(): NativeColors {
  return NATIVE_COLORS[useColorScheme() === "dark" ? "dark" : "light"];
}
