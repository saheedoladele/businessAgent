"use server";

import { redirect } from "next/navigation";
import { completeCallTask } from "@/agent/calls";
import { CALL_OUTCOMES, type CallOutcome } from "@/lib/call-rules";
import { ownCallTask } from "@/lib/access";
import { db, logActivity } from "@/lib/db";

/** What the toast says after each outcome, in the same words as the buttons. */
const SAVED: Record<CallOutcome, string> = {
  BOOKED: "Saved: meeting booked. Pending emails to them are cancelled.",
  INTERESTED: "Saved: interested. Send them your booking link on WhatsApp.",
  CALLBACK: "Saved: call back. This call comes back in 2 days.",
  NOT_INTERESTED: "Saved: not interested. The agent won't contact them again.",
  NO_ANSWER: "Saved: no answer. The agent will remind you to try again tomorrow.",
  WRONG_NUMBER: "Saved: wrong number. The lead is closed.",
};

/** The clicked outcome button's value arrives in the form data as "outcome". */
export async function recordOutcomeAction(taskId: string, form: FormData) {
  await ownCallTask(taskId);
  const outcome = String(form.get("outcome") ?? "") as CallOutcome;
  if (!CALL_OUTCOMES.includes(outcome)) redirect(`/calls?id=${taskId}&error=${encodeURIComponent("Pick what happened on the call.")}`);
  const notes = String(form.get("notes") ?? "").trim() || undefined;
  await completeCallTask(taskId, outcome, notes);
  redirect(`/calls?notice=${encodeURIComponent(SAVED[outcome])}`);
}

export async function skipCallAction(taskId: string) {
  await ownCallTask(taskId);
  const task = await db.callTask.update({
    where: { id: taskId },
    data: { status: "SKIPPED", completedAt: new Date() },
    include: { lead: true },
  });
  await logActivity(task.lead.businessId, "call.skipped", `Skipped the call to ${task.lead.companyName}`, task.leadId);
  redirect(`/calls?notice=${encodeURIComponent(`Skipped the call to ${task.lead.companyName}.`)}`);
}
