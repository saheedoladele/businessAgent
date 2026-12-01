"use client";

import { useEffect, useState } from "react";
import { ActivityItem } from "./activity-item";

export interface FeedEntry {
  id: string;
  type: string;
  detail: string;
  createdAt: string; // ISO
  leadId: string | null;
}

function dayLabel(d: Date, now: Date): string {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

/** Activity grouped by day in the viewer's timezone. */
export function ActivityFeed({ entries }: { entries: FeedEntry[] }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const groups = new Map<string, FeedEntry[]>();
  for (const e of entries) {
    const label = now ? dayLabel(new Date(e.createdAt), now) : "Recent";
    groups.set(label, [...(groups.get(label) ?? []), e]);
  }
  return (
    <div className="feed">
      {[...groups].map(([label, items]) => (
        <section key={label} className="panel">
          <div className="panel-head">
            <h2>{label}</h2>
            <span className="hint">
              {items.length} event{items.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="list">
            {items.map((e) => (
              <ActivityItem key={e.id} a={{ ...e, createdAt: new Date(e.createdAt) }} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
