import { notFound } from "next/navigation";
import { db } from "./db";
import { scope } from "./scope";
import { requireWorkspace } from "./session";

export { scope };

/**
 * Workspace isolation. Every page and server action goes through these, so a
 * user can only ever read or change records that belong to their workspace,
 * even if they edit an ID in a URL or form.
 */

export async function ownBusiness(id: string) {
  const { workspace } = await requireWorkspace();
  const b = await db.business.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!b) notFound();
  return b;
}

export async function ownLead(id: string) {
  const { workspace } = await requireWorkspace();
  const lead = await db.lead.findFirst({ where: { id, ...scope(workspace.id).business } });
  if (!lead) notFound();
  return lead;
}

export async function ownMessage(id: string) {
  const { workspace } = await requireWorkspace();
  const m = await db.message.findFirst({ where: { id, ...scope(workspace.id).viaLead } });
  if (!m) notFound();
  return m;
}

export async function ownCallTask(id: string) {
  const { workspace } = await requireWorkspace();
  const t = await db.callTask.findFirst({ where: { id, ...scope(workspace.id).viaLead } });
  if (!t) notFound();
  return t;
}

export async function ownMeeting(id: string) {
  const { workspace } = await requireWorkspace();
  const m = await db.meeting.findFirst({ where: { id, ...scope(workspace.id).viaLead } });
  if (!m) notFound();
  return m;
}
