import { Redirect } from "expo-router";

import { SignInScreen } from "@/features/auth/SignInScreen";
import { useSession } from "@/features/auth/SessionProvider";

export default function SignIn() {
  const session = useSession();
  if (session.status === "signed-in") return <Redirect href="/" />;
  return <SignInScreen />;
}
