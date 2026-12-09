import { Text } from "react-native";

import { useSession } from "@/features/auth/SessionProvider";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";
import { Screen } from "@/shared/components/Screen";

/** Who is signed in on this phone, and signing out. */
export function AccountScreen() {
  const session = useSession();
  if (session.status !== "signed-in") return null;
  return (
    <Screen title="Account">
      <Card tab="Signed in">
        <Text className="font-bold text-title text-foreground">
          {session.account.name}
        </Text>
        <Text className="text-body text-muted-foreground">
          {session.account.email}
        </Text>
      </Card>
      <Card>
        <Text className="text-body text-foreground">
          Signing out ends the session on this phone. Your records stay safe
          on Jalada AI.
        </Text>
        <Button variant="outline" onPress={() => void session.signOut()}>
          Sign out
        </Button>
      </Card>
    </Screen>
  );
}
