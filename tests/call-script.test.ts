import { test } from "node:test";
import assert from "node:assert/strict";
import { parseScript } from "../src/lib/call-script";

test("splits a labelled script into sections", () => {
  const s = parseScript(`OPENER: Hi, is this Ada? It's Saheed from SaheedTech. Is now a bad time?

REASON FOR CALLING: I saw you're hiring an accounts officer.

2 QUESTIONS:
- How do you track fees today?
- What happens when a parent pays late?

IF THEY'RE BUSY: No problem, when's better?
**CLOSE**: Could we do 20 minutes on Thursday?`);
  assert.deepEqual(
    s.map((x) => x.label),
    ["Opener", "Reason for calling", "2 questions", "If they're busy", "Close"],
  );
  assert.match(s[2].text, /How do you track fees/);
  assert.equal(s[0].text.startsWith("Hi, is this Ada?"), true);
});

test("doesn't treat ordinary sentences with colons as headings", () => {
  const s = parseScript("OPENER: Hi there.\nNote: keep it short.\nTime: 30 seconds");
  assert.equal(s.length, 1);
  assert.match(s[0].text, /Note: keep it short/);
});

test("unlabelled scripts become one section", () => {
  assert.deepEqual(parseScript("Just say hello."), [{ label: "Script", text: "Just say hello." }]);
});
