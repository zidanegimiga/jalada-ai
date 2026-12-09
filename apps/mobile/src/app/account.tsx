import { Redirect } from "expo-router";

import { AccountScreen } from "@/features/account/AccountScreen";
import { useSession } from "@/features/auth/SessionProvider";

/** Opened from the initials in the header; slides in over the places, as a page does. */
export default function Account() {
  const session = useSession();
  if (session.status === "signed-out") return <Redirect href="/sign-in" />;
  return <AccountScreen />;
}
