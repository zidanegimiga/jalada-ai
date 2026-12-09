import { useState } from "react";
import { Text } from "react-native";

import { useApiQuery } from "@/composition/useApiQuery";
import { ConsentCard } from "@/features/assistant/ConsentCard";
import type { ModelConsent } from "@/features/assistant/types";

import { useSession } from "@/features/auth/SessionProvider";
import { useLedger } from "@/features/ledger/LedgerProvider";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";
import { Screen } from "@/shared/components/Screen";

/** Who is signed in on this phone, whether records are kept on it, and signing out. */
export function AccountScreen() {
  const session = useSession();
  const { kept, problem } = useLedger();
  const consent = useApiQuery<ModelConsent>("/v1/account/model-consent");
  const [changed, setChanged] = useState<ModelConsent | null>(null);
  const reading = changed ?? consent.data;
  if (session.status !== "signed-in") return null;
  return (
    <Screen title="Account" back="Back">
      <Card tab="Signed in">
        <Text className="font-bold text-title text-foreground">
          {session.account.name}
        </Text>
        <Text className="text-body text-muted-foreground">
          {session.account.email}
        </Text>
      </Card>
      <Card tab="On this phone">
        <Text className="text-body text-foreground">
          {kept
            ? "Your records are kept on this phone, encrypted, so you can read them and add to them offline. They are only as safe as the phone's own lock."
            : (problem ?? "Your records are read from Jalada AI.")}
        </Text>
      </Card>
      {reading?.required && (
        <ConsentCard consent={reading} place="account" onChange={setChanged} />
      )}
      <Card>
        <Text className="text-body text-foreground">
          Signing out ends the session on this phone and deletes the records
          kept on it. They stay safe on Jalada AI.
        </Text>
        <Button variant="outline" onPress={() => void session.signOut()}>
          Sign out
        </Button>
      </Card>
    </Screen>
  );
}
