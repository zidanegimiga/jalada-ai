import { firstName, formatDay, signedAmount } from "@/shared/format/format";

test("amounts are signed by direction", () => {
  expect(signedAmount(245000, "out")).toBe("−KSh 2,450.00");
  expect(signedAmount(3500000, "in")).toBe("+KSh 35,000.00");
  expect(signedAmount(null, "in")).toBe("No amount");
});

test("days are read as calendar days", () => {
  expect(formatDay("2026-11-17")).toBe("17 Nov 2026");
  expect(formatDay(null)).toBe("No date");
});

test("the greeting uses the first name", () => {
  expect(firstName("Wanjiru Kamau")).toBe("Wanjiru");
  expect(firstName("  ")).toBe("there");
});
