import { screen } from "@testing-library/react-native";

import { HomeScreen } from "@/features/home/HomeScreen";

import {
  ACCOUNT,
  FakeBrowser,
  json,
  stateOf,
  testServices,
} from "../support/fakes";
import { renderWithServices } from "../support/render";

async function signedIn(evidence: () => Response) {
  const browser = new FakeBrowser(
    (page) => `jalada://signed-in?code=c&state=${stateOf(page)}`,
  );
  const services = testServices(
    {
      "/v1/auth/device/token": () => json({ token: "t", user: ACCOUNT }),
      "/v1/evidence": evidence,
    },
    browser,
  );
  await services.auth.signIn();
  return services;
}

test("someone with nothing added yet is shown where to start", async () => {
  await renderWithServices(
    <HomeScreen />,
    await signedIn(() => json({ items: [] })),
  );

  expect(await screen.findByText("Start with one message")).toBeOnTheScreen();
  expect(screen.getByText("Hello, Wanjiru")).toBeOnTheScreen();
});

test("once something is added, Home lists it with how far it got", async () => {
  const item = {
    id: "e1",
    source: "web",
    kind: "mpesa_message",
    status: "needs_review",
    content_type: "text/plain",
    size_bytes: 80,
    received_at: "2026-11-14T15:42:00Z",
  };
  await renderWithServices(
    <HomeScreen />,
    await signedIn(() => json({ items: [item] })),
  );

  expect(await screen.findByText("Recent")).toBeOnTheScreen();
  expect(screen.getByText("Message")).toBeOnTheScreen();
  expect(screen.getByText("Needs a look")).toBeOnTheScreen();
  expect(screen.queryByText("Start with one message")).toBeNull();
});

test("when the server cannot be reached, Home says so in plain words", async () => {
  await renderWithServices(
    <HomeScreen />,
    await signedIn(() => new Response(null, { status: 503 })),
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Could not reach Jalada AI/,
  );
});
