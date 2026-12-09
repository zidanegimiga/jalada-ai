import type { ChangeKind } from "../kind-types";

/** What the API reads, by the file's own first bytes as well as this type. */
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** A photo or PDF of a receipt, kept on this device until the server has it. */
export type PhotoReceipt = { uri: string; type: string };

function accept(input: unknown): PhotoReceipt | null {
  const p = (input ?? {}) as Partial<Record<keyof PhotoReceipt, unknown>>;
  const fits =
    typeof p.uri === "string" &&
    p.uri.length > 0 &&
    p.uri.length <= 2000 &&
    typeof p.type === "string" &&
    p.type in TYPES;
  return fits ? { uri: p.uri as string, type: p.type as string } : null;
}

/** Adding a receipt photo or PDF, read like one uploaded on the web (decision 0036). */
export const photoReceipt: ChangeKind<PhotoReceipt> = {
  accept,
  summary: ({ type }) =>
    type === "application/pdf" ? "A PDF of a receipt" : "A photo of a receipt",
  request: ({ uri, type }) => ({
    method: "POST",
    path: "/v1/evidence",
    file: { field: "file", uri, name: `receipt.${TYPES[type]}`, type },
  }),
  files: ({ uri }) => [uri],
};
