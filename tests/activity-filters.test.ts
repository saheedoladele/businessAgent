import { test } from "node:test";
import assert from "node:assert/strict";
import { activityWhere, weekSummary } from "../src/lib/activity-filters";

test("builds filters per tab", () => {
  assert.deepEqual(activityWhere(), {});
  assert.deepEqual(activityWhere("replies", "b1"), { type: { startsWith: "reply." }, businessId: "b1" });
  assert.deepEqual(activityWhere("nonsense"), {});
});

test("summarises the week in plain English", () => {
  assert.equal(
    weekSummary({ "lead.found": 12, "email.sent": 1, "reply.interested": 2, "reply.question": 1, "reply.bounce": 4, "meeting.booked": 1 }),
    "In the last 7 days: 12 leads found, 1 email sent, 3 replies, 1 meeting booked.",
  );
  assert.equal(weekSummary({}), "No activity in the last 7 days.");
});
