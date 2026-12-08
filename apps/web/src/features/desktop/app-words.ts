import { Laptop, Smartphone, type LucideIcon } from "lucide-react";

/** Which of Jalada AI's apps is asking to sign in through the browser. */
export type AppKind = "desktop" | "phone";

type AppWords = {
  title: string;
  Icon: LucideIcon;
  asks: string;
  onlyIf: string;
  notFromApp: string;
  opening: string;
  linkLabel: string;
};

/** The same sign-in, described for the app that asked, so nobody allows the wrong one. */
export const APP_WORDS: Record<AppKind, AppWords> = {
  desktop: {
    title: "Sign in on this computer",
    Icon: Laptop,
    asks: "The Jalada AI desktop app on this computer wants to sign in as you. It keeps an encrypted copy of your records on this computer, so you can use them offline.",
    onlyIf: "Only allow this if you just chose Sign in in the desktop app.",
    notFromApp:
      "This link did not come from the Jalada AI desktop app. Open the app and choose Sign in there.",
    opening:
      "Opening the Jalada AI desktop app. Once it says you are signed in, you can close this tab.",
    linkLabel: "Sign-in link for the desktop app",
  },
  phone: {
    title: "Sign in on this phone",
    Icon: Smartphone,
    asks: "The Jalada AI app on this phone wants to sign in as you, so you can see your records and add messages and receipts from the app.",
    onlyIf: "Only allow this if you just chose Sign in in the Jalada AI app.",
    notFromApp:
      "This link did not come from the Jalada AI app. Open the app and choose Sign in there.",
    opening:
      "Taking you back to the Jalada AI app. Once it says you are signed in, you can close this page.",
    linkLabel: "Sign-in link for the app",
  },
};
