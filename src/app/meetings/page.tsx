import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { LocalTime } from "@/components/local-time";
import { MeetingsAgenda, type AgendaMeeting } from "@/components/meetings-agenda";
import { MeetingTimeForm } from "@/components/meeting-time-form";
import { db } from "@/lib/db";
import { scope } from "@/lib/access";
import { requireWorkspace } from "@/lib/session";
import { addMeetingAction, cancelMeetingAction } from "./actions";

export const metadata = { title: "Meetings" };

const WHEN: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };

export default async function MeetingsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view = "upcoming" } = await searchParams;
  const now = new Date();
  const { workspace } = await requireWorkspace();
  const ws = scope(workspace.id);
  const inProgress = new Date(now.getTime() - 60 * 60 * 1000); // keep a meeting visible for an hour after it starts

  const [upcoming, past, cancelled, unscheduled] = await Promise.all([
    db.meeting.findMany({
      where: { cancelledAt: null, startsAt: { gte: inProgress }, ...ws.viaLead },
      orderBy: { startsAt: "asc" },
      include: {
        lead: {
          select: {
            id: true, companyName: true, contactName: true, email: true, phone: true, fitReason: true, notes: true,
            messages: { where: { direction: "INBOUND" }, orderBy: { createdAt: "desc" }, take: 1, select: { body: true } },
          },
        },
      },
    }),
    db.meeting.findMany({
      where: { cancelledAt: null, startsAt: { lt: inProgress }, ...ws.viaLead },
      orderBy: { startsAt: "desc" },
      take: 50,
      include: { lead: { select: { id: true, companyName: true, contactName: true } } },
    }),
    db.meeting.findMany({
      where: { cancelledAt: { not: null }, ...ws.viaLead },
      orderBy: { cancelledAt: "desc" },
      take: 50,
      include: { lead: { select: { id: true, companyName: true, status: true } } },
    }),
    db.lead.findMany({
      where: { status: "MEETING_SCHEDULED", meetings: { none: { cancelledAt: null } }, ...ws.business },
      select: { id: true, companyName: true, contactName: true, phone: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const agenda: AgendaMeeting[] = upcoming.map((m) => ({
    id: m.id,
    startsAt: m.startsAt.toISOString(),
    endsAt: m.endsAt?.toISOString() ?? null,
    joinUrl: m.joinUrl,
    provider: m.provider,
    leadId: m.lead.id,
    company: m.lead.companyName,
    contact: m.lead.contactName,
    email: m.lead.email,
    phone: m.lead.phone,
    fitReason: m.lead.fitReason,
    notes: m.lead.notes,
    lastTheyWrote: m.lead.messages[0]?.body.slice(0, 400) ?? null,
    ...(m.provider === "manual" ? { cancel: cancelMeetingAction.bind(null, m.id) } : {}),
  }));

  const tabs = [
    { key: "upcoming", label: "Upcoming", n: upcoming.length },
    { key: "past", label: "Past", n: past.length },
    { key: "cancelled", label: "Cancelled", n: cancelled.length },
  ];

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Meetings</h1>
          <p className="lede">
            {upcoming.length
              ? `${upcoming.length} meeting${upcoming.length === 1 ? "" : "s"} coming up. Times are shown in your timezone.`
              : "No meetings coming up yet. Bookings through your Cal.com link appear here automatically."}
          </p>
        </div>
      </header>

      {unscheduled.length > 0 && (
        <section className="panel needs-time">
          <h2>Booked, but no time recorded</h2>
          <p className="hint" style={{ margin: "4px 0 12px" }}>
            These leads agreed to meet on a call or by email, outside your booking link. Add the time so they show up here.
          </p>
          <div className="list">
            {unscheduled.map((l) => (
              <div key={l.id} className="list-item needs-time-row">
                <div className="grow">
                  <Link href={`/leads/${l.id}`} className="title">
                    {l.companyName}
                  </Link>
                  <div className="sub">{l.contactName ?? l.phone ?? ""}</div>
                </div>
                <MeetingTimeForm action={addMeetingAction.bind(null, l.id)} />
              </div>
            ))}
          </div>
        </section>
      )}

      <nav className="tabs" aria-label="Meetings">
        {tabs.map((t) => (
          <Link key={t.key} href={t.key === "upcoming" ? "/meetings" : `/meetings?view=${t.key}`} aria-current={view === t.key ? "page" : undefined}>
            {t.label}
            <span className="tab-count">{t.n}</span>
          </Link>
        ))}
      </nav>

      {view === "upcoming" &&
        (agenda.length ? (
          <MeetingsAgenda meetings={agenda} />
        ) : (
          <div className="panel caught-up">
            <span className="icon-chip">
              <CalendarCheck size={18} aria-hidden />
            </span>
            <div>
              <h2>Nothing on the calendar yet</h2>
              <p className="muted">
                When an interested lead books through your link, it lands here with everything you know about them. <Link href="/leads?status=INTERESTED">See interested leads</Link>.
              </p>
            </div>
          </div>
        ))}

      {view !== "upcoming" && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>{view === "past" ? "When" : "Was booked for"}</th>
                <th>{view === "past" ? "With" : "Lead now"}</th>
              </tr>
            </thead>
            <tbody>
              {(view === "past" ? past : cancelled).map((m) => (
                <tr key={m.id}>
                  <td>
                    <Link href={`/leads/${m.lead.id}`} style={{ fontWeight: 600 }}>
                      {m.lead.companyName}
                    </Link>
                  </td>
                  <td>
                    <LocalTime iso={m.startsAt.toISOString()} options={WHEN} />
                  </td>
                  <td>
                    {"contactName" in m.lead
                      ? (m.lead.contactName ?? <span className="hint">Unknown</span>)
                      : "status" in m.lead
                        ? String(m.lead.status).replace(/_/g, " ").toLowerCase()
                        : null}
                  </td>
                </tr>
              ))}
              {(view === "past" ? past : cancelled).length === 0 && (
                <tr>
                  <td colSpan={3} className="empty-note">
                    {view === "past" ? "No past meetings yet." : "No cancellations."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
