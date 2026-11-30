import type { Prisma } from "@prisma/client";

/**
 * Lead list filters (pure, testable). A status link from the pipeline trail
 * means "this stage", which can cover several statuses.
 */
export const STATUS_GROUPS: Record<string, string[]> = {
  NEW: ["NEW"],
  QUALIFIED: ["QUALIFIED", "PENDING_APPROVAL"],
  CONTACTED: ["CONTACTED"],
  REPLIED: ["REPLIED"],
  INTERESTED: ["INTERESTED"],
  MEETING_SCHEDULED: ["MEETING_SCHEDULED"],
  NEEDS_CALL: ["NEEDS_CALL"],
  DROPPED: ["DISQUALIFIED", "NOT_INTERESTED", "UNSUBSCRIBED", "BOUNCED", "NO_RESPONSE"],
};

export const FILTER_TABS = [
  { key: "", label: "All" },
  { key: "NEW", label: "Found" },
  { key: "QUALIFIED", label: "Qualified" },
  { key: "CONTACTED", label: "Emailing" },
  { key: "REPLIED", label: "Replied" },
  { key: "INTERESTED", label: "Interested" },
  { key: "MEETING_SCHEDULED", label: "Booked" },
  { key: "NEEDS_CALL", label: "Call only" },
  { key: "DROPPED", label: "Dropped" },
];

export interface LeadFilters {
  status?: string;
  business?: string;
  q?: string;
}

/** Normalise a status param: old links like ?status=DISQUALIFIED map to their tab. */
export function tabFor(status?: string): string {
  if (!status) return "";
  if (STATUS_GROUPS[status]) return status;
  return Object.entries(STATUS_GROUPS).find(([, list]) => list.includes(status))?.[0] ?? "";
}

export function leadWhere({ status, business, q }: LeadFilters): Prisma.LeadWhereInput {
  const tab = tabFor(status);
  const term = q?.trim();
  return {
    ...(tab ? { status: { in: STATUS_GROUPS[tab] as Prisma.EnumLeadStatusFilter["in"] } } : {}),
    ...(business ? { businessId: business } : {}),
    ...(term
      ? {
          OR: [
            { companyName: { contains: term, mode: "insensitive" } },
            { domain: { contains: term, mode: "insensitive" } },
            { email: { contains: term, mode: "insensitive" } },
            { contactName: { contains: term, mode: "insensitive" } },
            { location: { contains: term, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}
