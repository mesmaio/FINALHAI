"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const LINKS = [
  { label: "Speakers", href: "/#past-speakers" },
  { label: "Events", href: "/events" },
  { label: "Agenda", href: "/#agenda" },
  { label: "Team", href: "/team" },
  { label: "FAQ", href: "/#faq" },
  { label: "Sponsors", href: "/sponsors" },
];

/** The bar takes the exact page colour at the spot it sits on, and so do an event's section links. */
function startBar(bar: HTMLElement) {
  const clock = window.taksh;
  if (!clock) return () => {};
  const site = bar.parentElement!;
  const ends = new AbortController();
  const parts = [...site.querySelectorAll<HTMLElement>("main > section, .footer")];
  // The last match is the most exact one.
  const names = parts.map((p) => Object.keys(clock.parts).findLast((name) => p.matches(name)));
  const tabs = site.querySelector<HTMLElement>(".tabs");
  const tabsPart = parts.findIndex((p) => p.contains(tabs));

  const colourAt = (i: number, y: number) => {
    const s = clock.parts[names[i]!];
    const box = parts[i].getBoundingClientRect();
    return clock.blend(s.from, s.to, Math.max(0, ((y - box.top) / box.height - s.hold) / (1 - s.hold)));
  };

  const paint = () => {
    if (!bar.offsetHeight) return; // Next.js keeps this page, but another one is showing
    const i = Math.max(0, parts.findLastIndex((p) => p.getBoundingClientRect().top <= 36));
    const s = names[i] && clock.parts[names[i]];
    let look = "day";
    if (s) {
      const colour = colourAt(i, 36);
      const light = clock.lum(colour) > 0.195;
      look = light ? "paper" : "ink";
      bar.style.setProperty("--bg", colour);
      bar.style.setProperty("--fg", light === s.light ? s.fg : light ? "#0a1230" : "#ffffff");
      bar.style.transition = s.from === s.to ? "" : "none";
    } else if (parts[i].classList.contains("backed")) {
      // An event with its own photo: the bar is midnight blue, like the tint over the photo.
      look = "ink";
      bar.style.setProperty("--bg", "#0a1230");
      bar.style.setProperty("--fg", "#ffffff");
    } else {
      bar.style.removeProperty("--bg");
      bar.style.removeProperty("--fg");
    }
    if (!bar.classList.contains(look)) {
      bar.classList.remove("ink", "paper", "day");
      bar.classList.add(look);
    }
    if (tabs && names[tabsPart]) {
      const box = tabs.getBoundingClientRect();
      tabs.style.setProperty("--here", colourAt(tabsPart, box.top + box.height / 2));
    }
  };

  let due = 0;
  addEventListener("scroll", () => {
    due ||= requestAnimationFrame(() => {
      due = 0;
      paint();
    });
  }, { passive: true, signal: ends.signal });
  const resized = new ResizeObserver(paint);
  resized.observe(site);
  const unwatch = clock.watch(paint);
  paint();

  return () => {
    ends.abort();
    cancelAnimationFrame(due);
    resized.disconnect();
    unwatch();
  };
}

export function Header() {
  const bar = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => startBar(bar.current!), []);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, []);

  return (
    <>
      <button
        type="button"
        className="skip"
        onClick={() => bar.current!.parentElement!.querySelector("main")!.focus()}
      >
        Skip to content
      </button>
      <header ref={bar} className="header day">
        <div className="wrap header-row">
          <Link className="brand" href="/#top">
            <Image className="brand-taksh" src="/assets/logos/taksh.svg" alt="TAKSH, home" width={160} height={28} loading="eager" />
            <Image className="brand-nst" src="/assets/logos/nst-white.webp" alt="Newton School of Technology" width={492} height={132} loading="eager" />
          </Link>
          <nav
            id="nav"
            className={open ? "open" : undefined}
            aria-label="Main"
            onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}
          >
            {LINKS.map(({ label, href }) => (
              <Link key={href} href={href}>{label}</Link>
            ))}
          </nav>
          <button className="menu" type="button" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>
            {open ? "Close" : "Menu"}
          </button>
          <div className="header-end">
            <Image className="on-ink" src="/assets/logos/shark-sphere-dark.webp" alt="Shark Sphere" width={202} height={283} loading="eager" />
            <Image className="on-paper" src="/assets/logos/shark-sphere.webp" alt="Shark Sphere" width={171} height={240} loading="eager" />
            <Link className="btn btn-s" href="/register">Register</Link>
          </div>
        </div>
      </header>
    </>
  );
}
