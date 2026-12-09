import { fireEvent, render, screen } from "@testing-library/react-native";

import { TextField } from "@/shared/components/TextField";
import { NATIVE_COLORS } from "@/shared/theme/colors";

test("placeholders use the muted text colour, so they can be read", async () => {
  await render(<TextField accessibilityLabel="Search" placeholder="Search" />);

  expect(screen.getByLabelText("Search").props.placeholderTextColor).toBe(
    NATIVE_COLORS.light.muted,
  );
});

test("focus still reaches the screen that owns the field", async () => {
  const focused = jest.fn();
  await render(<TextField accessibilityLabel="Search" onFocus={focused} />);

  await fireEvent(screen.getByLabelText("Search"), "focus");

  expect(focused).toHaveBeenCalled();
});
