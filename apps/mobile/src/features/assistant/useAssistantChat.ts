import { useState } from "react";

import { useServices } from "@/composition/ServicesProvider";
import { useSession } from "@/features/auth/SessionProvider";
import { ApiFailed, SessionEnded } from "@/shared/api/api-client";

import { ask } from "./assistant-api";
import type { ChatMessage, Progress, Thread } from "./types";

const STARTING: Progress = { stage: "thinking", tool: null, label: null };

/**
 * One conversation: the messages so far, what the assistant is doing, and sending the next
 * question. A new conversation gets its id from the first answer, and `onAnswered` lets the
 * list of earlier conversations catch up.
 */
export function useAssistantChat(
  initial: Thread | null,
  onAnswered: () => void = () => {},
) {
  const { api } = useServices();
  const { ended } = useSession();
  const [threadId, setThreadId] = useState(initial?.id ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>(
    initial?.messages ?? [],
  );
  const [progress, setProgress] = useState<Progress | null>(null);
  // Lookups made so far in this turn, kept on show until the answer comes rather than
  // flashing past, since most take milliseconds.
  const [lookups, setLookups] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  /** False when the question was not sent, so the box can keep it. */
  async function send(question: string): Promise<boolean> {
    const text = question.trim();
    if (!text || progress) return false;
    setError(null);
    setLookups([]);
    setProgress(STARTING);
    const asked: ChatMessage = {
      role: "person",
      text,
      at: new Date().toISOString(),
    };
    setMessages((previous) => [...previous, asked]);
    try {
      await ask(api, text, threadId, (event) => {
        if (event.event === "progress") {
          const { label } = event.data;
          if (event.data.stage === "looking_up" && label) {
            setLookups((previous) => [...previous, label]);
          }
          setProgress(event.data);
        } else if (event.event === "answer") {
          setThreadId(event.data.thread_id);
          setMessages((previous) => [
            ...previous,
            {
              role: "assistant",
              text: event.data.text,
              at: new Date().toISOString(),
              actions: event.data.actions ?? [],
            },
          ]);
          onAnswered();
        } else {
          setError(event.data.message);
        }
      });
      return true;
    } catch (problem) {
      // Nothing was asked: take the question back off the list for the person to resend.
      setMessages((previous) => previous.filter((m) => m !== asked));
      if (problem instanceof SessionEnded) {
        await ended();
        return false;
      }
      setError(
        problem instanceof ApiFailed
          ? "Could not reach Jalada AI. Check your connection and try again."
          : problem instanceof Error
            ? problem.message
            : "The assistant did not answer.",
      );
      return false;
    } finally {
      setProgress(null);
      setLookups([]);
    }
  }

  return { threadId, messages, progress, lookups, error, send };
}
