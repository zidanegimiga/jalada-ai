import { useState } from "react";
import { View } from "react-native";

import { useServices } from "@/composition/ServicesProvider";
import type { Picked } from "@/platform/ports";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";

import { NoteText } from "../AddMessage";
import { useAddEvidence, type Note } from "../useAddEvidence";

const DENIED: Note = {
  text: "Jalada AI needs the camera to take a photo of a receipt. You can allow it in the phone's settings, or choose a photo instead.",
  problem: true,
};

/** A photo of a receipt, from the camera or the phone's photos. */
export function AddPhoto() {
  const { photos } = useServices();
  const { addPhoto } = useAddEvidence();
  const [note, setNote] = useState<Note | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(pick: () => Promise<Picked>) {
    setBusy(true);
    setNote(null);
    try {
      const picked = await pick();
      if (picked.outcome === "denied") setNote(DENIED);
      else if (picked.outcome === "picked")
        setNote(await addPhoto(picked.file));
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
      {note && <NoteText note={note} />}
    </Card>
  );
}
