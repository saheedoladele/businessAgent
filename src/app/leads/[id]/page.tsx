import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft, Ban, CalendarCheck, CircleAlert, MailX, ThumbsDown, ExternalLink, Globe, Mail, MapPin, MessageCircle, Phone, RotateCcw, Send, UserRound,
} from "lucide-react";
import { DraftEditor } from "@/components/draft-editor";
import { FitMeter } from "@/components/fit-meter";
import { LiveRefresh } from "@/components/live-refresh";
import { SubmitButton } from "@/components/submit-button";
import { Badge, statusLabel, Time } from "@/components/ui";
import { db } from "@/lib/db";
import { scope } from "@/lib/access";
import { requireWorkspace } from "@/lib/session";
import { toE164, whatsappLink } from "@/lib/phone";
import {
  approveDraftAction, createCallAction, discardDraftAction, draftNowAction, researchAgainAction, saveNotesAction,
  setStatusAction, unsubscribeAction,
} from "../actions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const lead = await db.lead.findFirst({ where: { id, ...scope(workspace.id).business }, select: { companyName: true } });
  return { title: lead?.companyName ?? "Lead" };
}

const REPLY_LABELS: Record<string, string> = {
  INTERESTED: "Interested",
  QUESTION: "Asked a question",
  NOT_INTERESTED: "Declined",
  UNSUBSCRIBE: "Asked to stop",
  OUT_OF_OFFICE: "Out of office",
  WRONG_PERSON: "Wrong person",
  BOUNCE: "Bounced",
  OTHER: "Replied",
};

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { workspace } = await requireWorkspace();
  const lead = await db.lead.findFirst({
    where: { id, ...scope(workspace.id).business },
    include: {
      business: { select: { id: true, name: true, senderName: true } },
      messages: { orderBy: { createdAt: "asc" } },
      meetings: { orderBy: { startsAt: "desc" } },
      callTasks: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!lead) notFound();

  const drafts = lead.messages.filter((m) => m.direction === "OUTBOUND" && m.status === "DRAFT");
  const history = lead.messages.filter((m) => m.status !== "DRAFT");
  const returnTo = `/leads/${lead.id}`;
  const phone = lead.phone ? toE164(lead.phone) : null;
  const openCall = lead.callTasks.find((c) => c.status === "OPEN" || c.status === "CALLING");
  const upcoming = lead.meetings.find((m) => !m.cancelledAt && m.startsAt > new Date());
  const closed = ["DISQUALIFIED", "NOT_INTERESTED", "UNSUBSCRIBED", "BOUNCED"].includes(lead.status);
  const canDraft = lead.status === "QUALIFIED" && !lead.messages.some((m) => m.step === 0 && m.direction === "OUTBOUND");

  return (
    <div>
      {drafts.length === 0 && <LiveRefresh seconds={20} />}
      <Link href="/leads" className="back">
        <ArrowLeft size={14} aria-hidden /> Leads
      </Link>

      <header className="lead-head">
        <div>
          <div className="row" style={{ gap: 12 }}>
            <h1>{lead.companyName}</h1>
            <Badge value={lead.status} />
          </div>
          <div className="lead-meta">
            {lead.website && (
              <a href={lead.website} target="_blank" rel="noreferrer">
                <Globe size={14} aria-hidden /> {lead.domain}
              </a>
            )}
            {lead.location && (
              <span>
                <MapPin size={14} aria-hidden /> {lead.location}
              </span>
            )}
            <span>
              Found for <Link href={`/businesses/${lead.business.id}`}>{lead.business.name}</Link> <Time date={lead.createdAt} />
            </span>
          </div>
        </div>
        <div className="row">
          {canDraft && (
            <form action={draftNowAction.bind(null, lead.id)}>
              <SubmitButton pendingText="Writing…">
                <Send size={15} aria-hidden /> Write first email
              </SubmitButton>
            </form>
          )}
          {phone && !openCall && !closed && (
            <form action={createCallAction.bind(null, lead.id)}>
              <SubmitButton className="btn" pendingText="Writing script…">
                <Phone size={15} aria-hidden /> Prepare call script
              </SubmitButton>
            </form>
          )}
          <details className="menu">
            <summary className="btn">More</summary>
            <div className="menu-items">
              <form action={researchAgainAction.bind(null, lead.id)}>
                <button className="menu-item">
                  <RotateCcw size={14} aria-hidden /> Research again
                </button>
              </form>
              {lead.status !== "MEETING_SCHEDULED" && (
                <form action={setStatusAction.bind(null, lead.id, "MEETING_SCHEDULED")}>
                  <button className="menu-item">
                    <CalendarCheck size={14} aria-hidden /> Mark meeting booked
                  </button>
                </form>
              )}
              {!closed && (
                <>
                  <form action={setStatusAction.bind(null, lead.id, "NOT_INTERESTED")}>
                    <button className="menu-item">
                      <ThumbsDown size={14} aria-hidden /> Mark as declined
                    </button>
                  </form>
                  <form action={setStatusAction.bind(null, lead.id, "DISQUALIFIED")}>
                    <button className="menu-item">
                      <Ban size={14} aria-hidden /> Mark as not a fit
                    </button>
                  </form>
                  {lead.email && (
                    <form action={unsubscribeAction.bind(null, lead.id)}>
                      <button className="menu-item danger">
                        <MailX size={14} aria-hidden /> Never contact again
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          </details>
        </div>
      </header>

      <div className="lead-layout">
        <div className="stack">
          {drafts.map((d) => (
            <DraftEditor
              key={d.id}
              label={d.step === 0 ? "First email" : d.step === null ? "Reply" : `Follow-up ${d.step}`}
              subject={d.subject}
              body={d.body}
              approve={approveDraftAction.bind(null, d.id, returnTo)}
              discard={discardDraftAction.bind(null, d.id, returnTo)}
              discardHint={d.step === 0 ? "Discarding also stops outreach to this lead." : "Discarding means you'll reply yourself."}
            />
          ))}

          {upcoming && (
            <div className="callout">
              <CalendarCheck size={18} aria-hidden />
              <div>
                <strong>
                  Meeting{" "}
                  {upcoming.startsAt.toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                </strong>
                {upcoming.joinUrl && (
                  <div>
                    <a href={upcoming.joinUrl} target="_blank" rel="noreferrer">
                      Join link <ExternalLink size={12} aria-hidden />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          <section className="panel">
            <div className="panel-head">
              <h2>Conversation</h2>
              <span className="hint">
                {history.length} message{history.length === 1 ? "" : "s"}
              </span>
            </div>
            {history.length === 0 ? (
              <p className="empty-note">
                {lead.status === "NEW"
                  ? "The agent is researching this company. Its website, contact details and fit score will appear shortly."
                  : "Nothing sent yet."}
              </p>
            ) : (
              <ol className="thread">
                {history.map((m, i) => {
                  const inbound = m.direction === "INBOUND";
                  const call = m.channel === "PHONE";
                  const failed = m.status === "FAILED";
                  const Icon = failed ? CircleAlert : call ? Phone : inbound ? MessageCircle : Mail;
                  const who = call
                    ? "Call"
                    : inbound
                      ? REPLY_LABELS[m.classification ?? "OTHER"] ?? "Replied"
                      : m.step === 0
                        ? "First email"
                        : m.step === null
                          ? "Reply"
                          : `Follow-up ${m.step}`;
                  const isLast = i === history.length - 1;
                  return (
                    <li key={m.id} className={`thread-item${inbound ? " in" : ""}${failed ? " failed" : ""}`}>
                      <span className={`icon-chip ${failed ? "berry" : inbound ? "brass" : call ? "sky" : ""}`}>
                        <Icon size={15} aria-hidden />
                      </span>
                      <details open={isLast || inbound}>
                        <summary>
                          <span className="who">{who}</span>
                          {m.subject && <span className="subj">{m.subject}</span>}
                          {failed ? (
                            <span className="badge badge-berry">{m.error?.startsWith("Cancelled") ? "Cancelled" : "Not sent"}</span>
                          ) : m.status === "APPROVED" ? (
                            <Badge value="APPROVED" />
                          ) : null}
                          <Time date={m.sentAt ?? m.createdAt} />
                        </summary>
                        <pre className="body">{m.body}</pre>
                        {failed && m.error && <p className="hint">{m.error}</p>}
                      </details>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        <aside className="stack">
          <section className="panel">
            <h2>Contact</h2>
            <dl className="facts">
              <dt>
                <UserRound size={14} aria-hidden /> Person
              </dt>
              <dd>
                {lead.contactName ?? <span className="hint">Unknown</span>}
                {lead.contactRole && <div className="hint">{lead.contactRole}</div>}
              </dd>
              <dt>
                <Mail size={14} aria-hidden /> Email
              </dt>
              <dd>
                {lead.email ? <a href={`mailto:${lead.email}`}>{lead.email}</a> : <span className="hint">None found</span>}
                {lead.emailSource && lead.emailSource !== "website" && (
                  <div className="hint">
                    Found via{" "}
                    {lead.emailSource.startsWith("http") ? (
                      <a href={lead.emailSource} target="_blank" rel="noreferrer">
                        {new URL(lead.emailSource).hostname}
                      </a>
                    ) : (
                      lead.emailSource
                    )}
                  </div>
                )}
              </dd>
              <dt>
                <Phone size={14} aria-hidden /> Phone
              </dt>
              <dd>
                {phone ? (
                  <>
                    <a href={`tel:${phone}`}>{phone}</a>
                    <div>
                      <a href={whatsappLink(phone, `Hi${lead.contactName ? ` ${lead.contactName.split(" ")[0]}` : ""}, `)} target="_blank" rel="noreferrer">
                        Message on WhatsApp
                      </a>
                    </div>
                  </>
                ) : (
                  <span className="hint">None found</span>
                )}
              </dd>
            </dl>
          </section>

          <section className="panel">
            <div className="panel-head" style={{ marginBottom: 8 }}>
              <h2>Fit</h2>
              <FitMeter score={lead.fitScore} />
            </div>
            <p className="muted">{lead.fitReason ?? "Not scored yet."}</p>
            {lead.sourceUrl && (
              <p className="hint" style={{ marginTop: 8 }}>
                Found on{" "}
                <a href={lead.sourceUrl} target="_blank" rel="noreferrer">
                  {(() => {
                    try {
                      return new URL(lead.sourceUrl).hostname;
                    } catch {
                      return "source";
                    }
                  })()}
                </a>
              </p>
            )}
          </section>

          <section className="panel">
            <h2 style={{ marginBottom: 10 }}>Research notes</h2>
            <form action={saveNotesAction.bind(null, lead.id)} className="notes-form">
              <textarea name="notes" defaultValue={lead.notes ?? ""} rows={7} placeholder="Anything you learn about them. Claude reads these before writing." />
              <SubmitButton className="btn btn-sm" pendingText="Saving…">
                Save notes
              </SubmitButton>
            </form>
          </section>

          <section className="panel">
            <h2 style={{ marginBottom: 10 }}>Sequence</h2>
            <dl className="facts">
              <dt>Stage</dt>
              <dd>{statusLabel(lead.status)}</dd>
              <dt>Emails sent</dt>
              <dd>{lead.sequenceStep}</dd>
              <dt>Last contact</dt>
              <dd>
                <Time date={lead.lastContactedAt} />
              </dd>
              <dt>Next step</dt>
              <dd>{lead.nextActionAt ? <Time date={lead.nextActionAt} /> : <span className="hint">None scheduled</span>}</dd>
              {openCall && (
                <>
                  <dt>Call</dt>
                  <dd>
                    <Link href="/calls">Planned, due {openCall.dueAt.toLocaleDateString("en-GB")}</Link>
                  </dd>
                </>
              )}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
