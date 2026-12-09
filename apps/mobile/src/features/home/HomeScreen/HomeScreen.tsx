import { Text } from "react-native";

import { useApiQuery } from "@/composition/useApiQuery";
import { useSession } from "@/features/auth/SessionProvider";
import { ChangesPanel } from "@/features/changes/ChangesPanel";
import { useLedger } from "@/features/ledger/LedgerProvider";
import { AddMessage } from "@/features/evidence/AddMessage";
import { AddPhoto } from "@/features/evidence/AddPhoto";
import { RecentList, type EvidenceItem } from "@/features/evidence/RecentList";
import { SharedItems } from "@/features/evidence/SharedItems";
import { Screen } from "@/shared/components/Screen";
import { StateMessage } from "@/shared/components/StateMessage";
import { firstName } from "@/shared/format/format";

import { FirstVisit } from "../FirstVisit";

/**
 * Before anything has been added, what the app does and where to start take the place of
 * a list that would only say "nothing yet". After that, what was added most recently.
 */
export function HomeScreen() {
  const session = useSession();
  const ledger = useLedger();
  const recent = useApiQuery<{ items: EvidenceItem[] }>("/v1/evidence");
  const name =
    session.status === "signed-in" ? firstName(session.account.name) : "there";
  const items = recent.data?.items ?? null;

  return (
    <Screen
      title={`Hello, ${name}`}
      refreshing={recent.loading && items !== null}
      onRefresh={() => {
        void recent.refresh();
        void ledger.sync.pull();
      }}
    >
      <SharedItems />
      <AddPhoto />
      <AddMessage />
      <ChangesPanel />
      {items === null ? (
        <StateMessage
          loading={recent.loading}
          problem={recent.problem}
          empty=""
        />
      ) : items.length === 0 ? (
        <FirstVisit />
      ) : (
        <>
          <Text
            accessibilityRole="header"
            className="font-bold text-title text-foreground"
          >
            Recent
          </Text>
          <RecentList items={items} />
        </>
      )}
    </Screen>
  );
}
