import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { keyOf, lettersAt } from "../components/acharya-voice.ts";
import { FALLBACK, GREETING, parseAsk, PROMPTS, writtenAnswer } from "./guide.ts";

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

test("recorded answers have their sound file and usable times", () => {
  const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url))), marks = read("../public/assets/voice/lines.json"), lines = read("./acharya-lines.json");
  assert.equal(lines[0].text, GREETING);
  assert.ok(lines.some((line) => line.plain === FALLBACK) && lines.some((line) => line.plain === ask("When is it?")));
  for (const { text } of lines) {
    const key = keyOf(text), line = marks[key];
    assert.equal(line?.at(-2), text.length, `not recorded: ${text}`);
    assert.ok(existsSync(new URL(`../public/assets/voice/${key}.mp3`, import.meta.url)));
    for (let i = 2; i < line.length; i++) assert.ok(line[i] > line[i - 2], `${key}: times out of order`);
    assert.equal(lettersAt(line, -50), 0);
    assert.equal(lettersAt(line, 1e6), text.length);
  }
  assert.equal(lettersAt([0, 100, 10, 200, 30, 400], 300), 20);
});
