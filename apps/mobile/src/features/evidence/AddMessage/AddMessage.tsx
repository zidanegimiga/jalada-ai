import { useState } from "react";
import Animated, { FadeInUp } from "react-native-reanimated";

import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";
import { TextField } from "@/shared/components/TextField";
import { MOTION } from "@/shared/motion/motion";

import { useAddEvidence, type Note } from "../useAddEvidence";

/** The API's own limit for pasted text. */
const MAX_CHARACTERS = 5000;

/** Paste an M-Pesa or bank message. */
export function AddMessage() {
  const { addMessage } = useAddEvidence();
  const [text, setText] = useState("");
  const [note, setNote] = useState<Note | null>(null);
  const [sending, setSending] = useState(false);

  async function add() {
    const message = text.trim();
    if (!message) return;
    setSending(true);
    const result = await addMessage(message);
    setSending(false);
    setNote(result);
    if (!result.problem) setText("");
  }

  return (
    <Card tab="Add a message">
      <TextField
        accessibilityLabel="M-Pesa or bank message"
        value={text}
        onChangeText={setText}
        multiline
        maxLength={MAX_CHARACTERS}
        placeholder="Paste an M-Pesa or bank message"
        className="min-h-24 bg-background p-3 text-body"
        textAlignVertical="top"
      />
      <Button onPress={() => void add()} disabled={!text.trim() || sending}>
        {sending ? "Sending" : "Add message"}
      </Button>
      {note && <NoteText note={note} />}
    </Card>
  );
}

/** What happened to the last thing added, read out when it changes. */
export function NoteText({ note }: { note: Note }) {
  return (
    <Animated.Text
      key={note.text}
      entering={FadeInUp.duration(MOTION.normal).easing(MOTION.arrive)}
      accessibilityRole={note.problem ? "alert" : "text"}
      accessibilityLiveRegion="polite"
      className={`text-small ${note.problem ? "text-destructive" : "text-muted-foreground"}`}
    >
      {note.text}
    </Animated.Text>
  );
}
