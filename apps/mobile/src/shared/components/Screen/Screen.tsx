import type { ReactNode } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** How close to the end, in points, counts as reaching it. */
const END_DISTANCE = 400;

/**
 * One place in the app: its title and a column that scrolls. Pulling down refreshes it when
 * `onRefresh` is given, the way people expect on a phone.
 */
export function Screen({
  title,
  children,
  refreshing = false,
  onRefresh,
  onEndReached,
}: {
  title: string;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Called when the person scrolls near the end, to show more. */
  onEndReached?: () => void;
}) {
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="gap-section px-gutter pb-section pt-4"
        scrollEventThrottle={200}
        onScroll={({
          nativeEvent: { layoutMeasurement, contentOffset, contentSize },
        }) => {
          if (
            onEndReached &&
            layoutMeasurement.height + contentOffset.y >=
              contentSize.height - END_DISTANCE
          ) {
            onEndReached();
          }
        }}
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
