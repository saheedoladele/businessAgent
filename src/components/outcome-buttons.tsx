"use client";

import { useFormStatus } from "react-dom";
import { CalendarCheck, LoaderCircle, PhoneMissed, PhoneOff, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";

const OUTCOMES = [
  { value: "BOOKED", label: "Booked a meeting", icon: CalendarCheck, tone: "btn-primary" },
  { value: "INTERESTED", label: "Interested", icon: ThumbsUp, tone: "" },
  { value: "CALLBACK", label: "Call back later", icon: RotateCcw, tone: "" },
  { value: "NO_ANSWER", label: "No answer", icon: PhoneMissed, tone: "" },
  { value: "NOT_INTERESTED", label: "Not interested", icon: ThumbsDown, tone: "" },
  { value: "WRONG_NUMBER", label: "Wrong number", icon: PhoneOff, tone: "btn-ghost-danger" },
] as const;

/** One submit button per call outcome; the clicked one shows a spinner. */
export function OutcomeButtons() {
  const { pending, data } = useFormStatus();
  const chosen = pending ? data?.get("outcome") : null;
  return (
    <div className="outcomes">
      {OUTCOMES.map(({ value, label, icon: Icon, tone }) => (
        <button key={value} type="submit" name="outcome" value={value} className={`btn ${tone}`} disabled={pending}>
          {chosen === value ? <LoaderCircle size={15} className="spin" aria-hidden /> : <Icon size={15} aria-hidden />}
          {label}
        </button>
      ))}
    </div>
  );
}
