import type { ChangeKind } from "./kind-types";
import { entryCategory } from "./kinds/entry-category";
import { entryConfirm } from "./kinds/entry-confirm";
import { pastedMessage } from "./kinds/pasted-message";
import { photoReceipt } from "./kinds/photo-receipt";

export type { ChangeKind, ChangeRequest, FileUpload } from "./kind-types";

/** Payloads come back from the database untyped; each kind only ever reads its own. */
function registered<Payload>(kind: ChangeKind<Payload>): ChangeKind<unknown> {
  return kind as ChangeKind<unknown>;
}

/** Every kind of change that can be made on this device, by name. */
export const CHANGE_KINDS: Record<string, ChangeKind<unknown>> = {
  pasted_message: registered(pastedMessage),
  entry_category: registered(entryCategory),
  entry_confirm: registered(entryConfirm),
  photo_receipt: registered(photoReceipt),
};
