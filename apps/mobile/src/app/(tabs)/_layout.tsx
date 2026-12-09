import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { View } from "react-native";

import { AppHeader } from "@/features/account/AppHeader";
import { useAssistantOn } from "@/features/assistant/useAssistantOn";
import { useSession } from "@/features/auth/SessionProvider";
import { useWaitingCount } from "@/features/review/useWaitingCount";
import { NavPill } from "@/shared/components/NavPill";
import { PLACE_TRANSITION } from "@/shared/motion/motion";
import { PLACES, placesFor } from "@/shared/navigation/places";

/**
 * The places, as on the web app: the header above, which stays put, and the navigation pill
 * below, with each place sliding in from the side the person moved towards.
 */
export default function TabsLayout() {
  const session = useSession();
  if (session.status === "loading") return null;
  if (session.status === "signed-out") return <Redirect href="/sign-in" />;
  return <Places />;
}

function Places() {
  const waiting = useWaitingCount();
  const shown = placesFor(useAssistantOn());
  return (
    <View className="flex-1 bg-background">
      <AppHeader />
      <Tabs
        tabBar={(props) => (
          <NavPill {...props} places={shown} badges={{ review: waiting }} />
        )}
        screenOptions={{
          headerShown: false,
          animation: "shift",
          ...PLACE_TRANSITION,
          sceneStyle: { backgroundColor: "transparent" },
        }}
      >
        {PLACES.map((place) => (
          <Tabs.Screen
            key={place.name}
            name={place.name}
            options={{ title: place.label }}
          />
        ))}
      </Tabs>
    </View>
  );
}
