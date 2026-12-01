"use server";

import { redirect } from "next/navigation";
import { createCallTask } from "@/agent/calls";
import { unsubscribeLead } from "@/agent/suppress";
import { approveDraft, rejectDraft } from "@/agent/write-email";
import { ownLead, ownMessage } from "@/lib/access";
import { db, logActivity } from "@/lib/db";
import { enqueue } from "@/lib/queue";

/** Server actions for lead pages. Each redirects back with a toast message. */

const back = (leadId: string, notice: string) =>
  redirect(`/leads/${leadId}?notice=${encodeURIComponent(notice)}`);
const fail = (leadId: string, error: string) =>
  redirect(`/leads/${leadId}?error=${encodeURIComponent(error.slice(0, 400))}`);

/** Approve a draft (with any edits). `returnTo` lets the Approvals page reuse this. */
export async function approveDraftAction(messageId: string, returnTo: string, form: FormData) {
  await ownMessage(messageId);
  const subject = String(form.get("subject") ?? "").trim();
  const body = String(form.get("body") ?? "").trim();
  if (body.length < 10) redirect(`${returnTo}?error=${encodeURIComponent("The email body is empty.")}`);
  const msg = await approveDraft(messageId, { subject: subject || undefined, body });
  const lead = await db.lead.findUnique({ where: { id: msg.leadId }, select: { companyName: true } });
  redirect(`${returnTo}?notice=${encodeURIComponent(`Approved. The email to ${lead?.companyName} goes out in the next send window.`)}`);
}

export async function discardDraftAction(messageId: string, returnTo: string) {
  await ownMessage(messageId);
  const msg = await db.message.findUniqueOrThrow({ where: { id: messageId }, include: { lead: true } });
  await rejectDraft(messageId, "Draft discarded in dashboard");
  const dropped = msg.step === 0 ? " and removed the lead from outreach" : "";
  redirect(`${returnTo}?notice=${encodeURIComponent(`Discarded the draft to ${msg.lead.companyName}${dropped}.`)}`);
}

export async function draftNowAction(leadId: string) {
  await ownLead(leadId);
  await enqueue("draft", { leadId }, `draft-${leadId}`);
  back(leadId, "Writing the first email. It appears here in a moment.");
}

export async function researchAgainAction(leadId: string) {
  await ownLead(leadId);
  await db.lead.update({ where: { id: leadId }, data: { status: "NEW", nextActionAt: null } });
  await enqueue("enrich", { leadId }, `enrich-${leadId}`);
  back(leadId, "Researching this lead again.");
}

export async function createCallAction(leadId: string) {
  await ownLead(leadId);
  let task;
  try {
    task = await createCallTask(leadId, "MANUAL");
  } catch (err) {
    console.error("Prepare call script failed:", err);
    fail(leadId, `Couldn't write the call script. ${(err as Error).message}`);
  }
  back(leadId, task ? "Call script ready. Find it under Calls." : "This lead has no phone number we can use.");
}

/** Statuses you can set by hand, with what each means. */
const MANUAL_STATUSES = {
  DISQUALIFIED: "Marked as not a fit",
  NOT_INTERESTED: "Marked as declined",
  MEETING_SCHEDULED: "Marked as meeting booked",
} as const;

export async function setStatusAction(leadId: string, status: keyof typeof MANUAL_STATUSES) {
  await ownLead(leadId);
  if (!(status in MANUAL_STATUSES)) throw new Error("Unknown status");
  const lead = await db.lead.update({ where: { id: leadId }, data: { status, nextActionAt: null } });
  // Nothing automatic should go out to a lead you've closed or booked.
  await db.message.updateMany({
    where: { leadId, direction: "OUTBOUND", status: { in: ["DRAFT", "APPROVED"] } },
    data: { status: "FAILED", error: `Cancelled: ${MANUAL_STATUSES[status].toLowerCase()}` },
  });
  await logActivity(lead.businessId, "lead.updated", `${lead.companyName}: ${MANUAL_STATUSES[status].toLowerCase()}`, leadId);
  back(leadId, MANUAL_STATUSES[status]);
}

export async function unsubscribeAction(leadId: string) {
  await ownLead(leadId);
  await unsubscribeLead(leadId, "removed in dashboard");
  back(leadId, "Unsubscribed. The agent will never contact this address again.");
}

export async function saveNotesAction(leadId: string, form: FormData) {
  await ownLead(leadId);
  await db.lead.update({ where: { id: leadId }, data: { notes: String(form.get("notes") ?? "").trim() || null } });
  back(leadId, "Notes saved");
}
