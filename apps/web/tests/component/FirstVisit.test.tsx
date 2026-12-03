import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FirstVisit } from "@/app/(app)/_components/FirstVisit";

describe("FirstVisit", () => {
  it("says what the app does and the three steps, in order", () => {
    render(<FirstVisit telegram={false} />);

    expect(
      screen.getByRole("heading", { name: "Start with one message" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining("Add a message or receipt"),
      expect.stringContaining("Jalada AI reads it"),
      expect.stringContaining("It becomes a record"),
    ]);
    expect(screen.getByText(/SKE3H8Q2LM Confirmed/)).toBeInTheDocument();
  });

  it("offers Telegram only to people who could link it", () => {
    const { rerender } = render(<FirstVisit telegram={false} />);
    expect(screen.queryByRole("link", { name: /Telegram/ })).toBeNull();

    rerender(<FirstVisit telegram />);
    expect(screen.getByRole("link", { name: /Link Telegram/ })).toHaveAttribute(
      "href",
      "/account",
    );
  });
});
