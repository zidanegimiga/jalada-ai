import { multipartBody } from "@jalada/sync";
import { useCallback } from "react";

import { useServices } from "@/composition/ServicesProvider";
import { useLedger } from "@/features/ledger/LedgerProvider";
import type { PickedFile } from "@/platform/ports";

export type Note = { text: string; problem: boolean };

export const NOTES = {
  saved: {
    text: "Saved on this phone. It goes to Jalada AI as soon as it can be reached.",
    problem: false,
  },
  sent: { text: "Sent. Jalada AI is reading it.", problem: false },
  offline: {
    text: "Could not reach Jalada AI. Check your connection and try again.",
    problem: true,
  },
  refused: {
    text: "Jalada AI could not take that. Try again in a moment.",
    problem: true,
  },
  messageNotAdded: {
    text: "That message could not be added.",
    problem: true,
  },
  photoNotAdded: {
    text: "That photo could not be added. Use a JPEG, PNG or WebP photo.",
    problem: true,
  },
} as const satisfies Record<string, Note>;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** A file name the server can read the type from, as the queue gives it. */
function receiptName(type: string): string {
  return `receipt.${EXTENSIONS[type] ?? "jpg"}`;
}

/** Sets one upload's parts apart; it only has to be absent from the photo itself. */
function uploadId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

/** The API's own words for why it said no, such as a file too big, or a plain fallback. */
async function refusal(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { error?: { message?: string } };
    if (data.error?.message) return data.error.message;
  } catch {
    // No JSON: fall back to the plain words.
  }
  return NOTES.refused.text;
}

/**
 * Adding a message or a photo, the same way from Home and from the Share menu. Where records
 * are kept on the phone it is queued here first and sent when Jalada AI can be reached;
 * otherwise it goes straight to the server (strategy, chosen by where records are kept).
 */
export function useAddEvidence() {
  const { api, files } = useServices();
  const { sync, kept } = useLedger();

  const post = useCallback(
    async (path: string, init: RequestInit): Promise<Note> => {
      let response: Response;
      try {
        response = await api.send(path, { method: "POST", ...init });
      } catch {
        // Only a request that never got an answer means the connection.
        return NOTES.offline;
      }
      if (response.ok) return NOTES.sent;
      return { text: await refusal(response), problem: true };
    },
    [api],
  );

  const addMessage = useCallback(
    async (text: string): Promise<Note> => {
      if (kept) {
        return sync.addChange("pasted_message", text)
          ? NOTES.saved
          : NOTES.messageNotAdded;
      }
      return post("/v1/evidence/text", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    },
    [kept, sync, post],
  );

  const addPhoto = useCallback(
    async (file: PickedFile): Promise<Note> => {
      if (kept) {
        // Kept and queued in one go, so the folder is never cleared in between.
        const uri = files.keep(file);
        if (sync.addChange("photo_receipt", { uri, type: file.type })) {
          return NOTES.saved;
        }
        files.keepOnly(sync.filesInUse());
        return NOTES.photoNotAdded;
      }
      // The body is built here from the photo's bytes, the same way the queue sends it,
      // since Expo's fetch does not read a file from React Native's FormData.
      let bytes: Uint8Array;
      try {
        bytes = await files.read(file.uri);
      } catch {
        return NOTES.photoNotAdded;
      }
      const { body, contentType } = multipartBody(
        uploadId(),
        {
          field: "file",
          uri: file.uri,
          name: receiptName(file.type),
          type: file.type,
        },
        bytes,
      );
      return post("/v1/evidence", {
        headers: { "Content-Type": contentType },
        body: body as unknown as BodyInit,
      });
    },
    [kept, sync, files, post],
  );

  return { addMessage, addPhoto };
}
