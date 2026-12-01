import { randomUUID } from "node:crypto";
import { db, logActivity } from "./db";
import { normalizeDomain } from "./domain";

/** "Acme Logistics Ltd" → "acme-logistics-ltd-x7k2" (unique, URL-safe). */
export function workspaceSlug(name: string): string {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "workspace";
  return `${base}-${randomUUID().slice(0, 4)}`;
}

/**
 * Create a workspace for a new user, owned by them, with the business they
 * named in draft (paused until its profile is complete). The very first
 * account on an install also takes over businesses created before accounts existed.
 */
export async function createWorkspaceFor(
  user: { id: string; name: string; email: string },
  businessName: string,
  website: string | null,
) {
  const workspace = await db.organization.create({
    data: { id: randomUUID(), name: businessName, slug: workspaceSlug(businessName), createdAt: new Date() },
  });
  await db.member.create({
    data: { id: randomUUID(), organizationId: workspace.id, userId: user.id, role: "owner", createdAt: new Date() },
  });

  // The very first account also takes over businesses made before accounts existed.
  // (Never for later accounts: they must only ever see their own data.)
  const isFirstAccount = (await db.user.count()) === 1;
  const claimed = isFirstAccount
    ? await db.business.updateMany({ where: { workspaceId: null }, data: { workspaceId: workspace.id } })
    : { count: 0 };

  // Always create the business they named, even when older ones were taken over.
  const domain = normalizeDomain(website);
  const business = await db.business.create({
    data: {
      workspaceId: workspace.id,
      name: businessName,
      website: domain ? (website!.startsWith("http") ? website : `https://${domain}`) : null,
      description: "",
      services: "",
      idealCustomer: "",
      senderName: user.name,
      senderEmail: user.email,
      active: false, // the agent starts once the profile is complete
    },
  });
  await db.session.updateMany({ where: { userId: user.id }, data: { activeOrganizationId: workspace.id } });
  await logActivity(business.id, "business.created", `${user.name} created ${businessName}`);
  if (claimed.count) {
    await logActivity(business.id, "business.claimed", `${claimed.count} existing business${claimed.count === 1 ? "" : "es"} moved into this workspace`);
  }
  return { workspace, business };
}
