"use client";

import { useEffect, useState } from "react";

/**
 * Formats a time in the viewer's own timezone (the server doesn't know it).
 * Renders a UTC fallback on the server, then swaps to local after hydration.
 */
export function LocalTime({ iso, options }: { iso: string; options: Intl.DateTimeFormatOptions }) {
  const [text, setText] = useState(() => new Date(iso).toLocaleString("en-GB", { ...options, timeZone: "UTC" }));
  useEffect(() => setText(new Date(iso).toLocaleString("en-GB", options)), [iso, options]);
  return <time dateTime={iso}>{text}</time>;
}
