import type { Prisma } from "@prisma/client";

/**
 * Activity log filters (pure, testable). Activity types look like
 * "email.sent", "reply.interested", "lead.found"; each tab is a set of them.
 */
export const ACTIVITY_TABS = [
  { key: "", label: "All" },
  { key: "found", label: "Found" },
  { key: "research", label: "Research" },
  { key: "emails", label: "Emails" },
  { key: "replies", label: "Replies" },
  { key: "meetings", label: "Meetings" },
  { key: "calls", label: "Calls" },
  { key: "problems", label: "Problems" },
] as const;

export function activityWhere(tab?: string, business?: string): Prisma.ActivityWhereInput {
  const byTab: Record<string, Prisma.ActivityWhereInput> = {
    found: { OR: [{ type: "lead.found" }, { type: { startsWith: "search." } }] },
    research: { type: { in: ["lead.qualified", "lead.disqualified", "lead.needs_call"] } },
    emails: { type: { startsWith: "email." }, NOT: { type: "email.bounced" } },
    replies: { type: { startsWith: "reply." } },
    meetings: { type: { startsWith: "meeting." } },
    calls: { type: { startsWith: "call." } },
    problems: {
      OR: [
        { type: { contains: "bounce" } },
        { type: { contains: "failed" } },
        { type: { contains: "unsubscribe" } },
        { type: "lead.needs_you" },
      ],
    },
  };
  return { ...(tab && byTab[tab] ? byTab[tab] : {}), ...(business ? { businessId: business } : {}) };
}

/** Plain-English summary of the last 7 days from type counts. */
export function weekSummary(counts: Record<string, number>): string {
  const n = (...types: string[]) => types.reduce((a, t) => a + (counts[t] ?? 0), 0);
  const replies = Object.entries(counts).filter(([t]) => t.startsWith("reply.") && t !== "reply.bounce").reduce((a, [, c]) => a + c, 0);
  const parts = [
    [n("lead.found"), "lead found", "leads found"],
    [n("lead.qualified"), "qualified", "qualified"],
    [n("email.sent"), "email sent", "emails sent"],
    [replies, "reply", "replies"],
    [n("meeting.booked"), "meeting booked", "meetings booked"],
  ] as const;
  const text = parts.filter(([c]) => c > 0).map(([c, one, many]) => `${c} ${c === 1 ? one : many}`);
  return text.length ? `In the last 7 days: ${text.join(", ")}.` : "No activity in the last 7 days.";
}
