import { useEffect, useState } from "react";
import { Text } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";

import { useServices } from "@/composition/ServicesProvider";
import type { SharedItem } from "@/platform/ports";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";
import { MOTION } from "@/shared/motion/motion";

import { NoteText } from "../AddMessage";
import { useAddEvidence, type Note } from "../useAddEvidence";

function describe(items: SharedItem[]): string {
  const photos = items.filter((item) => item.kind === "file").length;
  const texts = items.length - photos;
  const parts = [
    texts === 1 ? "a message" : texts > 1 ? `${texts} messages` : "",
    photos === 1 ? "a photo" : photos > 1 ? `${photos} photos` : "",
  ].filter(Boolean);
  return parts.join(" and ");
}

/**
 * What another app shared into Jalada AI, such as an M-Pesa message from the Messages app.
 * Nothing is added until the person says so, since a Share menu is easy to tap by mistake.
 */
export function SharedItems() {
  const { share } = useServices();
  const { addMessage, addPhoto } = useAddEvidence();
  const [items, setItems] = useState<SharedItem[]>([]);
  const [note, setNote] = useState<Note | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(
    () =>
      share.listen((received) => {
        setItems(received);
        setNote(null);
      }),
    [share],
  );

  async function add() {
    setAdding(true);
    let last: Note | null = null;
    for (const item of items) {
      last =
        item.kind === "text"
          ? await addMessage(item.text)
          : await addPhoto(item.file);
      if (last.problem) break;
    }
    setAdding(false);
    setNote(last);
    if (last && !last.problem) {
      setItems([]);
      share.clear();
    }
  }

  function notNow() {
    setItems([]);
    share.clear();
  }

  if (items.length === 0) return note ? <NoteText note={note} /> : null;
  const first = items.find((item) => item.kind === "text");
  return (
    <Animated.View
      entering={FadeInDown.duration(MOTION.slow).easing(MOTION.arrive)}
      exiting={FadeOut.duration(MOTION.fast)}
    >
      <Card tab="Shared with Jalada AI" tone="flax">
        <Text className="text-body text-foreground">
          Add {describe(items)} to your records?
        </Text>
        {first?.kind === "text" && (
          <Text
            numberOfLines={4}
            className="rounded-inset bg-background/60 p-3 text-small text-foreground"
          >
            {first.text}
          </Text>
        )}
        <Button onPress={() => void add()} disabled={adding}>
          {adding ? "Adding" : "Add"}
        </Button>
        <Button variant="outline" onPress={notNow} disabled={adding}>
          Not now
        </Button>
        {note && <NoteText note={note} />}
      </Card>
    </Animated.View>
  );
}
