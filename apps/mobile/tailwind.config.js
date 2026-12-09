// The web app's palette, type scale and spacing (apps/web/src/app/globals.css), so both apps
// look like one product. Colours switch with the phone's light or dark setting.
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: "media",
  theme: {
    extend: {
      colors: {
        background: "rgb(var(--background) / <alpha-value>)",
        foreground: "rgb(var(--foreground) / <alpha-value>)",
        card: "rgb(var(--card) / <alpha-value>)",
        primary: "rgb(var(--primary) / <alpha-value>)",
        "primary-foreground": "rgb(var(--primary-foreground) / <alpha-value>)",
        secondary: "rgb(var(--secondary) / <alpha-value>)",
        "secondary-foreground":
          "rgb(var(--secondary-foreground) / <alpha-value>)",
        muted: "rgb(var(--muted) / <alpha-value>)",
        "muted-foreground": "rgb(var(--muted-foreground) / <alpha-value>)",
        border: "rgb(var(--border) / <alpha-value>)",
        destructive: "rgb(var(--destructive) / <alpha-value>)",
        "money-in": "rgb(var(--money-in) / <alpha-value>)",
        emphasis: "rgb(var(--emphasis) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["Onest_400Regular"],
        medium: ["Onest_500Medium"],
        bold: ["Onest_700Bold"],
      },
      fontSize: {
        tiny: ["12px", "16px"],
        small: ["14px", "20px"],
        body: ["16px", "24px"],
        lead: ["18px", "26px"],
        title: ["20px", "28px"],
        amount: ["24px", "32px"],
        display: ["36px", "40px"],
      },
      borderRadius: { card: "24px", inset: "16px", control: "12px" },
      spacing: { gutter: "16px", card: "20px", section: "24px", tap: "44px" },
    },
  },
};
