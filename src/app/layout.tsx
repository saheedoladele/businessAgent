import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Crosshair } from "lucide-react";
import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Toast } from "@/components/toast";
import { UserMenu } from "@/components/user-menu";
import { workerOnline } from "@/lib/agent-status";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: "LeadHunter", template: "%s · LeadHunter" },
  description: "AI agent that finds customers and books meetings for your business",
};

// Every page reads live data from the database.
export const dynamic = "force-dynamic";

/** The signed-in user's workspace and its sidebar counts, or null (signed out / onboarding). */
async function shellData() {
  const session = await getSession();
  if (!session) return null;
  const member = await db.member.findFirst({
    where: { userId: session.user.id, ...(session.session.activeOrganizationId ? { organizationId: session.session.activeOrganizationId } : {}) },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });
  if (!member) return null;

  const inWorkspace = { lead: { business: { workspaceId: member.organizationId } } };
  const [approvals, calls, online] = await Promise.all([
    db.message.count({ where: { status: "DRAFT", direction: "OUTBOUND", ...inWorkspace } }).catch(() => 0),
    db.callTask.count({ where: { status: "OPEN", dueAt: { lte: new Date() }, ...inWorkspace } }).catch(() => 0),
    workerOnline(),
  ]);
  return { user: session.user, workspace: member.organization, counts: { approvals, calls }, online };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const shell = await shellData();
  return (
    <html lang="en">
      <body>
        {shell ? (
          <div className="shell">
            <aside className="sidebar">
              <Link href="/" className="brand">
                <span className="brand-mark">
                  <Crosshair size={18} strokeWidth={2.4} aria-hidden />
                </span>
                LeadHunter
              </Link>
              <Nav counts={shell.counts} />
              <div className="sidebar-foot">
                <div className={`agent-light${shell.online ? " on" : ""}`} title="Start it with: npm run worker">
                  <span className="dot" aria-hidden />
                  <div>
                    <div>{shell.online ? "Agent is working" : "Agent is stopped"}</div>
                    <div className="sub">
                      {shell.online === null ? "Can't reach Redis" : shell.online ? "Checking every few minutes" : "Run npm run worker"}
                    </div>
                  </div>
                </div>
                <UserMenu name={shell.user.name} email={shell.user.email} workspace={shell.workspace.name} />
              </div>
            </aside>
            <main className="content">{children}</main>
          </div>
        ) : (
          <main className="auth-shell">{children}</main>
        )}
        <Suspense>
          <Toast />
        </Suspense>
      </body>
    </html>
  );
}
