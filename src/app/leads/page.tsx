import Link from "next/link";
import { FitMeter } from "@/components/fit-meter";
import { LeadSearch } from "@/components/lead-search";
import { LiveRefresh } from "@/components/live-refresh";
import { Badge, Time } from "@/components/ui";
import { db } from "@/lib/db";
import { scope } from "@/lib/access";
import { requireWorkspace } from "@/lib/session";
import { FILTER_TABS, leadWhere, STATUS_GROUPS, tabFor } from "@/lib/lead-filters";

export const metadata = { title: "Leads" };

const PAGE_SIZE = 50;

type Search = { status?: string; business?: string; q?: string; page?: string };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const tab = tabFor(sp.status);
  const page = Math.max(1, Number(sp.page) || 1);
  const { workspace } = await requireWorkspace();
  const inWorkspace = scope(workspace.id).business;
  const where = { AND: [leadWhere({ status: tab, business: sp.business, q: sp.q }), inWorkspace] };
  const baseWhere = { AND: [leadWhere({ business: sp.business, q: sp.q }), inWorkspace] }; // for tab counts

  const [leads, total, byStatus, businesses] = await Promise.all([
    db.lead.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true, companyName: true, domain: true, location: true, contactName: true, contactRole: true,
        email: true, phone: true, status: true, fitScore: true, lastContactedAt: true, nextActionAt: true, updatedAt: true,
      },
    }),
    db.lead.count({ where }),
    db.lead.groupBy({ by: ["status"], where: baseWhere, _count: true }),
    db.business.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }),
  ]);

  const countFor = (key: string) =>
    byStatus.filter((c) => (key ? STATUS_GROUPS[key].includes(c.status) : true)).reduce((a, c) => a + c._count, 0);
  const href = (next: Partial<Search>) => {
    const p = new URLSearchParams();
    const merged = { status: tab, business: sp.business, q: sp.q, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, String(v));
    const s = p.toString();
    return s ? `/leads?${s}` : "/leads";
  };
  const pages = Math.ceil(total / PAGE_SIZE);

  return (
    <div>
      <LiveRefresh seconds={30} />
      <header className="page-head">
        <div>
          <h1>Leads</h1>
          <p className="lede">Every company the agent has found, and where each one stands.</p>
        </div>
      </header>

      <nav className="tabs" aria-label="Filter by stage">
        {FILTER_TABS.map((t) => (
          <Link key={t.key} href={href({ status: t.key, page: undefined })} aria-current={tab === t.key ? "page" : undefined}>
            {t.label}
            <span className="tab-count">{countFor(t.key)}</span>
          </Link>
        ))}
      </nav>

      <LeadSearch q={sp.q} status={tab} business={sp.business} businesses={businesses} />

      {leads.length === 0 ? (
        <div className="panel">
          <p className="empty-note">
            {sp.q ? `No leads match "${sp.q}".` : "No leads here yet. Run a lead search from your business page to find some."}
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="leads-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Contact</th>
                <th>Stage</th>
                <th>Fit</th>
                <th>Last contact</th>
                <th>Next step</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>
                    <Link href={`/leads/${l.id}`} className="row-link">
                      {l.companyName}
                    </Link>
                    <div className="sub">
                      {l.domain}
                      {l.location ? `, ${l.location}` : ""}
                    </div>
                  </td>
                  <td>
                    {l.contactName ?? <span className="hint">No name</span>}
                    {l.contactRole && <div className="sub">{l.contactRole}</div>}
                    <div className="sub">{l.email ?? l.phone ?? "No contact details"}</div>
                  </td>
                  <td>
                    <Badge value={l.status} />
                  </td>
                  <td>
                    <FitMeter score={l.fitScore} />
                  </td>
                  <td>
                    <Time date={l.lastContactedAt} />
                  </td>
                  <td>{l.nextActionAt ? <Time date={l.nextActionAt} /> : <span className="hint">None</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="pager">
          <span className="hint">
            Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, total)} of {total}
          </span>
          {page > 1 && (
            <Link className="btn btn-sm" href={href({ page: String(page - 1) })}>
              Previous
            </Link>
          )}
          {page < pages && (
            <Link className="btn btn-sm" href={href({ page: String(page + 1) })}>
              Next
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
