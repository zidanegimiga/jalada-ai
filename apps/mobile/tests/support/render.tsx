import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import type { Services } from "@/composition/services";
import { ServicesProvider } from "@/composition/ServicesProvider";
import { SessionProvider } from "@/features/auth/SessionProvider";
import { LedgerProvider } from "@/features/ledger/LedgerProvider";

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

/** Renders a screen with the providers the app wraps it in, using test services. */
export async function renderWithServices(ui: ReactElement, services: Services) {
  return await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <ServicesProvider services={services}>
        <SessionProvider>
          <LedgerProvider>{ui}</LedgerProvider>
        </SessionProvider>
      </ServicesProvider>
    </SafeAreaProvider>,
  );
}
