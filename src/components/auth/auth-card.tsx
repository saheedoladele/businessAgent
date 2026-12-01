import Link from "next/link";
import { CalendarCheck, Crosshair, Mail, Search, ShieldCheck } from "lucide-react";

/**
 * Split-screen layout for every sign-in/sign-up screen: the form on the
 * left, a panel on the right that shows what LeadHunter does. The panel only
 * makes true claims (no invented testimonials or customer logos).
 */
export function AuthCard({
  title,
  lede,
  children,
  footer,
  panelTitle = "Your next customers, found and booked while you work.",
}: {
  title: string;
  lede?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  panelTitle?: string;
}) {
  return (
    <div className="auth-split">
      <section className="auth-side">
        <Link href="/" className="auth-brand">
          <span className="brand-mark">
            <Crosshair size={18} strokeWidth={2.4} aria-hidden />
          </span>
          LeadHunter
        </Link>
        <div className="auth-body">
          <h1>{title}</h1>
          {lede && <p className="lede">{lede}</p>}
          <div className="auth-content">{children}</div>
          {footer && <p className="auth-footer">{footer}</p>}
        </div>
      </section>
      <AuthPanel title={panelTitle} />
    </div>
  );
}

const STEPS = [
  { icon: Search, text: "Searches the web for companies that match your ideal customer, and checks each one is a real fit." },
  { icon: Mail, text: "Writes a personal email to each one, then follows up with something useful, not just a bump." },
  { icon: CalendarCheck, text: "Reads the replies and sends interested people your booking link, until a meeting is on your calendar." },
];

/** Illustrative only: shows the shape of the pipeline view inside the app. */
const EXAMPLE = [
  { n: 24, l: "Found" },
  { n: 14, l: "Qualified" },
  { n: 9, l: "Emailing" },
  { n: 4, l: "Replied" },
  { n: 2, l: "Booked" },
];

function AuthPanel({ title }: { title: string }) {
  return (
    <aside className="auth-panel" aria-label="What LeadHunter does">
      <div className="auth-panel-inner">
        <h2>{title}</h2>

        <figure className="panel-trail">
          <div className="panel-trail-bar" aria-hidden>
            {EXAMPLE.map((s) => (
              <span key={s.l} style={{ flex: `${s.n} 1 0` }}>
                <strong>{s.n}</strong>
                {s.l}
              </span>
            ))}
          </div>
          <figcaption>Example of the pipeline you&apos;ll see in your dashboard</figcaption>
        </figure>

        <ol className="panel-steps">
          {STEPS.map(({ icon: Icon, text }) => (
            <li key={text}>
              <span className="panel-step-icon">
                <Icon size={16} aria-hidden />
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>

        <p className="panel-trust">
          <ShieldCheck size={16} aria-hidden />
          You approve every first email before it goes out. Every message has an unsubscribe link.
        </p>
      </div>
    </aside>
  );
}
