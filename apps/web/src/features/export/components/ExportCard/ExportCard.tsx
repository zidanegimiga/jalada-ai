"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { ActionLink } from "@/shared/components/ActionButton";
import { FolderCard } from "@/shared/components/FolderCard";
import { Select } from "@/shared/components/Select";

/** Download one tax year (1 January to 31 December) as an Excel file for filing. */
export function ExportCard({
  currentYear,
  defaultYear,
}: {
  currentYear: number;
  defaultYear: number;
}) {
  const years = [currentYear, currentYear - 1, currentYear - 2];
  const [year, setYear] = useState(defaultYear);

  return (
    <FolderCard
      tab="Tax return"
      tone="flax"
      aria-labelledby="export-heading"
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
      <Select
        label="Year"
        options={years.map((option) => ({
          value: String(option),
          label: String(option),
        }))}
        value={String(year)}
        onValueChange={(next) => setYear(Number(next))}
      />
      <ActionLink href={`/v1/exports/${year}.xlsx`} download icon={Download}>
        Download {year} (Excel)
      </ActionLink>
    </FolderCard>
  );
}
