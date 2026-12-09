import { useState } from "react";
import { Text, TextInput } from "react-native";

import { useServices } from "@/composition/ServicesProvider";
import { useLedger } from "@/features/ledger/LedgerProvider";
import { Button } from "@/shared/components/Button";
import { Card } from "@/shared/components/Card";

/** The API's own limit for pasted text. */
const MAX_CHARACTERS = 5000;

type Note = { text: string; problem: boolean } | null;

/**
 * Paste an M-Pesa or bank message. Where records are kept on the phone it is saved here
 * first and sent when Jalada AI can be reached; otherwise it goes straight to the server.
 */
export function AddMessage() {
  const { api } = useServices();
  const { sync, kept } = useLedger();
  const [text, setText] = useState("");
  const [note, setNote] = useState<Note>(null);
  const [sending, setSending] = useState(false);

  async function add() {
    const message = text.trim();
    if (!message) return;
    if (kept) {
      const saved = sync.addChange("pasted_message", message);
      setNote(
        saved
          ? {
              text: "Saved on this phone. It goes to Jalada AI as soon as it can be reached.",
              problem: false,
            }
          : { text: "That message could not be added.", problem: true },
      );
      if (saved) setText("");
      return;
    }
    setSending(true);
    try {
      const response = await api.send("/v1/evidence/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: message }),
      });
      if (!response.ok) throw new Error(String(response.status));
      setText("");
      setNote({ text: "Sent. Jalada AI is reading it.", problem: false });
    } catch {
      setNote({
        text: "Could not reach Jalada AI. Check your connection and try again.",
        problem: true,
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <Card tab="Add a message">
      <TextInput
        accessibilityLabel="M-Pesa or bank message"
        value={text}
        onChangeText={setText}
        multiline
        maxLength={MAX_CHARACTERS}
        placeholder="Paste an M-Pesa or bank message"
        className="min-h-24 rounded-control border border-border bg-background p-3 text-body text-foreground"
        textAlignVertical="top"
      />
      <Button onPress={() => void add()} disabled={!text.trim() || sending}>
        {sending ? "Sending" : "Add message"}
      </Button>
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
