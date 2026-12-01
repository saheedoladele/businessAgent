"use server";

import { redirect } from "next/navigation";
import { ownLead, ownMeeting } from "@/lib/access";
import { db, logActivity } from "@/lib/db";

/** Record a meeting that was booked outside Cal.com/Calendly (e.g. on a call). */
export async function addMeetingAction(leadId: string, form: FormData) {
  await ownLead(leadId);
  const startsAt = new Date(String(form.get("startsAtIso") ?? ""));
  const joinUrl = String(form.get("joinUrl") ?? "").trim() || null;
  if (isNaN(startsAt.getTime())) redirect(`/meetings?error=${encodeURIComponent("Pick a date and time for the meeting.")}`);
  if (joinUrl && !/^https?:\/\//i.test(joinUrl)) redirect(`/meetings?error=${encodeURIComponent("The meeting link must start with https://")}`);

  const lead = await db.lead.update({
    where: { id: leadId },
    data: { status: "MEETING_SCHEDULED", nextActionAt: null },
  });
  await db.meeting.create({
    data: {
      leadId,
      provider: "manual",
      startsAt,
      endsAt: new Date(startsAt.getTime() + 30 * 60 * 1000),
      joinUrl,
      attendeeEmail: lead.email,
    },
  });
  await logActivity(lead.businessId, "meeting.booked", `${lead.companyName}: meeting time added`, leadId);
  redirect(`/meetings?notice=${encodeURIComponent(`Meeting with ${lead.companyName} added.`)}`);
}

/** Cancel a meeting you added by hand (Cal.com/Calendly cancellations arrive by webhook). */
export async function cancelMeetingAction(meetingId: string) {
  const own = await ownMeeting(meetingId);
  if (own.provider !== "manual") throw new Error("Only meetings you added by hand can be cancelled here");
  const m = await db.meeting.update({ where: { id: meetingId }, data: { cancelledAt: new Date() }, include: { lead: true } });
  await db.lead.update({ where: { id: m.leadId }, data: { status: "INTERESTED" } });
  await logActivity(m.lead.businessId, "meeting.cancelled", `${m.lead.companyName}: meeting cancelled`, m.leadId);
  redirect(`/meetings?notice=${encodeURIComponent(`Cancelled the meeting with ${m.lead.companyName}. They're back to interested.`)}`);
}
