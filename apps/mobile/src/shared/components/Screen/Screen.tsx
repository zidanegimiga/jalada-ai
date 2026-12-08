import type { ReactNode } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * One place in the app: its title and a column that scrolls. Pulling down refreshes it when
 * `onRefresh` is given, the way people expect on a phone.
 */
export function Screen({
  title,
  children,
  refreshing = false,
  onRefresh,
}: {
  title: string;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-section px-gutter pb-section pt-4"
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      >
        <Text
          accessibilityRole="header"
          className="font-bold text-display text-foreground"
        >
          {title}
        </Text>
        <View className="gap-section">{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
