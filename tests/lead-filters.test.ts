import { test } from "node:test";
import assert from "node:assert/strict";
import { leadWhere, tabFor } from "../src/lib/lead-filters";

test("maps individual statuses to their tab", () => {
  assert.equal(tabFor("PENDING_APPROVAL"), "QUALIFIED");
  assert.equal(tabFor("BOUNCED"), "DROPPED");
  assert.equal(tabFor("QUALIFIED"), "QUALIFIED");
  assert.equal(tabFor(undefined), "");
  assert.equal(tabFor("NONSENSE"), "");
});

test("builds a where clause from filters", () => {
  assert.deepEqual(leadWhere({}), {});
  const w = leadWhere({ status: "QUALIFIED", business: "b1", q: " acme " });
  assert.deepEqual(w.status, { in: ["QUALIFIED", "PENDING_APPROVAL"] });
  assert.equal(w.businessId, "b1");
  assert.equal(w.OR?.length, 5);
});
