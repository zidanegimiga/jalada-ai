import type { ChangeKind } from "../kind-types";

/** The API's own limit for pasted text. */
const MAX_PASTE_CHARACTERS = 5000;
const SUMMARY_CHARACTERS = 80;

type PastedMessage = { text: string };

/** An M-Pesa message, or any payment text, pasted in to be read like one sent from the web. */
export const pastedMessage: ChangeKind<PastedMessage> = {
  accept: (input) => {
    const text = typeof input === "string" ? input.trim() : "";
    return text && text.length <= MAX_PASTE_CHARACTERS ? { text } : null;
  },
  summary: ({ text }) => {
    const line = text.replace(/\s+/g, " ");
    return line.length > SUMMARY_CHARACTERS
      ? `${line.slice(0, SUMMARY_CHARACTERS - 1)}…`
      : line;
  },
  request: ({ text }) => ({
    method: "POST",
    path: "/v1/evidence/text",
    body: { text },
  }),
};
