import Link from "next/link";
import { ExternalLink, Inbox, Mail, MessageCircle } from "lucide-react";
import { DraftEditor } from "@/components/draft-editor";
import { FitMeter } from "@/components/fit-meter";
import { Time } from "@/components/ui";
import { db } from "@/lib/db";
import { scope } from "@/lib/access";
import { requireWorkspace } from "@/lib/session";
import { approveDraftAction, discardDraftAction } from "../leads/actions";

export const metadata = { title: "Approvals" };

const TABS = [
  { key: "", label: "All" },
  { key: "replies", label: "Replies" },
  { key: "first", label: "First emails" },
] as const;

type Search = { id?: string; type?: string };

/** What kind of draft this is, in plain words. */
function draftKind(step: number | null) {
  if (step === null) return "Reply";
  if (step === 0) return "First email";
  return `Follow-up ${step}`;
}

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { id, type = "" } = await searchParams;

  const { workspace } = await requireWorkspace();
  const all = await db.message.findMany({
    where: { status: "DRAFT", direction: "OUTBOUND", ...scope(workspace.id).viaLead },
    include: {
      lead: {
        select: {
          id: true, companyName: true, contactName: true, contactRole: true, email: true, location: true,
          fitScore: true, fitReason: true, notes: true, business: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  // Replies to people who wrote back are warm: they go first. Then the oldest first emails.
  const sorted = [...all].sort((a, b) => Number(a.step !== null) - Number(b.step !== null) || +a.createdAt - +b.createdAt);
  const drafts = sorted.filter((d) => (type === "replies" ? d.step === null : type === "first" ? d.step !== null : true));
  const selected = drafts.find((d) => d.id === id) ?? drafts[0];
  const replyCount = all.filter((d) => d.step === null).length;

  const lastInbound = selected
    ? await db.message.findFirst({
        where: { leadId: selected.leadId, direction: "INBOUND" },
        orderBy: { createdAt: "desc" },
      })
    : null;

  const returnTo = type ? `/approvals?type=${type}` : "/approvals";
  const link = (draftId: string) => `/approvals?${new URLSearchParams({ ...(type ? { type } : {}), id: draftId })}`;

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Approvals</h1>
          <p className="lede">
            {all.length === 0
              ? "Nothing to review. New drafts appear here as the agent writes them."
              : `${all.length} draft${all.length === 1 ? "" : "s"} waiting. ${
                  replyCount ? `${replyCount} ${replyCount === 1 ? "is a reply" : "are replies"} to people who wrote back, so ${replyCount === 1 ? "it's" : "they're"} first.` : "Approved emails go out in the next send window."
                }`}
          </p>
        </div>
      </header>

      {all.length === 0 ? (
        <div className="panel caught-up">
          <span className="icon-chip">
            <Inbox size={18} aria-hidden />
          </span>
          <div>
            <h2>You&apos;re all caught up</h2>
            <p className="muted">
              The agent will ask you here before sending any first email or booking reply. Meanwhile, see <Link href="/leads">your leads</Link> or{" "}
              <Link href="/activity">what the agent has been doing</Link>.
            </p>
          </div>
        </div>
      ) : (
        <>
          <nav className="tabs" aria-label="Filter drafts">
            {TABS.map((t) => (
              <Link key={t.key} href={t.key ? `/approvals?type=${t.key}` : "/approvals"} aria-current={type === t.key ? "page" : undefined}>
                {t.label}
                <span className="tab-count">
                  {t.key === "replies" ? replyCount : t.key === "first" ? all.length - replyCount : all.length}
                </span>
              </Link>
            ))}
          </nav>

          <div className="triage">
            <ol className="queue" aria-label="Drafts waiting">
              {drafts.map((d) => {
                const active = d.id === selected?.id;
                const Icon = d.step === null ? MessageCircle : Mail;
                return (
                  <li key={d.id}>
                    <Link href={link(d.id)} className="queue-item" aria-current={active ? "true" : undefined} scroll={false}>
                      <span className={`icon-chip ${d.step === null ? "brass" : ""}`}>
                        <Icon size={15} aria-hidden />
                      </span>
                      <span className="grow">
                        <span className="title">{d.lead.companyName}</span>
                        <span className="sub">
                          {draftKind(d.step)}
                          {d.subject ? `: ${d.subject.replace(/^re:\s*/i, "")}` : ""}
                        </span>
                      </span>
                      <Time date={d.createdAt} />
                    </Link>
                  </li>
                );
              })}
              {drafts.length === 0 && <li className="empty-note">No drafts of this type.</li>}
            </ol>

            {selected && (
              <section className="review" aria-label={`Draft to ${selected.lead.companyName}`}>
                <div className="review-head">
                  <div>
                    <h2>{selected.lead.companyName}</h2>
                    <p className="hint">
                      {[selected.lead.contactName, selected.lead.contactRole].filter(Boolean).join(", ") || "No contact name"}
                      {selected.lead.email ? ` <${selected.lead.email}>` : ""}
                    </p>
                  </div>
                  <Link href={`/leads/${selected.leadId}`} className="btn btn-sm">
                    Open lead <ExternalLink size={13} aria-hidden />
                  </Link>
                </div>

                {lastInbound && selected.step === null && (
                  <figure className="they-wrote">
                    <figcaption>
                      They wrote <Time date={lastInbound.createdAt} />
                    </figcaption>
                    <blockquote>{lastInbound.body}</blockquote>
                  </figure>
                )}

                <DraftEditor
                  key={selected.id}
                  label={draftKind(selected.step)}
                  subject={selected.subject}
                  body={selected.body}
                  approve={approveDraftAction.bind(null, selected.id, returnTo)}
                  discard={discardDraftAction.bind(null, selected.id, returnTo)}
                  discardHint={selected.step === 0 ? "Discarding also stops outreach to this lead." : "Discarding means you'll reply yourself."}
                  shortcut
                />

                <div className="why">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <h3>Why the agent picked them</h3>
                    <FitMeter score={selected.lead.fitScore} />
                  </div>
                  <p className="muted">{selected.lead.fitReason ?? "No fit notes."}</p>
                  {selected.lead.notes && <pre className="notes-preview">{selected.lead.notes}</pre>}
                  <p className="hint">For {selected.lead.business.name}</p>
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
