"use client";

import { useRef } from "react";
import { Search } from "lucide-react";

/** Search box + business picker for the leads list (plain GET form, auto-submits on change). */
export function LeadSearch({
  q,
  status,
  business,
  businesses,
}: {
  q?: string;
  status?: string;
  business?: string;
  businesses: { id: string; name: string }[];
}) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} className="lead-search" action="/leads" role="search">
      {status && <input type="hidden" name="status" value={status} />}
      <div className="input-icon">
        <Search size={16} aria-hidden />
        <input type="search" name="q" defaultValue={q} placeholder="Search company, email, contact or city" aria-label="Search leads" />
      </div>
      {businesses.length > 1 && (
        <select name="business" defaultValue={business ?? ""} onChange={() => form.current?.requestSubmit()} aria-label="Business">
          <option value="">All businesses</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      )}
    </form>
  );
}
