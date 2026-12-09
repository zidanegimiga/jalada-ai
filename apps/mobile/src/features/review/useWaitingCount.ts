import { useApiQuery } from "@/composition/useApiQuery";
import { useLedger } from "@/features/ledger/LedgerProvider";

/**
 * How many payments wait under Needs a look, for the badge in the navigation. Those confirmed
 * on this phone but not yet sent no longer count.
 */
export function useWaitingCount(): number {
  const { sync, kept, revision } = useLedger();
  const queue = useApiQuery<{ items: { entry: { id: string } | null }[] }>(
    "/v1/review",
    revision,
  );
  const confirmedHere = new Set(
    kept
      ? sync
          .waiting("entry_confirm")
          .map((payload) => (payload as { entryId: string }).entryId)
      : [],
  );
  return (queue.data?.items ?? []).filter(
    (item) => item.entry && !confirmedHere.has(item.entry.id),
  ).length;
}
