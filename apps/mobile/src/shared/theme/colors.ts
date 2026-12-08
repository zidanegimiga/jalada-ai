/**
 * The few colours that native parts need as plain values, such as the tab bar, which
 * className cannot reach. They match src/global.css.
 */
export const NATIVE_COLORS = {
  light: {
    background: "#F4F3E8",
    card: "#FFFFFA",
    text: "#000000",
    muted: "#4A4B41",
    border: "#D6D5C2",
    active: "#A84A17",
  },
  dark: {
    background: "#0C0C0A",
    card: "#181816",
    text: "#FEFFF6",
    muted: "#B4B5A8",
    border: "#2D2D29",
    active: "#EB712E",
  },
} as const;
