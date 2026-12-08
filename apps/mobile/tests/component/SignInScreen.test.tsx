import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { SignInScreen } from "@/features/auth/SignInScreen";

import {
  ACCOUNT,
  FakeBrowser,
  json,
  stateOf,
  testServices,
} from "../support/fakes";
import { renderWithServices } from "../support/render";

const TOKEN = {
  "/v1/auth/device/token": () => json({ token: "t", user: ACCOUNT }),
};

test("explains that sign-in happens on the website", async () => {
  await renderWithServices(<SignInScreen />, testServices(TOKEN));

  expect(
    await screen.findByRole("button", { name: "Sign in" }),
  ).toBeOnTheScreen();
  expect(
    screen.getByText(/You sign in on the Jalada AI website/),
  ).toBeOnTheScreen();
});

test("after the browser closes, a pasted link finishes signing in", async () => {
  const browser = new FakeBrowser();
  const services = testServices(TOKEN, browser);
  await renderWithServices(<SignInScreen />, services);

  await fireEvent.press(await screen.findByRole("button", { name: "Sign in" }));
  const field = await screen.findByLabelText("Sign-in link");
  const state = stateOf(browser.pages[0] ?? "");
  await fireEvent.changeText(
    field,
    `jalada://signed-in?code=one-time&state=${state}`,
  );
  await fireEvent.press(screen.getByRole("button", { name: "Use this link" }));

  await waitFor(() =>
    expect(services.auth.current()?.name).toBe("Wanjiru Kamau"),
  );
});

test("a link that does not answer this sign-in says so", async () => {
  await renderWithServices(<SignInScreen />, testServices(TOKEN));

  await fireEvent.press(await screen.findByRole("button", { name: "Sign in" }));
  await fireEvent.changeText(
    await screen.findByLabelText("Sign-in link"),
    "jalada://signed-in?code=a&state=b",
  );
  await fireEvent.press(screen.getByRole("button", { name: "Use this link" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "That link does not answer a sign-in from this app.",
  );
});
