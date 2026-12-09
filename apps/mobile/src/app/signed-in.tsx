import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";

import { useSession } from "@/features/auth/SessionProvider";
import { SIGNED_IN_LINK } from "@/features/auth/sign-in-request";

/**
 * Where the `jalada://signed-in` link lands when the system opens the app with it, instead
 * of handing it back to the browser session that is waiting for it.
 */
export default function SignedIn() {
  const { code, state } = useLocalSearchParams<{
    code?: string;
    state?: string;
  }>();
  const session = useSession();

  useEffect(() => {
    if (session.status !== "signed-out" || !session.waiting || !code || !state)
      return;
    const query = `code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
    void session.finish(`${SIGNED_IN_LINK}?${query}`);
  }, [code, state, session]);

  if (session.status === "signed-in") return <Redirect href="/" />;
  if (session.status === "signed-out" && !session.waiting)
    return <Redirect href="/sign-in" />;
  return null;
}
