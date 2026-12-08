"use client";

import Link from "next/link";
import { useState } from "react";

import { Button, buttonVariants } from "@/shared/components/Button";
import { FormError } from "@/shared/components/FormError";

import { HandBack } from "../HandBack";

import { requestDesktopCode } from "../../api/desktop.api";
import { APP_WORDS, type AppKind } from "../../app-words";
import { backToApp, type DesktopRequest } from "../../desktop-sign-in";

type Step = "asking" | "sending";

/**
 * Asks before signing the desktop or phone app in as the person (decisions 0029 and 0031).
 * Allowing it makes a one-time code and opens the app with it; the code is useless without
 * the app's secret.
 */
export function DesktopSignIn({
  request,
  app = "desktop",
}: {
  request: DesktopRequest | null;
  app?: AppKind;
}) {
  const words = APP_WORDS[app];
  const [step, setStep] = useState<Step>("asking");
  const [error, setError] = useState<string | null>(null);
  // The link back to the app, once the person has allowed it.
  const [handBack, setHandBack] = useState<string | null>(null);

  if (!request) {
    return <p className="text-muted-foreground">{words.notFromApp}</p>;
  }

  async function allow(desktop: DesktopRequest) {
    setStep("sending");
    setError(null);
    try {
      const code = await requestDesktopCode(desktop.challenge);
      const link = backToApp(code, desktop.state);
      setHandBack(link);
      window.location.href = link;
    } catch {
      setError("That did not work. Go back to the app and try again.");
      setStep("asking");
    }
  }

  if (handBack) return <HandBack link={handBack} app={app} />;

  return (
    <section className="flex flex-col gap-4 rounded-card bg-card p-card">
      <span className="grid size-14 place-items-center rounded-card bg-secondary text-secondary-foreground">
        <words.Icon aria-hidden="true" className="size-icon-lg" />
      </span>
      <p className="text-lead">{words.asks}</p>
      <p className="text-muted-foreground">{words.onlyIf}</p>
      <FormError message={error} />
      <div className="flex flex-wrap gap-3">
        <Button
          size="lg"
          onClick={() => void allow(request)}
          disabled={step === "sending"}
        >
          Allow
        </Button>
        <Link
          href="/"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Not now
        </Link>
      </div>
    </section>
  );
}
