import "../global.css";

import {
  Onest_400Regular,
  Onest_500Medium,
  Onest_700Bold,
  useFonts,
} from "@expo-google-fonts/onest";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { expoServices } from "@/composition/expo-services";
import { ServicesProvider } from "@/composition/ServicesProvider";
import { SessionProvider } from "@/features/auth/SessionProvider";
import { LedgerProvider } from "@/features/ledger/LedgerProvider";

void SplashScreen.preventAutoHideAsync();

/** The composition root: builds the services once, then every place in the app uses them. */
export default function RootLayout() {
  const [services] = useState(expoServices);
  const [fontsLoaded, fontsFailed] = useFonts({
    Onest_400Regular,
    Onest_500Medium,
    Onest_700Bold,
  });
  const ready = fontsLoaded || fontsFailed !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ServicesProvider services={services}>
        <SessionProvider>
          <LedgerProvider>
            <StatusBar style="auto" />
            <Stack
              screenOptions={{
                headerShown: false,
                // Pages slide in from the right and can be swiped back, on both phones.
                animation: "ios_from_right",
                contentStyle: { backgroundColor: "transparent" },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
              <Stack.Screen name="sign-in" options={{ animation: "fade" }} />
            </Stack>
          </LedgerProvider>
        </SessionProvider>
      </ServicesProvider>
    </SafeAreaProvider>
  );
}
