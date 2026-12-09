import { useState } from "react";
import { Text, View } from "react-native";

import { useServices } from "@/composition/ServicesProvider";
import { useLedger } from "@/features/ledger/LedgerProvider";
import type { Picked, PickedFile } from "@/platform/ports";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";

type Note = { text: string; problem: boolean } | null;

const NOTES = {
  saved: {
    text: "Saved on this phone. It goes to Jalada AI as soon as it can be reached.",
    problem: false,
  },
  sent: { text: "Sent. Jalada AI is reading it.", problem: false },
  denied: {
    text: "Jalada AI needs the camera to take a photo of a receipt. You can allow it in the phone's settings, or choose a photo instead.",
    problem: true,
  },
  notAdded: {
    text: "That photo could not be added. Use a JPEG, PNG or WebP photo.",
    problem: true,
  },
  offline: {
    text: "Could not reach Jalada AI. Check your connection and try again.",
    problem: true,
  },
} as const;

/**
 * A photo of a receipt, from the camera or the phone's photos. Where records are kept on the
 * phone, the photo is copied into the app's own folder and sent when Jalada AI can be
 * reached; otherwise it goes straight to the server.
 */
export function AddPhoto() {
  const { photos, files, api } = useServices();
  const { sync, kept } = useLedger();
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: PickedFile): Promise<Note> {
    const form = new FormData();
    // React Native's FormData reads a file from its address.
    form.append("file", {
      uri: file.uri,
      name: "receipt.jpg",
      type: file.type,
    } as unknown as Blob);
    try {
      const response = await api.send("/v1/evidence", {
        method: "POST",
        body: form,
      });
      return response.ok ? NOTES.sent : NOTES.offline;
    } catch {
      return NOTES.offline;
    }
  }

  function keep(file: PickedFile): Note {
    const uri = files.keep(file);
    if (sync.addChange("photo_receipt", { uri, type: file.type })) {
      return NOTES.saved;
    }
    files.keepOnly(sync.filesInUse());
    return NOTES.notAdded;
  }

  async function add(pick: () => Promise<Picked>) {
    setBusy(true);
    setNote(null);
    try {
      const picked = await pick();
      if (picked.outcome === "denied") setNote(NOTES.denied);
      else if (picked.outcome === "picked") {
        setNote(kept ? keep(picked.file) : await upload(picked.file));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card tab="Add a receipt">
      <View className="flex-row flex-wrap gap-3">
        <Button onPress={() => void add(photos.takePhoto)} disabled={busy}>
          Take a photo
        </Button>
        <Button
          variant="outline"
          onPress={() => void add(photos.choosePhoto)}
          disabled={busy}
        >
          Choose a photo
        </Button>
      </View>
      {note && (
        <Text
          accessibilityRole={note.problem ? "alert" : "text"}
          accessibilityLiveRegion="polite"
          className={`text-small ${note.problem ? "text-destructive" : "text-muted-foreground"}`}
        >
          {note.text}
        </Text>
      )}
    </Card>
  );
}
