const SHILLINGS = new Intl.NumberFormat("en-KE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const DAY = new Intl.DateTimeFormat("en-KE", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const MOMENT = new Intl.DateTimeFormat("en-KE", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Nairobi",
});

/** 125000 cents as "KSh 1,250.00". Amounts stay whole cents until they are shown. */
export function formatKsh(cents: number): string {
  return `KSh ${SHILLINGS.format(cents / 100)}`;
}

/** "+KSh 35,000.00" for money in, "−KSh 2,450.00" for money out. */
export function signedAmount(
  cents: number | null,
  direction: string | null,
): string {
  if (cents === null) return "No amount";
  const sign = direction === "in" ? "+" : direction === "out" ? "−" : "";
  return `${sign}${formatKsh(cents)}`;
}

/** "17 Nov 2026" from "2026-11-17", read as a calendar day, not a moment in time. */
export function formatDay(isoDate: string | null): string {
  if (!isoDate) return "No date";
  const [year, month, date] = isoDate.split("-").map(Number);
  if (!year || !month || !date) return "No date";
  return DAY.format(new Date(Date.UTC(year, month - 1, date)));
}

/** A moment, such as when a message arrived, in Nairobi time. */
export function formatMoment(isoMoment: string): string {
  return MOMENT.format(new Date(isoMoment));
}

/** "Wanjiru" from "Wanjiru Kamau", for a friendly greeting. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "there";
}
