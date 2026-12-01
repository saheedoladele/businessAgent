import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { db } from "./db";

/**
 * Server-side session helpers. Every dashboard page and server action calls
 * requireWorkspace() and scopes its queries by the returned workspace id.
 */

/** The signed-in session (cached per request), or null. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session.user;
}

/** The user plus the workspace they're working in. No workspace yet → onboarding. */
export const requireWorkspace = cache(async () => {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const memberships = await db.member.findMany({
    where: { userId: session.user.id },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });
  if (!memberships.length) redirect("/onboarding");

  const active =
    memberships.find((m) => m.organizationId === session.session.activeOrganizationId) ?? memberships[0];
  return { user: session.user, workspace: active.organization, role: active.role };
});
