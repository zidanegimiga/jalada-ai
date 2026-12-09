import { Redirect, Tabs } from "expo-router";
import {
  BookOpen,
  Home,
  ListChecks,
  UserRound,
  type LucideIcon,
} from "lucide-react-native";
import { useColorScheme, type ColorValue } from "react-native";

import { useSession } from "@/features/auth/SessionProvider";
import { NATIVE_COLORS } from "@/shared/theme/colors";

function icon(Icon: LucideIcon) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon color={String(color)} size={size} />;
  }
  return TabIcon;
}

/** The four places, the same as the web app, along the bottom where a thumb reaches. */
export default function TabsLayout() {
  const session = useSession();
  const colors = NATIVE_COLORS[useColorScheme() === "dark" ? "dark" : "light"];
  if (session.status === "loading") return null;
  if (session.status === "signed-out") return <Redirect href="/sign-in" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.active,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontFamily: "Onest_500Medium", fontSize: 12 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: icon(Home) }}
      />
      <Tabs.Screen
        name="review"
        options={{ title: "Needs a look", tabBarIcon: icon(ListChecks) }}
      />
      <Tabs.Screen
        name="records"
        options={{ title: "Records", tabBarIcon: icon(BookOpen) }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: "Account", tabBarIcon: icon(UserRound) }}
      />
    </Tabs>
  );
}
