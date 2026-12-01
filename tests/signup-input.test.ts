import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldErrors, SignUpInput } from "../src/lib/signup-input";

const valid = { name: "Saheed Baba", email: "Saheed@Example.com", password: "correct horse", businessName: "SaheedTech", website: "saheedtech.com" };

test("accepts a valid sign-up and normalises email", () => {
  const r = SignUpInput.safeParse(valid);
  assert.ok(r.success);
  assert.equal(r.data.email, "saheed@example.com");
});

test("website is optional", () => {
  const r = SignUpInput.safeParse({ ...valid, website: "" });
  assert.ok(r.success);
  assert.equal(r.data.website, null);
});

test("reports one message per field", () => {
  const r = SignUpInput.safeParse({ ...valid, email: "nope", password: "short", website: "not a site" });
  assert.ok(!r.success);
  const e = fieldErrors(r.error.issues);
  assert.equal(e.email, "Enter a valid email address");
  assert.equal(e.password, "Use at least 8 characters");
  assert.match(e.website ?? "", /website/);
});
