import { Text, View } from "react-native";

import { Card } from "@/shared/components/Card";

const STEPS = [
  {
    title: "Add a message or receipt",
    text: "Paste an M-Pesa or bank message, or add a photo or PDF of a receipt.",
  },
  {
    title: "Jalada AI reads it",
    text: "It picks out the amount, the date and who it was with. Anything it is not sure of waits under Needs a look for you.",
  },
  {
    title: "It becomes a record",
    text: "Your records show where your money went each month, and your KRA summary is ready when it is time to file.",
  },
];

// Made up, so nobody's real payment is ever shown. The same example as the web app.
const EXAMPLE =
  "SKE3H8Q2LM Confirmed. Ksh2,450.00 paid to NAIVAS WESTGATE on 14/11/26 at 6:42 PM.";

/**
 * What someone sees before they have added anything: what the app does, in three steps,
 * and what to add first. Empty totals would only say "nothing yet".
 */
export function FirstVisit() {
  return (
    <Card tab="Start here" tone="flax">
      <View className="gap-2">
        <Text
          accessibilityRole="header"
          className="font-bold text-title text-foreground"
        >
          Start with one message
        </Text>
        <Text className="text-body text-foreground opacity-80">
          Jalada AI keeps a record of where your money went, so you do not have
          to write it down. Add one M-Pesa message or receipt to see how it
          works.
        </Text>
      </View>
      <View className="gap-4">
        {STEPS.map((step, index) => (
          <View key={step.title} className="flex-row gap-3">
            <View className="size-8 items-center justify-center rounded-full bg-foreground">
              <Text className="font-bold text-small text-background">
                {index + 1}
              </Text>
            </View>
            <View className="flex-1 gap-1">
              <Text className="font-medium text-body text-foreground">
                {step.title}
              </Text>
              <Text className="text-small text-foreground opacity-80">
                {step.text}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <View className="gap-1">
        <Text className="font-medium text-small text-foreground">
          An M-Pesa message looks like this:
        </Text>
        <Text className="rounded-inset bg-background/60 p-3 text-small text-foreground">
          {EXAMPLE}
        </Text>
      </View>
    </Card>
  );
}
