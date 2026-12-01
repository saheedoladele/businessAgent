import Link from "next/link";
import { Activity } from "lucide-react";
import { ActivityFeed } from "@/components/activity-feed";
import { LiveRefresh } from "@/components/live-refresh";
import { db } from "@/lib/db";
import { scope } from "@/lib/access";
import { requireWorkspace } from "@/lib/session";
import { ACTIVITY_TABS, activityWhere, weekSummary } from "@/lib/activity-filters";

export const metadata = { title: "Activity" };

const PAGE_SIZE = 100;

type Search = { type?: string; business?: string; before?: string };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { type = "", business, before } = await searchParams;
  const beforeDate = before && !isNaN(Date.parse(before)) ? new Date(before) : undefined;
  const { workspace } = await requireWorkspace();
  const inWorkspace = scope(workspace.id).business;
  const where = { AND: [activityWhere(type, business), inWorkspace] };

  const [entries, week, businesses] = await Promise.all([
    db.activity.findMany({
      where: { ...where, ...(beforeDate ? { createdAt: { lt: beforeDate } } : {}) },
      orderBy: { createdAt: "desc" },
      take: PAGE_SIZE + 1, // one extra tells us whether there's an older page
      select: { id: true, type: true, detail: true, createdAt: true, leadId: true },
    }),
    db.activity.groupBy({
      by: ["type"],
      where: { createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }, ...(business ? { businessId: business } : {}), ...inWorkspace },
      _count: true,
    }),
    db.business.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const hasMore = entries.length > PAGE_SIZE;
  const page = entries.slice(0, PAGE_SIZE);
  const href = (next: Partial<Search>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ type, business, ...next })) if (v) p.set(k, v);
    return p.size ? `/activity?${p}` : "/activity";
  };

  return (
    <div>
      {!beforeDate && <LiveRefresh seconds={30} />}
      <header className="page-head">
        <div>
          <h1>Activity</h1>
          <p className="lede">{weekSummary(Object.fromEntries(week.map((w) => [w.type, w._count])))}</p>
        </div>
        {businesses.length > 1 && (
          <nav className="row" aria-label="Business">
            <Link href={href({ business: undefined, before: undefined })} className={`btn btn-sm${!business ? " btn-primary" : ""}`}>
              All businesses
            </Link>
            {businesses.map((b) => (
              <Link key={b.id} href={href({ business: b.id, before: undefined })} className={`btn btn-sm${business === b.id ? " btn-primary" : ""}`}>
                {b.name}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <nav className="tabs" aria-label="Filter activity">
        {ACTIVITY_TABS.map((t) => (
          <Link key={t.key} href={href({ type: t.key || undefined, before: undefined })} aria-current={type === t.key ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>

      {page.length === 0 ? (
        <div className="panel caught-up">
          <span className="icon-chip">
            <Activity size={18} aria-hidden />
          </span>
          <div>
            <h2>{type ? "Nothing of this kind yet" : "Nothing has happened yet"}</h2>
            <p className="muted">
              Everything the agent does is recorded here: leads found, emails sent, replies, calls and meetings.{" "}
              {!type && <Link href="/businesses">Run a lead search to get started.</Link>}
            </p>
          </div>
        </div>
      ) : (
        <>
          {beforeDate && (
            <p className="hint" style={{ marginBottom: 12 }}>
              Showing older activity. <Link href={href({ before: undefined })}>Back to latest</Link>
            </p>
          )}
          <ActivityFeed
            entries={page.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() }))}
          />
          {hasMore && (
            <div className="pager">
              <Link className="btn" href={href({ before: page[page.length - 1].createdAt.toISOString() })}>
                Show older activity
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
