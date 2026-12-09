import { useRouter } from "expo-router";
import { BottomTabBarHeightContext } from "expo-router/js-tabs";
import { ChevronLeft } from "lucide-react-native";
import { Children, useContext, type ReactNode } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Appear } from "@/shared/motion/Appear";
import { useNativeColors } from "@/shared/theme/useNativeColors";

/** How close to the end, in points, counts as reaching it. */
const END_DISTANCE = 400;

/**
 * One place in the app: its title and a column that scrolls. Pulling down refreshes it when
 * `onRefresh` is given, the way people expect on a phone. Inside the places the header is
 * above and the navigation pill below, so the column leaves room for the pill; a page on its
 * own, such as Account, gets a back bar instead.
 */
export function Screen({
  title,
  children,
  refreshing = false,
  onRefresh,
  onEndReached,
  back,
}: {
  title: string;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Called when the person scrolls near the end, to show more. */
  onEndReached?: () => void;
  /** For a page outside the places: what the back button says. */
  back?: string;
}) {
  const pill = useContext(BottomTabBarHeightContext);
  const insets = useSafeAreaInsets();
  const colors = useNativeColors();
  const inPlaces = pill !== undefined;
  return (
    <SafeAreaView
      edges={inPlaces ? [] : ["top"]}
      className="flex-1 bg-background"
    >
      {back && <BackBar label={back} />}
      <ScrollView
        contentContainerClassName="gap-section px-gutter pt-4"
        contentContainerStyle={{
          paddingBottom: (inPlaces ? pill : insets.bottom) + 32,
        }}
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
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
              progressBackgroundColor={colors.card}
            />
          ) : undefined
        }
      >
        <Appear>
          <Text
            accessibilityRole="header"
            className="font-bold text-display text-foreground"
          >
            {title}
          </Text>
        </Appear>
        <View className="gap-section">
          {Children.toArray(children).map((child, index) => (
            <Appear
              key={(child as { key?: string }).key ?? index}
              index={index + 1}
            >
              {child}
            </Appear>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function BackBar({ label }: { label: string }) {
  const router = useRouter();
  const colors = useNativeColors();
  return (
    <View className="h-16 flex-row items-center border-b border-border px-gutter">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() =>
          router.canGoBack() ? router.back() : router.navigate("/")
        }
        className="min-h-tap flex-row items-center gap-1 rounded-control pr-3 active:opacity-70"
      >
        <ChevronLeft color={colors.text} size={22} />
        <Text className="font-medium text-body text-foreground">{label}</Text>
      </Pressable>
    </View>
  );
}
