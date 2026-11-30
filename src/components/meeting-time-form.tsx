"use client";

import { useRef } from "react";
import { SubmitButton } from "./submit-button";

/**
 * Date/time picker for adding a meeting. <input type="datetime-local"> has no
 * timezone, so we convert it to an exact ISO time in the browser before submit.
 */
export function MeetingTimeForm({ action }: { action: (form: FormData) => Promise<void> }) {
  const local = useRef<HTMLInputElement>(null);
  const iso = useRef<HTMLInputElement>(null);
  return (
    <form
      action={action}
      className="meeting-form"
      onSubmit={() => {
        if (local.current?.value && iso.current) iso.current.value = new Date(local.current.value).toISOString();
      }}
    >
      <input ref={local} type="datetime-local" required aria-label="Meeting date and time" />
      <input ref={iso} type="hidden" name="startsAtIso" />
      <input type="text" name="joinUrl" placeholder="Meeting link (optional)" aria-label="Meeting link" />
      <SubmitButton className="btn btn-sm btn-primary" pendingText="Adding…">
        Add time
      </SubmitButton>
    </form>
  );
}
