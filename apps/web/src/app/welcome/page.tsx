import type { Metadata } from "next";

import { Landing } from "@/features/landing";

export const metadata: Metadata = {
  title: "Jalada AI: your money, written down",
  description:
    "Forward your M-Pesa messages and receipts. Jalada AI keeps a record of where your money went, and has your numbers ready when you file with KRA.",
};

/** Shown at / to visitors who are not signed in (see proxy.ts). */
export default function WelcomePage() {
  return <Landing />;
}
