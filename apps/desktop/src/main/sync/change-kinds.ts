import type { ChangeKind } from "./kind-types";
import { entryCategory } from "./kinds/entry-category";
import { pastedMessage } from "./kinds/pasted-message";

export type { ChangeKind, ChangeRequest } from "./kind-types";

/** Payloads come back from the database untyped; each kind only ever reads its own. */
function registered<Payload>(kind: ChangeKind<Payload>): ChangeKind<unknown> {
  return kind as ChangeKind<unknown>;
}

/** Every kind of change that can be made on this computer, by name. */
export const CHANGE_KINDS: Record<string, ChangeKind<unknown>> = {
  pasted_message: registered(pastedMessage),
  entry_category: registered(entryCategory),
};
