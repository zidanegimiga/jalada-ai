import { fireEvent, render, screen } from "@testing-library/react-native";
import type { BottomTabBarProps } from "expo-router/js-tabs";

import { initials } from "@/features/account/AppHeader";
import { NavPill } from "@/shared/components/NavPill";
import { PLACES, placesFor } from "@/shared/navigation/places";

function pill(index: number, badges: Record<string, number> = {}) {
  const navigateToTab = jest.fn();
  const emit = jest.fn(() => ({ defaultPrevented: false }));
  const routes = PLACES.map((p) => ({ key: `${p.name}-key`, name: p.name }));
  const props = {
    state: { index, routes },
    descriptors: {},
    emitter: { emit },
    navigateToTab,
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  } as unknown as BottomTabBarProps;
  return {
    navigateToTab,
    emit,
    view: render(<NavPill {...props} places={PLACES} badges={badges} />),
  };
}

test("shows the places in order, with the current one selected", async () => {
  await pill(2).view;

  const tabs = screen.getAllByRole("tab");
  expect(tabs.map((tab) => tab.props.accessibilityLabel)).toEqual([
    "Home",
    "Needs a look",
    "Records",
    "Ask",
  ]);
  expect(screen.getByRole("tab", { name: "Records" })).toBeSelected();
  expect(screen.getByRole("tab", { name: "Home" })).not.toBeSelected();
});

test("tapping another place goes there, and tapping the current one does not", async () => {
  const { navigateToTab, view } = pill(0);
  await view;

  await fireEvent.press(screen.getByRole("tab", { name: "Records" }));
  await fireEvent.press(screen.getByRole("tab", { name: "Home" }));

  expect(navigateToTab).toHaveBeenCalledTimes(1);
  expect(navigateToTab).toHaveBeenCalledWith("records-key");
});

test("what waits under Needs a look shows as a badge and is read out", async () => {
  await pill(0, { review: 3 }).view;

  expect(
    screen.getByRole("tab", { name: "Needs a look, 3 waiting" }),
  ).toBeOnTheScreen();
  expect(screen.getByText("3")).toBeOnTheScreen();
});

test("Ask is only offered where the assistant is switched on", () => {
  expect(placesFor(false).map((place) => place.label)).toEqual([
    "Home",
    "Needs a look",
    "Records",
  ]);
  expect(placesFor(true).at(-1)?.label).toBe("Ask");
});

test("initials come from the first and last names", () => {
  expect(initials("Wanjiru Kamau")).toBe("WK");
  expect(initials("Achieng Mary Otieno")).toBe("AO");
  expect(initials("Juma")).toBe("J");
  expect(initials("  ")).toBe("?");
});
