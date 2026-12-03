import "server-only";

import { cache } from "react";

import { apiGet } from "@/shared/api/server-api";

import type { EvidenceItem } from "../api/evidence.api";

/** One request per page, however many parts of the page ask. */
export const getRecentEvidence = cache(async (): Promise<EvidenceItem[]> => {
  return (await apiGet<{ items: EvidenceItem[] }>("/v1/evidence"))?.items ?? [];
});
