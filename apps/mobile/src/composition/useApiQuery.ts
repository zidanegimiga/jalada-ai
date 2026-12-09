import { useCallback, useEffect, useState } from "react";

import { useSession } from "@/features/auth/SessionProvider";
import { SessionEnded } from "@/shared/api/api-client";

import { useServices } from "./ServicesProvider";

export type Query<T> = {
  data: T | null;
  /** Plain words for the screen when it failed, or null. */
  problem: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
};

/**
 * Reads one path of the API as the signed-in person, again whenever `reload` changes. A session the server no longer accepts
 * signs the person out on the phone too, instead of showing an error.
 */
export function useApiQuery<T>(path: string, reload: unknown = null): Query<T> {
  const { api } = useServices();
  const { ended } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Every answer lands here, from the first read or a refresh.
  const settle = useCallback(
    async (reading: Promise<T>) => {
      try {
        setData(await reading);
        setProblem(null);
      } catch (error) {
        if (error instanceof SessionEnded) {
          await ended();
          return;
        }
        setProblem(
          "Could not reach Jalada AI. Check your connection and pull down to try again.",
        );
      } finally {
        setLoading(false);
      }
    },
    [ended],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    await settle(api.get<T>(path));
  }, [api, path, settle]);

  // Loading starts true, so the first read only sets state once the answer is in. An
  // answer for a path the screen has moved away from is dropped.
  useEffect(() => {
    let current = true;
    const reading = api.get<T>(path);
    reading.then(
      () => current && void settle(reading),
      () => current && void settle(reading),
    );
    return () => {
      current = false;
    };
    // `reload` reads the path again when it changes, such as after a change was sent.
  }, [api, path, settle, reload]);

  return { data, problem, loading, refresh };
}
