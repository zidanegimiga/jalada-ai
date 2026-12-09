/**
 * The colours that native parts need as plain values, such as the navigation pill and text
 * box placeholders, which className cannot reach. They match src/global.css and the web
 * app's tokens.
 */
export const NATIVE_COLORS = {
  light: {
    background: "#F4F3E8",
    card: "#FFFFFA",
    text: "#000000",
    muted: "#4A4B41",
    border: "#D6D5C2",
    active: "#A84A17",
    primary: "#EB712E",
    onPrimary: "#000000",
    flax: "#FDF2A0",
    /** The navigation pill: black on ivory, as on the web. */
    pill: "#000000",
    onPill: "#F4F3E8",
    pillRing: "rgba(0, 0, 0, 0.1)",
  },
  dark: {
    background: "#0C0C0A",
    card: "#181816",
    text: "#FEFFF6",
    muted: "#B4B5A8",
    border: "#2D2D29",
    active: "#EB712E",
    primary: "#EB712E",
    onPrimary: "#000000",
    flax: "#FDF2A0",
    pill: "#1F1F1C",
    onPill: "#FEFFF6",
    pillRing: "rgba(255, 255, 255, 0.12)",
  },
} as const;

export type NativeColors = (typeof NATIVE_COLORS)["light" | "dark"];
