import { useState } from "react";

import type { Category, LocalEntry } from "@shared/records";

import { day, signedAmount } from "./format";

/**
 * One confirmed entry. Its category can be changed here, online or not; the change shows at
 * once and is sent when there is a connection.
 */
export function LedgerRow({
  entry,
  categories,
  editCategory,
}: {
  entry: LocalEntry;
  categories: Category[];
  editCategory: (entryId: string, category: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const fitting = categories.filter((c) => c.direction === entry.direction);

  return (
    <li className="ledger-row">
      <span className="ledger-who">
        <strong>{entry.counterparty ?? "Unknown"}</strong>
        <span className="muted small-text">
          {day(entry.occurredOn)} · {entry.categoryName ?? "No category"}
          {entry.pending && " · Saved on this computer"}
        </span>
        {editing ? (
          <CategoryPicker
            entry={entry}
            choices={fitting}
            done={() => setEditing(false)}
            editCategory={editCategory}
          />
        ) : (
          fitting.length > 0 && (
            <button
              type="button"
              className="link-button small-text"
              onClick={() => setEditing(true)}
              aria-label={`Change category: ${entry.counterparty ?? "entry"}`}
            >
              Change category
            </button>
          )
        )}
      </span>
      <span
        className="ledger-amount"
        data-direction={entry.direction ?? "none"}
      >
        {signedAmount(entry)}
      </span>
    </li>
  );
}

function CategoryPicker({
  entry,
  choices,
  done,
  editCategory,
}: {
  entry: LocalEntry;
  choices: Category[];
  done: () => void;
  editCategory: (entryId: string, category: string) => Promise<boolean>;
}) {
  const [chosen, setChosen] = useState(entry.category ?? "");
  const id = `category-${entry.id}`;

  async function save() {
    if (await editCategory(entry.id, chosen)) done();
  }

  return (
    <span className="category-picker">
      <label htmlFor={id} className="small-text">
        Category
      </label>
      <select
        id={id}
        value={chosen}
        onChange={(event) => setChosen(event.target.value)}
      >
        {choices.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="button button-small"
        onClick={() => void save()}
        disabled={!chosen || chosen === entry.category}
      >
        Save
      </button>
      <button
        type="button"
        className="button button-quiet button-small"
        onClick={done}
      >
        Cancel
      </button>
    </span>
  );
}
