import Link from "next/link";

import { FolderCard } from "@/shared/components/FolderCard";

const STEPS = [
  {
    title: "Add a message or receipt",
    text: "Paste an M-Pesa or bank message, or add a photo or PDF of a receipt.",
  },
  {
    title: "Jalada AI reads it",
    text: "It picks out the amount, the date and who it was with. Anything it is not sure of waits under Needs a look for you.",
  },
  {
    title: "It becomes a record",
    text: "Your records show where your money went each month, and your KRA summary is ready when it is time to file.",
  },
];

// Made up, so nobody's real payment is ever shown.
const EXAMPLE =
  "SKE3H8Q2LM Confirmed. Ksh2,450.00 paid to NAIVAS WESTGATE on 14/11/26 at 6:42 PM.";

/**
 * What someone sees before they have added anything: what the app does, in three steps,
 * and what to add first. Empty totals and charts would only say "nothing yet".
 */
export function FirstVisit({ telegram }: { telegram: boolean }) {
  return (
    <FolderCard
      tab="Start here"
      tone="flax"
      aria-labelledby="first-visit-heading"
      className="gap-5"
    >
      <div className="flex flex-col gap-2">
        <h2 id="first-visit-heading" className="text-title">
          Start with one message
        </h2>
        <p className="max-w-[60ch] opacity-80">
          Jalada AI keeps a record of where your money went, so you do not have
          to write it down. Add one M-Pesa message or receipt to see how it
          works.
        </p>
      </div>
      <ol className="flex flex-col gap-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-small text-background"
            >
              {index + 1}
            </span>
            <span className="flex flex-col gap-1">
              <span className="font-medium">{step.title}</span>
              <span className="text-small opacity-80">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-1">
        <p className="text-small font-medium">
          An M-Pesa message looks like this:
        </p>
        <p className="rounded-card bg-background/60 p-3 font-mono text-small break-words">
          {EXAMPLE}
        </p>
      </div>
      {telegram && (
        <p className="text-small opacity-80">
          On your phone? You can forward messages to Jalada AI in Telegram
          instead.{" "}
          <Link href="/account" className="underline underline-offset-4">
            Link Telegram on your Account page
          </Link>
          .
        </p>
      )}
    </FolderCard>
  );
}
