import { render, screen } from "@testing-library/react-native";

import { StateMessage } from "@/shared/components/StateMessage";

test("while loading, rows of placeholders say so to a screen reader", async () => {
  await render(<StateMessage loading problem={null} empty="Nothing yet." />);

  expect(
    screen.getByRole("progressbar", { name: "Loading" }),
  ).toBeOnTheScreen();
  expect(screen.queryByText("Nothing yet.")).toBeNull();
});

test("a problem is announced, and wins over the empty words", async () => {
  await render(
    <StateMessage
      loading={false}
      problem="Could not load."
      empty="Nothing yet."
    />,
  );

  expect(screen.getByRole("alert")).toHaveTextContent("Could not load.");
});
