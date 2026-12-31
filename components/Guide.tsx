"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GREETING, MAX_QUESTION, PROMPTS, type Line } from "@/lib/guide";
import type { startAcharya } from "./acharya-scene";
import { motion } from "./motion";

const OFFLINE = "I cannot answer right now. Please try again in a moment, or write to taksh@shark-sphere.com.";
const NAMES: Record<string, string> = {
  "/register": "Register", "/events": "Events", "/sponsors": "Sponsors", "/#agenda": "Agenda", "/#faq": "FAQ", "/#past-speakers": "Past speakers",
};
const PLACES = /(\/events\/[a-z0-9-]+|\/#(?:agenda|faq|past-speakers)|\/(?:register|events|sponsors)\b|taksh@shark-sphere\.com)/;

/** Only our own pages and our own address become links, whatever an answer says. */
function Words({ text }: { text: string }) {
  return text.split(PLACES).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.includes("@")) return <a key={i} href={`mailto:${part}`}>{part}</a>;
    return <Link key={i} href={part}>{NAMES[part] ?? "the event page"}</Link>;
  });
}

function Panel({ onClose }: { onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>([{ who: "guide", text: GREETING }]);
  const [shown, setShown] = useState(0); // letters of the last answer already on screen
  const [busy, setBusy] = useState(false);
  const [offer, setOffer] = useState(false);
  const [draft, setDraft] = useState("");
  const [view, setView] = useState("");
  const adult = useRef(false);
  const canvas = useRef<HTMLCanvasElement>(null), field = useRef<HTMLInputElement>(null), log = useRef<HTMLDivElement>(null);
  const figure = useRef<ReturnType<typeof startAcharya>>(undefined);
  const last = lines.at(-1)!, talking = last.who === "guide" && shown < last.text.length;

  useEffect(() => {
    const ends = new AbortController();
    try { adult.current = localStorage.getItem("taksh-adult") === "yes"; } catch { /* storage is off */ }
    import("./acharya-scene").then((scene) => {
      if (ends.signal.aborted) return;
      figure.current = scene.startAcharya(canvas.current!, ends.signal, !matchMedia(motion).matches);
      setView("live");
    }).catch(() => { if (!ends.signal.aborted) setView("still"); });
    // A phone would open its keyboard over him
    if (matchMedia("(hover:hover)").matches) field.current!.focus({ preventScroll: true });
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", close);
    return () => { ends.abort(); figure.current = undefined; removeEventListener("keydown", close); };
  }, [onClose]);

  // He says the last answer letter by letter, and his mouth follows the vowels
  useEffect(() => {
    if (last.who !== "guide") return;
    const { text } = last, first = lines.length === 1;
    if (!matchMedia(motion).matches) {
      const now = requestAnimationFrame(() => setShown(text.length));
      return () => cancelAnimationFrame(now);
    }
    let raf = 0, begun = 0, mouth = 0;
    const lead = first ? 1700 : 120, mood = PLACES.test(text) ? "point" : "talk"; // he walks in before he greets
    const frame = (now: number) => {
      begun ||= now;
      const n = Math.max(0, Math.min(text.length, Math.floor((now - begun - lead) / 24)));
      if (n) {
        figure.current?.mood(first ? "wave" : mood);
        mouth += ((/[aeiou]/i.test(text[n - 1]) ? 1 : /[\s.,?]/.test(text[n - 1]) ? 0 : .35) - mouth) * .4;
        figure.current?.speak(mouth);
        setShown((was) => Math.max(was, n));
      }
      if (n < text.length) raf = requestAnimationFrame(frame);
      else { figure.current?.speak(0); rest = window.setTimeout(() => figure.current?.mood("idle"), 900); }
    };
    let rest = 0;
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); clearTimeout(rest); figure.current?.speak(0); };
  }, [last, lines.length]);

  useEffect(() => { log.current!.scrollTop = log.current!.scrollHeight; }, [lines, shown, busy, offer]);

  async function ask(text: string, again = false) {
    const question = text.trim();
    if (!question || busy) return;
    const next: Line[] = again ? lines.slice(0, -1) : [...lines, { who: "you", text: question }];
    setLines(next); setDraft(""); setOffer(false); setBusy(true); setShown(0);
    figure.current?.mood("think");
    let answer = OFFLINE;
    try {
      const reply = await fetch("/api/ask", {
        method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(14_000),
        body: JSON.stringify({ lines: next.slice(1).slice(-9), adult: adult.current }),
      });
      if (reply.ok) {
        const data = await reply.json();
        answer = data.answer;
        setOffer(!!data.offer);
      }
    } catch { /* no network, or too slow */ }
    setBusy(false);
    setLines([...next, { who: "guide", text: answer }]);
  }
  const submit = (e: FormEvent) => { e.preventDefault(); ask(draft); };
  const goLive = () => {
    adult.current = true;
    try { localStorage.setItem("taksh-adult", "yes"); } catch { /* storage is off */ }
    ask(lines.at(-2)!.text, true);
  };

  return (
    <section className={`guide-panel ${view}`} role="dialog" aria-label="Ask the Acharya">
      <div className="guide-figure" aria-hidden="true">
        <Image src="/assets/3d/acharya.webp" width={480} height={815} alt="" unoptimized />
        <canvas ref={canvas} />
      </div>
      <div className="guide-chat">
        <header>
          <div>
            <h2>The Acharya</h2>
            <p>Your guide to TAKSH ’27</p>
          </div>
          <button className="guide-close" type="button" onClick={onClose}><span className="sr">Close</span></button>
        </header>
        <div className="guide-log" ref={log} tabIndex={0} role="group" aria-label="Conversation" onClick={() => talking && setShown(last.text.length)}>
          {lines.map(({ who, text }, i) => (
            <p key={i} className={who}>
              <span className="sr">{who === "you" ? "You: " : "Acharya: "}</span>
              {i === lines.length - 1 && talking
                ? <><span aria-hidden="true">{text.slice(0, shown)}</span><span className="sr">{text}</span></>
                : <Words text={text} />}
            </p>
          ))}
          {busy && <p className="guide dots" aria-hidden="true"><i /><i /><i /></p>}
          {offer && !busy && !talking && (
            <div className="guide-offer">
              <p>I can also answer with live AI, by Google Gemini. It is only for people aged 18 or older.</p>
              <button type="button" onClick={goLive}>I am 18 or older</button>
            </div>
          )}
        </div>
        <p className="sr" role="status">{busy ? "The Acharya is thinking." : last.who === "guide" ? last.text : ""}</p>
        {lines.length === 1 && (
          <ul className="guide-prompts">
            {PROMPTS.map((prompt) => <li key={prompt}><button type="button" onClick={() => ask(prompt)}>{prompt}</button></li>)}
          </ul>
        )}
        <form onSubmit={submit}>
          <input ref={field} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_QUESTION} placeholder="Ask about TAKSH ’27" aria-label="Your question" enterKeyHint="send" autoComplete="off" />
          <button className="btn" type="submit" disabled={busy || !draft.trim()}>Ask</button>
        </form>
        <p className="guide-note">AI answers can be wrong. Do not share personal details.</p>
      </div>
    </section>
  );
}

/** The Acharya waits in the corner of every public page. The conversation goes with the visitor from page to page. */
export function Guide() {
  const [open, setOpen] = useState(false), [small, setSmall] = useState(false), button = useRef<HTMLButtonElement>(null), was = useRef(false);
  const [close] = useState(() => () => setOpen(false));
  useEffect(() => {
    if (was.current && !open) button.current?.focus({ preventScroll: true });
    was.current = open;
  }, [open]);
  useEffect(() => {
    const fold = () => setSmall(scrollY > innerHeight * .4);
    addEventListener("scroll", fold, { passive: true });
    return () => removeEventListener("scroll", fold);
  }, []);
  if (usePathname().startsWith("/admin")) return null;
  return (
    <aside className="guide" aria-label="Guide">
      {open
        ? <Panel onClose={close} />
        : (
          <button ref={button} className={`guide-open${small ? " small" : ""}`} type="button" onClick={() => setOpen(true)} onPointerEnter={() => { import("./acharya-scene").catch(() => {}); }}>
            <Image src="/assets/3d/acharya-face.webp" width={144} height={144} alt="" unoptimized />
            <span>Ask the Acharya</span>
          </button>
        )}
    </aside>
  );
}
