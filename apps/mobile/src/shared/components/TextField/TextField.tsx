import { useState } from "react";
import { TextInput, useColorScheme, type TextInputProps } from "react-native";

import { NATIVE_COLORS } from "@/shared/theme/colors";

/**
 * Every text box in the app. Placeholders use the muted text colour, as on the web, since
 * React Native's own grey is unreadable on ivory; the cursor and the border while typing are
 * pumpkin, so it is clear where the words go.
 */
export function TextField({
  className = "",
  onFocus,
  onBlur,
  ...props
}: TextInputProps) {
  const colors = NATIVE_COLORS[useColorScheme() === "dark" ? "dark" : "light"];
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      selectionColor={colors.active}
      cursorColor={colors.active}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      className={`rounded-control border font-sans text-foreground ${focused ? "border-primary" : "border-border"} ${className}`}
      {...props}
    />
  );
}
