import { FolderCard } from "@/shared/components/FolderCard";
import { Label } from "@/shared/components/Label";
import { Skeleton } from "@/shared/components/Skeleton";

/** ExportCard's shape while the years load: the same words, with the controls held back. */
export function ExportCardSkeleton() {
  return (
    <FolderCard
      tab="Tax return"
      tone="flax"
      aria-labelledby="export-heading"
      aria-busy="true"
      className="gap-3"
    >
      <h2 id="export-heading" className="text-title">
        Your KRA summary
      </h2>
      <p className="opacity-75">
        A year of your records in one Excel file, grouped the way the KRA iTax
        return asks for them. Use it to file, or give it to whoever files for
        you.
      </p>
      <Label>Year</Label>
      <Skeleton className="h-12" />
      <Skeleton className="h-14 rounded-full" />
    </FolderCard>
  );
}
