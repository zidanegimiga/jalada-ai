import { useApiQuery } from "@/composition/useApiQuery";

import type { ThreadSummary } from "./types";

/**
 * The person's conversations, latest first. The API only answers where the assistant is
 * switched on, so a list at all is what puts Ask in the navigation.
 */
export function useThreads() {
  return useApiQuery<ThreadSummary[]>("/v1/assistant/threads");
}

/** Whether the assistant is switched on for this account. */
export function useAssistantOn(): boolean {
  return useThreads().data !== null;
}
