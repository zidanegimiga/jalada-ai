import type { Metadata } from "next";

import { APP_WORDS } from "@/features/desktop/app-words";
import { DesktopSignIn } from "@/features/desktop/components/DesktopSignIn";
import { readDesktopRequest } from "@/features/desktop/desktop-sign-in";

import { PageHeader } from "../../_components/PageHeader";

export const metadata: Metadata = { title: "Sign in on the phone app" };

/** Opened by the phone app in the browser, where the person is already signed in. */
export default async function PhoneSignInPage({
  searchParams,
}: PageProps<"/phone/sign-in">) {
  const request = readDesktopRequest(await searchParams);
  return (
    <div className="mx-auto flex w-full max-w-content flex-col gap-section">
      <PageHeader title={APP_WORDS.phone.title} />
      <DesktopSignIn request={request} app="phone" />
    </div>
  );
}
