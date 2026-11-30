import { test } from "node:test";
import assert from "node:assert/strict";
import { extractJSON } from "../src/lib/ai";

test("parses plain JSON", () => {
  assert.deepEqual(extractJSON('{"a":1}'), { a: 1 });
});

test("parses fenced JSON", () => {
  assert.deepEqual(extractJSON('Here you go:\n```json\n[{"a":1}]\n```'), [{ a: 1 }]);
});

test("parses JSON surrounded by prose", () => {
  assert.deepEqual(extractJSON('Sure! {"leads":[]} Hope that helps.'), { leads: [] });
});

test("throws when there is no JSON", () => {
  assert.throws(() => extractJSON("no json here"));
});

import { resolveApiKey } from "../src/lib/ai";

test("resolveApiKey explains missing or wrong keys", () => {
  assert.throws(() => resolveApiKey({}), /empty/);
  assert.throws(() => resolveApiKey({ ANTHROPIC_API_KEY: "sk-ant-oat01-abc" }), /sign-in token/);
  assert.throws(() => resolveApiKey({ ANTHROPIC_API_KEY: "sk-proj-abc" }), /doesn't look like/);
  assert.equal(resolveApiKey({ ANTHROPIC_API_KEY: "sk-ant-usr-abc" }), "sk-ant-usr-abc");
  assert.equal(resolveApiKey({ ANTHROPIC_API_KEY: ' "sk-ant-api03-abc" ' }), "sk-ant-api03-abc");
});

import Anthropic from "@anthropic-ai/sdk";
import { explainApiError } from "../src/lib/ai";

test("explains API errors with a fix", () => {
  const credit = new Anthropic.BadRequestError(400, { type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low to access the Anthropic API." } }, undefined, new Headers());
  assert.match(explainApiError(credit, "m").message, /credit balance.*Billing/);
  const model = new Anthropic.NotFoundError(404, { type: "error", error: { type: "not_found_error", message: "model: claude-x" } }, undefined, new Headers());
  assert.match(explainApiError(model, "claude-x").message, /Check the model name "claude-x"/);
  assert.match(explainApiError(new Error("ECONNRESET"), "m").message, /Couldn't reach/);
});
