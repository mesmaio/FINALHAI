import type { TakshEvent } from "@/lib/events";

export { PAST_SPEAKERS, type Speaker } from "@/lib/speakers-data";

/** Sponsors and partners of earlier Shark Sphere events. */
export const PARTNERS = [
  { name: "GeeksforGeeks", logo: "/assets/logos/gfg.webp", width: 328, height: 180 },
  { name: "Blinkit", logo: "/assets/logos/blinkit.webp", width: 182, height: 180 },
  { name: "Pizza Hut", logo: "/assets/logos/pizza.webp", width: 193, height: 180 },
  { name: "Monster Energy", logo: "/assets/logos/monster.webp", width: 206, height: 180 },
  { name: "InterviewBuddy", logo: "/assets/logos/ib.webp", width: 576, height: 178 },
  { name: "Burger Mines", logo: "/assets/logos/burger.webp", width: 608, height: 180 },
];

/** The questions on the home page. The guide answers from them too. */
export const FAQ = [
  ["Who can attend TAKSH ’27?", "University students, aspiring founders, early-stage startup teams, mentors and investors from across India."],
  ["What is the team size for Karobaar?", "One to five people, so you can enter alone. Teams can mix colleges. Every member must be a current school, UG or PG student."],
  ["Is the competition online or offline?", "Both. Round 1 is online. Up to 8–10 shortlisted teams then pitch in person at Newton School of Technology, Pune, on 29 January 2027."],
  ["Will outstation finalists get accommodation?", "Finalists will be sent guidance on places to stay near campus once results are out. The details are still to be confirmed."],
  ["When do Karobaar entries close?", "Round 1 closes on 17 January 2027 at 11:59 PM IST."],
];

export interface Sponsor {
  name: string;
  /** For example "Title Sponsor" or "Community Partner". */
  tier: string;
  /** Path in /public, for example "/sponsors/acme.svg". */
  logo: string;
  url: string;
}

/** Add confirmed sponsors here. The sponsors page hides the logo grid while this list is empty. */
export const SPONSORS: Sponsor[] = [];

const EVENT_DEFAULTS = {
  about: "",
  unstop_url: null,
  prizes: [],
  announcements: [],
  contacts: [],
  faqs: [],
  published: true,
};

/** Shown only when Supabase is not configured. The live events are in the Supabase `events` table. */
export const FALLBACK_EVENTS: TakshEvent[] = [
  {
    ...EVENT_DEFAULTS,
    id: "karobaar",
    slug: "karobaar",
    name: "Karobaar: The CEO Challenge",
    category: "Startup Pitch",
    tagline: "Think Like a Founder. Pitch Like a CEO.",
    details: "Teams of 1–5 · ₹399 per team · Hybrid",
    prize: "Up to ₹50,000",
    summary:
      "The flagship startup pitch competition of Taksh'27. Submit your pitch deck and video online, then pitch live to founders and investors at the finale.",
    poster_url: "/posters/venture-forge.webp",
    schedule: [
      { title: "Round 1 opens", detail: "30 Dec 2026 · Online" },
      { title: "Round 1 closes", detail: "17 Jan 2027, 11:59 PM IST" },
      { title: "Finalists announced", detail: "20 Jan 2027 · Up to 8–10 teams" },
      { title: "Grand Finale", detail: "29 Jan 2027 · NST Pune" },
    ],
    rules: [
      "Open to current school, UG and PG students.",
      "₹399 per team, strictly non-refundable. Covers Round 1 only.",
      "All members of a finalist team attend the finale in person.",
    ],
    sort_order: 1,
  },
];
