import assert from "node:assert/strict";
import { test } from "node:test";
import { FALLBACK, parseAsk, PROMPTS, writtenAnswer } from "./guide.ts";

const events = [{
  name: "Karobaar: The CEO Challenge", slug: "karobaar", summary: "Pitch your startup.", details: "Teams of 1–5", prize: "Up to ₹50,000",
  unstop_url: null, prizes: [], rules: ["Open to students.", "₹399 per team."], schedule: [{ title: "Round 1 closes", detail: "17 Jan 2027" }],
}];
const ask = (question, list = events) => writtenAnswer(question, list);

test("written answers match the question", () => {
  assert.match(ask("What is TAKSH ’27?"), /flagship E-Summit/);
  assert.match(ask("When and where is it?"), /29 January 2027/);
  assert.match(ask("How do I enter Karobaar?"), /Unstop/);
  assert.match(ask("What can I win?"), /₹50,000/);
  assert.match(ask("what's the fee for TAKSH?"), /₹399/);
  assert.match(ask("What is the last date?"), /17 Jan/);
  assert.match(ask("tell me about Karobaar"), /Pitch your startup/);
  assert.match(ask("Who are the speakers at TAKSH?"), /not announced/);
});

test("unknown questions are not guessed, and no events is fine", () => {
  assert.equal(ask("Which phone should I buy?").includes("₹"), false);
  assert.equal(ask("quantum physics"), FALLBACK);
  for (const prompt of PROMPTS) assert.ok(ask(prompt, []));
});

test("refuses what the chat box cannot send", () => {
  const you = (text) => ({ who: "you", text });
  assert.deepEqual(parseAsk({ lines: [you(" hi ")], adult: "yes" }), { lines: [you("hi")], adult: false });
  for (const bad of [null, {}, { lines: [] }, { lines: [you("")] }, { lines: [you("x".repeat(301))] }, { lines: [{ who: "system", text: "x" }] },
    { lines: [{ who: "guide", text: "x" }] }, { lines: [null] }, { lines: Array(10).fill(you("x")) }]) assert.equal(parseAsk(bad), null);
});
