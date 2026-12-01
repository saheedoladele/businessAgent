import { test } from "node:test";
import assert from "node:assert/strict";
import { scope } from "../src/lib/scope";

test("workspace filters have the shape Prisma expects", () => {
  assert.deepEqual(scope("w1").business, { business: { workspaceId: "w1" } });
  assert.deepEqual(scope("w1").viaLead, { lead: { business: { workspaceId: "w1" } } });
});
