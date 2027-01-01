import type { TakshEvent } from "./events";

export type Line = { who: "you" | "guide"; text: string };

/** Longest question a visitor can send. */
export const MAX_QUESTION = 300;

export const PROMPTS = ["What is TAKSH ’27?", "How do I enter Karobaar?", "What can I win?", "When and where is it?"];

export const GREETING = "Namaste! Main Acharya hoon, aur TAKSH mein aapka guide. Toh bataiye, kya jaanna hai? Summit ke baare mein, Karobaar, dates, prizes... kuch bhi poochhiye.";

const PLACE = "TAKSH ’27 is on Friday, 29 January 2027, at Newton School of Technology, Pune.";
const TIMES = "The timed programme for 29 January is coming soon. The plan so far is at /#agenda.";

const list = (items: { title: string; detail: string }[]) => items.map((item) => `${item.title}: ${item.detail.replace(/\.$/, "")}`).join(". ");
const fee = (event: TakshEvent) => event.rules.find((rule) => rule.includes("₹")) || event.details;

/** Written answers, for when the live AI is off or fails. [words to look for, answer]. Event answers come from the live event rows. */
const ANSWERS: [string[], string | ((event: TakshEvent) => string)][] = [
  [["hi", "hello", "hey", "namaste", "namaskar"], GREETING],
  [["who are you", "acharya", "chanakya", "your name", "are you ai", "are you real"],
    "I am the Acharya, a guide inspired by the teachers of old Takshashila. I answer questions about TAKSH ’27."],
  [["what is taksh", "about taksh", "summit", "e summit", "taksh"],
    "TAKSH ’27 is the flagship E-Summit of Newton School of Technology, Pune, by Shark Sphere. It brings student innovators, startup founders and industry leaders together for one day: Friday, 29 January 2027."],
  [["when", "where", "date", "day", "venue", "place", "location", "city", "address", "pune", "when and where"], PLACE],
  [["time", "timing", "timings", "agenda", "programme", "program", "boardroom", "workshop", "keynote", "panel"], TIMES],
  [["who can attend", "attend", "attending", "visitor", "audience"],
    "University students, aspiring founders, early-stage startup teams, mentors and investors from across India can attend."],
  [["accommodation", "stay", "hotel", "hostel", "outstation"],
    "Finalists will be sent guidance on places to stay near campus once results are out. The details are still to be confirmed."],
  [["speaker", "speakers", "guests", "celebrity"],
    "The 2027 speakers are not announced yet. You can see who has taught our builders before at /#past-speakers."],
  [["sponsor", "sponsors", "sponsorship", "partner", "partnership"],
    "We would be glad to have you. The sponsorship contacts are at /sponsors, or write to taksh@shark-sphere.com."],
  [["contact", "email", "phone", "call", "help", "reach", "question"], "Write to our team at taksh@shark-sphere.com."],
  [["enter", "register", "registration", "sign up", "apply", "join", "participate", "how do i enter", "unstop"],
    (e) => `Registration for ${e.name} is on Unstop. ${e.unstop_url ? "It is open now: start at /register." : "The link opens soon at /register."} The rules are at /events/${e.slug}.`],
  [["fee", "fees", "cost", "price", "pay", "refund", "refundable", "ticket", "pass", "free", "how much"], (e) => `For ${e.name}: ${fee(e)}`],
  [["prize", "prizes", "win", "reward", "cash", "money"],
    (e) => `${e.name}: ${e.prize || "the prizes will be announced"}.${e.prizes.length ? ` ${list(e.prizes)}.` : ""}`],
  [["team", "teams", "alone", "solo", "members", "team size", "eligible", "eligibility", "school", "who can enter"],
    (e) => `${e.name}: ${e.details}. ${e.rules[0] ?? ""}`],
  [["deadline", "last date", "close", "closes", "closing", "round", "rounds", "schedule", "finale", "finalists", "result", "results", "online", "offline"],
    (e) => e.schedule.length ? `${e.name}. ${list(e.schedule)}.` : `The dates for ${e.name} will be announced at /events/${e.slug}.`],
  [["rules", "rule", "judging", "pitch", "deck", "video"], (e) => `${e.summary} The full rules are at /events/${e.slug}.`],
];

export const FALLBACK = "I do not know that yet, and I will not guess. Please ask our team at taksh@shark-sphere.com, or look at /events.";

const plain = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/** The best written answer. Longer phrases count for more than single words. */
export function writtenAnswer(question: string, events: TakshEvent[]) {
  const asked = plain(question);
  const named = events.find((event) => asked.includes(plain(event.name.split(":")[0])));
  const event = named ?? events[0];
  let best = 0, answer = named ? `${named.summary} See /events/${named.slug}.` : FALLBACK;
  for (const [words, reply] of ANSWERS) {
    if (typeof reply !== "string" && !event) continue;
    const score = words.reduce((sum, word) => sum + (asked.includes(` ${word} `) ? word.split(" ").length : 0), 0);
    // "TAKSH" is in half of all questions, so a tie goes to the later, more exact entry
    if (score && score >= best) {
      best = score;
      answer = typeof reply === "string" ? reply : reply(event);
    }
  }
  return answer.trim();
}

/** Checks what the browser sent. Returns null for anything the chat box could not have sent. */
export function parseAsk(body: unknown): { lines: Line[]; adult: boolean } | null {
  if (!body || typeof body !== "object") return null;
  const { lines, adult } = body as { lines?: unknown; adult?: unknown };
  if (!Array.isArray(lines) || !lines.length || lines.length > 9) return null;
  for (const line of lines) {
    if (!line || typeof line.text !== "string" || !line.text.trim()) return null;
    if (line.who !== "you" && line.who !== "guide") return null;
    if (line.text.length > (line.who === "you" ? MAX_QUESTION : 1500)) return null;
  }
  if (lines.at(-1).who !== "you") return null;
  return { lines: lines.map(({ who, text }) => ({ who, text: text.trim() })), adult: adult === true };
}
