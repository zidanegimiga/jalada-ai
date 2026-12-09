import { useRouter } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSession } from "@/features/auth/SessionProvider";
import { usePressScale } from "@/shared/motion/usePressScale";

const MARK = require("../../../../assets/mark.webp");

/** Up to two capital letters from a name: "Wanjiru Kamau" becomes "WK". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words.at(-1)] : words;
  return letters.map((word) => word?.[0]?.toUpperCase() ?? "").join("") || "?";
}

/** Shrinks a little under the finger and springs back, like the web's active:scale-95. */
function Squeeze({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const press = usePressScale(0.94);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
    >
      <Animated.View style={press.style}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * The bar at the top of every place, as on the web: the mark, which goes Home, and the
 * person's initials, which open their account. It stays put while places slide beneath it.
 */
export function AppHeader() {
  const session = useSession();
  const router = useRouter();
  const name = session.status === "signed-in" ? session.account.name : "";
  return (
    <SafeAreaView
      edges={["top"]}
      className="border-b border-border bg-background"
    >
      <View className="h-16 flex-row items-center px-gutter">
        <View className="mr-auto">
          <Squeeze label="Jalada AI, home" onPress={() => router.navigate("/")}>
            <Image source={MARK} className="size-tap rounded-control" />
          </Squeeze>
        </View>
        <Squeeze label="Account" onPress={() => router.push("/account")}>
          <View className="size-tap items-center justify-center rounded-full bg-primary">
            <Text className="font-bold text-small text-primary-foreground">
              {initials(name)}
            </Text>
          </View>
        </Squeeze>
      </View>
    </SafeAreaView>
  );
}
