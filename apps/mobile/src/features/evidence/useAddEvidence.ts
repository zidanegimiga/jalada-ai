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
  messageNotAdded: {
    text: "That message could not be added.",
    problem: true,
  },
  photoNotAdded: {
    text: "That photo could not be added. Use a JPEG, PNG or WebP photo.",
    problem: true,
  },
} as const satisfies Record<string, Note>;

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
      try {
        const response = await api.send(path, { method: "POST", ...init });
        return response.ok ? NOTES.sent : NOTES.offline;
      } catch {
        return NOTES.offline;
      }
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
      const form = new FormData();
      // React Native's FormData reads a file from its address.
      form.append("file", {
        uri: file.uri,
        name: "receipt",
        type: file.type,
      } as unknown as Blob);
      return post("/v1/evidence", { body: form });
    },
    [kept, sync, files, post],
  );

  return { addMessage, addPhoto };
}
