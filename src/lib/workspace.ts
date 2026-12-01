import { randomUUID } from "node:crypto";
import { db, logActivity } from "./db";
import { normalizeDomain } from "./domain";

/** "Acme Logistics Ltd" → "acme-logistics-ltd-x7k2" (unique, URL-safe). */
export function workspaceSlug(name: string): string {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "workspace";
  return `${base}-${randomUUID().slice(0, 4)}`;
}

/**
 * Create a workspace for a new user, owned by them, with a first business
 * in draft (paused until its profile is complete). The very first account on
 * a fresh install also takes over any businesses created before accounts existed.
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

  const isFirstAccount = (await db.user.count()) === 1;
  if (isFirstAccount) {
    const claimed = await db.business.updateMany({ where: { workspaceId: null }, data: { workspaceId: workspace.id } });
    if (claimed.count > 0) {
      // Their existing businesses are already set up; don't create an empty one.
      await db.session.updateMany({ where: { userId: user.id }, data: { activeOrganizationId: workspace.id } });
      return { workspace, business: null };
    }
  }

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
  return { workspace, business };
}
