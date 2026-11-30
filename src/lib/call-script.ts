/**
 * Split an AI-written call script into labelled sections
 * ("OPENER: ...", "CLOSE: ...") so it reads like a call sheet.
 * Pure and tolerant: unlabelled scripts come back as one section.
 */

export interface ScriptSection {
  label: string; // sentence case, e.g. "Common objections"
  text: string;
}

const HEADING = /^\s*(?:#{1,4}\s*)?\**\s*([A-Z0-9][A-Z0-9 '’/&()-]{2,48}?)\s*\**\s*:\s*\**\s*(.*)$/;

function sentenceCase(label: string): string {
  const s = label.trim().toLowerCase().replace(/\s+/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function parseScript(script: string): ScriptSection[] {
  const sections: ScriptSection[] = [];
  let current: ScriptSection | null = null;

  for (const line of script.replace(/\r\n/g, "\n").split("\n")) {
    const m = line.match(HEADING);
    // Require mostly capitals so ordinary sentences with a colon aren't treated as headings.
    if (m && m[1] === m[1].toUpperCase() && /[A-Z]{3}/.test(m[1])) {
      current = { label: sentenceCase(m[1]), text: m[2].trim() };
      sections.push(current);
    } else if (current) {
      current.text += (current.text ? "\n" : "") + line;
    } else if (line.trim()) {
      current = { label: "Script", text: line };
      sections.push(current);
    }
  }
  return sections
    .map((s) => ({ ...s, text: s.text.replace(/\n{3,}/g, "\n\n").trim() }))
    .filter((s) => s.text);
}
