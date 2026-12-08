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
 * Reads one path of the API as the signed-in person. A session the server no longer accepts
 * signs the person out on the phone too, instead of showing an error.
 */
export function useApiQuery<T>(path: string): Query<T> {
  const { api } = useServices();
  const { ended } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.get<T>(path));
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
  }, [api, ended, path]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, problem, loading, refresh };
}
