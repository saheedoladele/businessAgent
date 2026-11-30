"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

/** Form submit button that shows a working state while the server action runs. */
export function SubmitButton({
  children,
  pendingText,
  className = "btn btn-primary",
  formAction,
}: {
  children: React.ReactNode;
  pendingText: string;
  className?: string;
  /** Use a different server action than the form's (e.g. a Discard button next to Approve). */
  formAction?: (form: FormData) => void | Promise<void>;
}) {
  const { pending, action } = useFormStatus();
  // Only show the working state on the button whose action is running.
  const mine = pending && (!formAction || action === formAction);
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={mine} formAction={formAction}>
      {mine ? (
        <>
          <LoaderCircle size={16} className="spin" aria-hidden />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
