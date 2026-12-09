import { SessionEnded, type ApiClient } from "@/shared/api/api-client";

import type { AssistantEvent, ModelConsent, SuggestedAction } from "./types";

/**
 * Splits server-sent events out of the text read so far. Returns the complete events and
 * what is left over, which is the start of an event still arriving.
 */
export function readEvents(buffer: string): {
  events: AssistantEvent[];
  rest: string;
} {
  const blocks = buffer.replace(/\r\n/g, "\n").split("\n\n");
  const rest = blocks.pop() ?? "";
  const events: AssistantEvent[] = [];
  for (const block of blocks) {
    let name = "";
    let data = "";
    for (const line of block.split("\n")) {
      if (line.startsWith("event: ")) name = line.slice(7);
      else if (line.startsWith("data: ")) data += line.slice(6);
    }
    if (!name || !data) continue;
    try {
      events.push({ event: name, data: JSON.parse(data) } as AssistantEvent);
    } catch {
      // A broken event is skipped; the answer or an error still ends the stream.
    }
  }
  return { events, rest };
}

async function refusal(response: Response, fallback: string): Promise<string> {
  const data = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return data?.error?.message ?? fallback;
}

/**
 * Asks the assistant and calls `onEvent` for each event as it arrives, reading the answer
 * as it streams in. Problems before the stream starts, such as too many questions, are
 * thrown with the API's own words.
 */
export async function ask(
  api: ApiClient,
  question: string,
  threadId: string | null,
  onEvent: (event: AssistantEvent) => void,
): Promise<void> {
  const response = await api.send("/v1/assistant/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({ question, thread_id: threadId }),
  });
  if (response.status === 401) throw new SessionEnded();
  if (!response.ok) {
    throw new Error(
      await refusal(response, "The assistant did not answer. Try again."),
    );
  }
  const reader = response.body?.getReader();
  if (!reader) {
    // Without a stream, the whole answer arrives at once.
    readEvents((await response.text()) + "\n\n").events.forEach(onEvent);
    return;
  }
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const read = readEvents(buffer + decoder.decode(value, { stream: true }));
    buffer = read.rest;
    read.events.forEach(onEvent);
  }
  readEvents(buffer + decoder.decode() + "\n\n").events.forEach(onEvent);
}

/** The person's answer to a suggested change. Confirming makes it; the result comes back. */
export async function decide(
  api: ApiClient,
  actionId: string,
  decision: "confirm" | "decline",
): Promise<SuggestedAction> {
  const response = await api.send(
    `/v1/assistant/actions/${encodeURIComponent(actionId)}/${decision}`,
    { method: "POST" },
  );
  if (response.status === 401) throw new SessionEnded();
  if (!response.ok) {
    throw new Error(await refusal(response, "That did not save. Try again."));
  }
  return (await response.json()) as SuggestedAction;
}

/** Agree to reading with AI, or take it back. The API answers with the new state. */
export async function setModelConsent(
  api: ApiClient,
  agree: boolean,
): Promise<ModelConsent> {
  const response = await api.send("/v1/account/model-consent", {
    method: agree ? "POST" : "DELETE",
  });
  if (response.status === 401) throw new SessionEnded();
  if (!response.ok) throw new Error("That did not save. Try again.");
  return (await response.json()) as ModelConsent;
}
