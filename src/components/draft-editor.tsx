"use client";

import { useRef, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { SubmitButton } from "./submit-button";

/**
 * Edit-and-approve card for an AI-written draft. Live word count nudges
 * you to keep cold emails short; approving queues it for the next send window.
 */
export function DraftEditor({
  subject,
  body,
  label,
  approve,
  discard,
  discardHint,
  shortcut = false,
}: {
  subject: string | null;
  body: string;
  label: string; // e.g. "First email" or "Reply to their question"
  approve: (form: FormData) => Promise<void>;
  discard: (form: FormData) => Promise<void>;
  discardHint: string;
  /** Ctrl/Cmd+Enter approves (used on the Approvals page for fast triage). */
  shortcut?: boolean;
}) {
  const [text, setText] = useState(body);
  const form = useRef<HTMLFormElement>(null);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const long = words > 130;

  return (
    <form
      ref={form}
      action={approve}
      className="draft"
      onKeyDown={(e) => {
        if (shortcut && e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          form.current?.requestSubmit();
        }
      }}
    >
      <div className="draft-head">
        <span className="badge badge-brass">Waiting for you</span>
        <h3>{label}</h3>
      </div>
      {subject !== null && (
        <label className="field">
          <span className="label">Subject</span>
          <input type="text" name="subject" defaultValue={subject} />
        </label>
      )}
      <label className="field">
        <span className="label">
          Email
          <span className={`hint${long ? " warn" : ""}`}>
            {words} words{long ? ". Shorter emails get more replies." : ""}
          </span>
        </span>
        <textarea name="body" value={text} onChange={(e) => setText(e.target.value)} rows={Math.min(18, Math.max(7, text.split("\n").length + 1))} />
      </label>
      <div className="draft-actions">
        <span className="hint">
          {discardHint}
          {shortcut && (
            <>
              {" "}
              Press <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to approve.
            </>
          )}
        </span>
        <SubmitButton className="btn btn-ghost-danger" pendingText="Discarding…" formAction={discard}>
          <Trash2 size={15} aria-hidden /> Discard
        </SubmitButton>
        <SubmitButton pendingText="Approving…">
          <Check size={15} aria-hidden /> Approve
        </SubmitButton>
      </div>
    </form>
  );
}
