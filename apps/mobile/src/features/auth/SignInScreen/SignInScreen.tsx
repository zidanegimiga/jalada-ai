import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";

import { useSession } from "../SessionProvider";

/**
 * Signing in happens in the browser, on the web app, so passwords, Google and later passkeys
 * all work the same way (decision 0031). If the browser cannot open the app again, the
 * person pastes the link the web app shows.
 */
export function SignInScreen() {
  const session = useSession();
  const [link, setLink] = useState("");
  const waiting = session.status === "signed-out" && session.waiting;
  const problem = session.status === "signed-out" ? session.problem : null;

  return (
    <SafeAreaView className="flex-1 justify-center gap-section bg-background px-gutter">
      <View className="gap-2">
        <Text
          accessibilityRole="header"
          className="font-bold text-display text-foreground"
        >
          Jalada AI
        </Text>
        <Text className="text-lead text-foreground">
          Forward your M-Pesa messages and receipts. Jalada AI keeps a record of
          where your money went, and has your numbers ready when you file with
          KRA.
        </Text>
      </View>
      <Card>
        <Text className="text-body text-muted-foreground">
          You sign in on the Jalada AI website. Your browser opens, then brings
          you back here.
        </Text>
        <Button
          onPress={() => void session.signIn()}
          disabled={session.status === "loading"}
        >
          {waiting ? "Open the browser again" : "Sign in"}
        </Button>
        {problem && (
          <Text
            accessibilityRole="alert"
            className="text-body text-destructive"
          >
            {problem}
          </Text>
        )}
      </Card>
      {waiting && (
        <Card tab="Did the app not open?">
          <Text className="text-body text-foreground">
            Copy the sign-in link the website shows, and paste it here. It works
            once, for two minutes.
          </Text>
          <TextInput
            accessibilityLabel="Sign-in link"
            value={link}
            onChangeText={setLink}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="jalada://signed-in?..."
            className="min-h-tap rounded-control border border-border bg-background px-3 text-small text-foreground"
          />
          <Button
            variant="outline"
            onPress={() => void session.finish(link)}
            disabled={!link}
          >
            Use this link
          </Button>
        </Card>
      )}
    </SafeAreaView>
  );
}
