import type { ReactNode } from "react";
import { Text, View } from "react-native";

const TONES = { plain: "bg-card", flax: "bg-secondary" } as const;

/**
 * The web app's folder card: a small tab with a label above a rounded panel, so phone and
 * web read as one product.
 */
export function Card({
  tab,
  tone = "plain",
  children,
}: {
  tab?: string;
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <View>
      {tab && (
        <View
          className={`self-start rounded-t-inset px-4 pt-2 pb-1 ${TONES[tone]}`}
        >
          <Text className="font-medium text-tiny uppercase tracking-wider text-foreground">
            {tab}
          </Text>
        </View>
      )}
      <View
        className={`gap-4 rounded-card p-card ${tab ? "rounded-tl-none" : ""} ${TONES[tone]}`}
      >
        {children}
      </View>
    </View>
  );
}
