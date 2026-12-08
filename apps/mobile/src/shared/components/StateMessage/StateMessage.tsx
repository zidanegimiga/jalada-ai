import { ActivityIndicator, Text, View } from "react-native";

/** What a list shows while it loads, when it failed, or when there is nothing in it. */
export function StateMessage({
  loading,
  problem,
  empty,
}: {
  loading: boolean;
  problem: string | null;
  empty: string;
}) {
  if (loading) {
    return (
      <View className="items-center py-section">
        <ActivityIndicator accessibilityLabel="Loading" />
      </View>
    );
  }
  return (
    <Text
      accessibilityRole={problem ? "alert" : "text"}
      className={`text-body ${problem ? "text-destructive" : "text-muted-foreground"}`}
    >
      {problem ?? empty}
    </Text>
  );
}
