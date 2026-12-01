import Link from "next/link";
import { ExternalLink, MessageCircle, Phone, PhoneCall } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { LiveRefresh } from "@/components/live-refresh";
import { OutcomeButtons } from "@/components/outcome-buttons";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Time } from "@/components/ui";
import { MAX_CALL_ATTEMPTS } from "@/lib/call-rules";
import { parseScript } from "@/lib/call-script";
import { db } from "@/lib/db";
import { scope } from "@/lib/access";
import { requireWorkspace } from "@/lib/session";
import { whatsappLink } from "@/lib/phone";
import { recordOutcomeAction, skipCallAction } from "./actions";

export const metadata = { title: "Calls" };

const REASONS: Record<string, string> = {
  NO_EMAIL: "Phone is the only way to reach them",
  NOT_BOOKED: "Said yes by email but hasn't booked",
  MANUAL: "You asked for this call",
};

const OUTCOME_LABELS: Record<string, string> = {
  BOOKED: "Booked a meeting",
  INTERESTED: "Interested",
  CALLBACK: "Call back later",
  NO_ANSWER: "No answer",
  NOT_INTERESTED: "Not interested",
  WRONG_NUMBER: "Wrong number",
};

type Search = { id?: string; view?: string };

export default async function CallsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { id, view = "due" } = await searchParams;
  const now = new Date();
  const { workspace } = await requireWorkspace();
  const ws = scope(workspace.id).viaLead;
  const leadSelect = {
    select: { id: true, companyName: true, contactName: true, contactRole: true, location: true, fitReason: true, business: { select: { bookingUrl: true } } },
  } as const;

  const [due, upcoming, done] = await Promise.all([
    db.callTask.findMany({ where: { status: "OPEN", dueAt: { lte: now }, ...ws }, include: { lead: leadSelect }, orderBy: { dueAt: "asc" } }),
    db.callTask.findMany({ where: { OR: [{ status: "OPEN", dueAt: { gt: now } }, { status: "CALLING" }], ...ws }, include: { lead: leadSelect }, orderBy: { dueAt: "asc" } }),
    db.callTask.findMany({
      where: { status: { in: ["DONE", "SKIPPED"] }, ...ws },
      include: { lead: { select: { id: true, companyName: true } } },
      orderBy: { completedAt: "desc" },
      take: 50,
    }),
  ]);

  const list = view === "upcoming" ? upcoming : due;
  const selected = view === "done" ? undefined : (list.find((t) => t.id === id) ?? list[0]);
  const tabs = [
    { key: "due", label: "To call now", n: due.length },
    { key: "upcoming", label: "Later", n: upcoming.length },
    { key: "done", label: "Done", n: done.length },
  ];

  return (
    <div>
      <LiveRefresh seconds={60} />
      <header className="page-head">
        <div>
          <h1>Calls</h1>
          <p className="lede">
            {due.length
              ? `${due.length} call${due.length === 1 ? "" : "s"} to make. Each has a script written from the lead's research, and a WhatsApp message for when they don't pick up.`
              : "No calls to make right now. The agent plans calls for good-fit leads without email, and for interested leads who haven't booked."}
          </p>
        </div>
      </header>

      <nav className="tabs" aria-label="Calls">
        {tabs.map((t) => (
          <Link key={t.key} href={t.key === "due" ? "/calls" : `/calls?view=${t.key}`} aria-current={view === t.key ? "page" : undefined}>
            {t.label}
            <span className="tab-count">{t.n}</span>
          </Link>
        ))}
      </nav>

      {view === "done" ? (
        done.length === 0 ? (
          <div className="panel">
            <p className="empty-note">Calls you record appear here.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Outcome</th>
                  <th>Notes</th>
                  <th>Attempts</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {done.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/leads/${t.lead.id}`} style={{ fontWeight: 600 }}>
                        {t.lead.companyName}
                      </Link>
                    </td>
                    <td>{t.status === "SKIPPED" && !t.outcome ? <Badge value="SKIPPED" /> : OUTCOME_LABELS[t.outcome ?? ""] ?? t.outcome}</td>
                    <td className="notes-cell">{t.notes ?? <span className="hint">None</span>}</td>
                    <td>{t.attempts}</td>
                    <td>
                      <Time date={t.completedAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : list.length === 0 ? (
        <div className="panel caught-up">
          <span className="icon-chip">
            <PhoneCall size={18} aria-hidden />
          </span>
          <div>
            <h2>{view === "upcoming" ? "Nothing scheduled" : "No calls due"}</h2>
            <p className="muted">
              You can prepare a call for any lead with a phone number from its page. <Link href="/leads?status=NEEDS_CALL">See phone-only leads</Link>.
            </p>
          </div>
        </div>
      ) : (
        <div className="triage">
          <ol className="queue" aria-label="Calls">
            {list.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/calls?${new URLSearchParams({ ...(view !== "due" ? { view } : {}), id: t.id })}`}
                  className="queue-item"
                  aria-current={t.id === selected?.id ? "true" : undefined}
                  scroll={false}
                >
                  <span className={`icon-chip ${t.reason === "NOT_BOOKED" ? "" : "brass"}`}>
                    <Phone size={15} aria-hidden />
                  </span>
                  <span className="grow">
                    <span className="title">{t.lead.companyName}</span>
                    <span className="sub">
                      {t.lead.contactName ?? t.phone}
                      {t.attempts ? `, attempt ${t.attempts + 1}` : ""}
                    </span>
                  </span>
                  <Time date={t.dueAt} />
                </Link>
              </li>
            ))}
          </ol>

          {selected && (
            <section className="review" aria-label={`Call ${selected.lead.companyName}`}>
              <div className="call-card">
                <div className="review-head">
                  <div>
                    <h2>{selected.lead.companyName}</h2>
                    <p className="hint">
                      {[selected.lead.contactName, selected.lead.contactRole, selected.lead.location].filter(Boolean).join(", ") || "No contact name"}
                    </p>
                    <p className="muted" style={{ marginTop: 6 }}>
                      {REASONS[selected.reason]}
                      {selected.attempts > 0 && ` This is attempt ${selected.attempts + 1} of ${MAX_CALL_ATTEMPTS}.`}
                    </p>
                  </div>
                  <Link href={`/leads/${selected.lead.id}`} className="btn btn-sm">
                    Open lead <ExternalLink size={13} aria-hidden />
                  </Link>
                </div>
                <div className="dial">
                  <a href={`tel:${selected.phone}`} className="btn btn-primary dial-number">
                    <Phone size={17} aria-hidden /> {selected.phone}
                  </a>
                  <a href={whatsappLink(selected.phone, selected.whatsappText)} target="_blank" rel="noreferrer" className="btn">
                    <MessageCircle size={16} aria-hidden /> WhatsApp them
                  </a>
                </div>
                {selected.status === "CALLING" && <p className="hint">An AI voice call is in progress. Record the outcome when it ends.</p>}
              </div>

              <div className="script">
                {parseScript(selected.script).map((s, i) => (
                  <div key={i} className="script-part">
                    <h3>{s.label}</h3>
                    <p>{s.text}</p>
                  </div>
                ))}
              </div>

              <div className="wa-box">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3>If they don&apos;t pick up, send this on WhatsApp</h3>
                  <CopyButton text={selected.whatsappText} label="Copy message" />
                </div>
                <p>{selected.whatsappText}</p>
              </div>

              <form action={recordOutcomeAction.bind(null, selected.id)} className="panel outcome-form">
                <h2>How did it go?</h2>
                <label className="field">
                  <span className="label">
                    Notes <span className="hint">Optional. Saved in the leadNotes <span className="hint">Optional. Saved to the lead, and Claude reads them later.</span>apos;s history.</span>
                  </span>
                  <textarea name="notes" rows={3} placeholder="e.g. Spoke to Ada, wants a demo after the 10th. Uses Excel for fees." />
                </label>
                <OutcomeButtons />
              </form>
              <form action={skipCallAction.bind(null, selected.id)} className="skip">
                <SubmitButton className="btn btn-sm" pendingText="Skipping…">
                  Skip this call
                </SubmitButton>
              </form>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
