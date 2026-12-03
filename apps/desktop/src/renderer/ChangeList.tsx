import type { LocalChange } from "@shared/records";

import { STATE_TEXT } from "./change-summary";
import { moment } from "./format";

export type ChangeActions = {
  tryAgain: (id: string) => void;
  discard: (id: string) => void;
  keepMine: (id: string) => void;
  keepTheirs: (id: string) => void;
};

/** One group of changes, under its own heading, with what can be done to each. */
export function ChangeList({
  title,
  changes,
  actions,
}: {
  title: string;
  changes: LocalChange[];
  actions: ChangeActions;
}) {
  if (changes.length === 0) return null;
  return (
    <div className="change-group">
      <h3>{title}</h3>
      <ol className="change-rows" aria-label={title}>
        {changes.map((change) => (
          <ChangeRow key={change.id} change={change} actions={actions} />
        ))}
      </ol>
    </div>
  );
}

function ChangeRow({
  change,
  actions,
}: {
  change: LocalChange;
  actions: ChangeActions;
}) {
  return (
    <li className="change-row">
      <span className="change-what">
        {change.summary}
        <span className="muted small-text">
          Added {moment(change.createdAt)}
        </span>
        {change.choice ? (
          <span className="change-problem small-text">
            Changed somewhere else since. Now: {change.choice.theirs}. Yours:{" "}
            {change.choice.mine}.
          </span>
        ) : (
          change.problem && (
            <span className="change-problem small-text">{change.problem}</span>
          )
        )}
      </span>
      <span className="change-side">
        <span className="change-state" data-state={change.state}>
          {STATE_TEXT[change.state]}
        </span>
        <ChangeButtons change={change} actions={actions} />
      </span>
    </li>
  );
}

/**
 * What can be done with a change: pick a side after a change made elsewhere, or try a
 * refused one again, or drop one not yet on its way.
 */
function ChangeButtons({
  change,
  actions,
}: {
  change: LocalChange;
  actions: ChangeActions;
}) {
  const button = (label: string, act: (id: string) => void, quiet = false) => (
    <button
      key={label}
      type="button"
      className={`button button-small${quiet ? " button-quiet" : ""}`}
      onClick={() => act(change.id)}
      aria-label={`${label}: ${change.summary}`}
    >
      {label}
    </button>
  );
  if (change.choice) {
    return (
      <>
        {button("Keep mine", actions.keepMine)}
        {button("Keep theirs", actions.keepTheirs, true)}
      </>
    );
  }
  const refused = change.state === "needs_attention";
  // One on its way may already be on the server, so it cannot be dropped.
  const canDiscard = refused || change.state === "saved";
  return (
    <>
      {refused && button("Try again", actions.tryAgain)}
      {canDiscard && button("Discard", actions.discard, true)}
    </>
  );
}
