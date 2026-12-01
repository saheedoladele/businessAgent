/** Workspace filters (pure, so they can be tested without a database). */

/** Prisma filters that limit a query to one workspace. */
export const scope = (workspaceId: string) => ({
  /** For models with a `business` relation: Lead, SearchRun, Activity. */
  business: { business: { workspaceId } },
  /** For models with a `lead` relation: Message, CallTask, Meeting. */
  viaLead: { lead: { business: { workspaceId } } },
});
