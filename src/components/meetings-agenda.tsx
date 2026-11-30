"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, Mail, Phone, Video } from "lucide-react";
import { SubmitButton } from "./submit-button";

export interface AgendaMeeting {
  id: string;
  startsAt: string; // ISO
  endsAt: string | null;
  joinUrl: string | null;
  provider: string;
  leadId: string;
  company: string;
  contact: string | null;
  email: string | null;
  phone: string | null;
  fitReason: string | null;
  notes: string | null;
  lastTheyWrote: string | null;
  cancel?: (form: FormData) => Promise<void>; // only for meetings you added by hand
}

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function dayLabel(d: Date, now: Date): string {
  const key = (x: Date) => x.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (key(d) === key(now)) return "Today";
  if (key(d) === key(tomorrow)) return "Tomorrow";
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

/**
 * Upcoming meetings grouped by day in the viewer's timezone, each with a
 * short prep panel. Grouping runs in the browser (the server can't know the
 * viewer's timezone), so the first paint shows a simple list.
 */
export function MeetingsAgenda({ meetings }: { meetings: AgendaMeeting[] }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const groups = new Map<string, AgendaMeeting[]>();
  for (const m of meetings) {
    const label = now ? dayLabel(new Date(m.startsAt), now) : "Upcoming";
    groups.set(label, [...(groups.get(label) ?? []), m]);
  }

  return (
    <div className="agenda">
      {[...groups].map(([label, items]) => (
        <section key={label} className="agenda-day">
          <h2 className={label === "Today" ? "today" : undefined}>{label}</h2>
          {items.map((m) => {
            const soon = now && Math.abs(new Date(m.startsAt).getTime() - now.getTime()) < 15 * 60 * 1000;
            return (
              <article key={m.id} className={`meeting${soon ? " soon" : ""}`}>
                <div className="meeting-time">
                  <strong>{time(m.startsAt)}</strong>
                  {m.endsAt && <span className="hint">to {time(m.endsAt)}</span>}
                </div>
                <div className="meeting-main">
                  <div className="meeting-head">
                    <div>
                      <Link href={`/leads/${m.leadId}`} className="meeting-company">
                        {m.company}
                      </Link>
                      <div className="hint">{m.contact ?? "Contact name not known"}</div>
                    </div>
                    <div className="row">
                      {m.joinUrl && (
                        <a href={m.joinUrl} target="_blank" rel="noreferrer" className={`btn btn-sm ${soon ? "btn-brass" : "btn-primary"}`}>
                          <Video size={14} aria-hidden /> Join
                        </a>
                      )}
                      {m.cancel && (
                        <form action={m.cancel}>
                          <SubmitButton className="btn btn-sm btn-ghost-danger" pendingText="Cancelling…">
                            Cancel
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  </div>
                  <details className="prep">
                    <summary>What you know before the call</summary>
                    <dl className="facts">
                      {m.fitReason && (
                        <>
                          <dt>Why they fit</dt>
                          <dd>{m.fitReason}</dd>
                        </>
                      )}
                      {m.lastTheyWrote && (
                        <>
                          <dt>They last wrote</dt>
                          <dd className="quote">{m.lastTheyWrote}</dd>
                        </>
                      )}
                      {m.notes && (
                        <>
                          <dt>Your notes</dt>
                          <dd className="pre">{m.notes}</dd>
                        </>
                      )}
                      <dt>Reach them</dt>
                      <dd className="row">
                        {m.email && (
                          <a href={`mailto:${m.email}`}>
                            <Mail size={13} aria-hidden /> {m.email}
                          </a>
                        )}
                        {m.phone && (
                          <a href={`tel:${m.phone}`}>
                            <Phone size={13} aria-hidden /> {m.phone}
                          </a>
                        )}
                        <Link href={`/leads/${m.leadId}`}>
                          Full history <ExternalLink size={12} aria-hidden />
                        </Link>
                      </dd>
                    </dl>
                  </details>
                </div>
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}
