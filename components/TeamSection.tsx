"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./TeamSection.module.css";

gsap.registerPlugin(ScrollTrigger);

type CropClass =
  | "imgMannat"
  | "imgAnuradha"
  | "imgManvik"
  | "imgShlok"
  | "imgGaurav"
  | "imgContain";

interface TeamMember {
  name: string;
  role: string;
  squad: string;
  portfolio?: string;
  image: string;
  alt: string;
  objectPosition?: string;
  cropClass?: CropClass;
}

const CO_CONVENORS: TeamMember[] = [
  {
    name: "Yasir Eqbal",
    role: "Co-Convenor",
    squad: "Founding Organising Committee",
    portfolio: "Strategy, Vision & Overall Leadership",
    image: "/assets/teams/yasir-eqbal.webp",
    alt: "Yasir Eqbal, Co-Convenor for Strategy, Vision & Overall Leadership",
    cropClass: "imgContain",
  },
  {
    name: "Amartya Madhav Mishra",
    role: "Co-Convenor",
    squad: "Founding Organising Committee",
    portfolio: "Operations & Event Execution",
    image: "/assets/teams/amartya-mishra.webp",
    alt: "Amartya Madhav Mishra, Co-Convenor for Operations & Event Execution",
    objectPosition: "50% 20%",
  },
  {
    name: "Abhiman Raj",
    role: "Co-Convenor",
    squad: "Founding Organising Committee",
    portfolio: "Technology & Digital Experience",
    image: "/assets/teams/abhiman-raj.webp",
    alt: "Abhiman Raj, Co-Convenor for Technology & Digital Experience",
    objectPosition: "50% 15%",
  },
  {
    name: "Rameez Rahman",
    role: "Co-Convenor",
    squad: "Founding Organising Committee",
    portfolio: "Marketing, Partnerships & Outreach",
    image: "/assets/teams/rameez-rahman.webp",
    alt: "Rameez Rahman, Co-Convenor for Marketing, Partnerships & Outreach",
    objectPosition: "50% 28%",
  },
];

const EVENTS_HEADS: TeamMember[] = [
  {
    name: "Mannat Tehlani",
    role: "Events Head",
    squad: "Events Heads",
    portfolio: "“Choreographing chaos into main-stage magic.”",
    image: "/assets/teams/mannat-tehlani.webp",
    alt: "Mannat Tehlani, Events Head",
    cropClass: "imgMannat",
  },
  {
    name: "Shyamli Bakale",
    role: "Events Head",
    squad: "Events Heads",
    portfolio: "“Zero dead air, all energy.”",
    image: "/assets/teams/shyamli-bakale.webp",
    alt: "Shyamli Bakale, Events Head",
    objectPosition: "50% 20%",
  },
  {
    name: "Chetas Patel",
    role: "Events Head",
    squad: "Events Heads",
    portfolio: "“Run-of-show down to the second.”",
    image: "/assets/teams/chetas-patel.webp",
    alt: "Chetas Patel, Events Head",
    objectPosition: "50% 18%",
  },
  {
    name: "Jinisha Tikariha",
    role: "Events Head",
    squad: "Events Heads",
    portfolio: "“Where every cue hits on beat.”",
    image: "/assets/teams/jinisha-tikariha.webp",
    alt: "Jinisha Tikariha, Events Head",
    objectPosition: "50% 20%",
  },
];

const TECH_TEAM: TeamMember[] = [
  {
    name: "Sousnigdho Das",
    role: "Tech Team",
    squad: "Tech Team",
    portfolio: "“Shipping at 2 AM, steady at 9.”",
    image: "/assets/teams/sousnigdho-das.webp",
    alt: "Sousnigdho Das, Tech Team",
    objectPosition: "50% 10%",
  },
  {
    name: "Anuradha Gaur",
    role: "Tech Team",
    squad: "Tech Team",
    portfolio: "“Clean systems, zero friction.”",
    image: "/assets/teams/anuradha-gaur.webp",
    alt: "Anuradha Gaur, Tech Team",
    cropClass: "imgAnuradha",
  },
  {
    name: "Manas Santosh Dalavi",
    role: "Tech Team",
    squad: "Tech Team",
    portfolio: "“Every pixel wired to perform.”",
    image: "/assets/teams/manas-dalavi.webp",
    alt: "Manas Santosh Dalavi, Tech Team",
    objectPosition: "50% 22%",
  },
  {
    name: "Yash Chaudhari",
    role: "Tech Team",
    squad: "Tech Team",
    portfolio: "“Built fast, tested under pressure.”",
    image: "/assets/teams/yash-chaudhari.webp",
    alt: "Yash Chaudhari, Tech Team",
    objectPosition: "50% 15%",
  },
];

const SPONSORSHIP_TEAM: TeamMember[] = [
  {
    name: "Sunny Pandey",
    role: "Sponsorship Lead",
    squad: "Sponsorship Team",
    portfolio: "“Turning cold outreach into real belief.”",
    image: "/assets/teams/sunny-pandey.webp",
    alt: "Sunny Pandey, Sponsorship Lead",
    objectPosition: "50% 20%",
  },
  {
    name: "Manvik Sherawat",
    role: "Sponsorship Team",
    squad: "Sponsorship Team",
    portfolio: "“Backing bold ideas with real partners.”",
    image: "/assets/teams/manvik-sherawat.webp",
    alt: "Manvik Sherawat, Sponsorship Team",
    cropClass: "imgManvik",
  },
  {
    name: "Nitish Singla",
    role: "Sponsorship Team",
    squad: "Sponsorship Team",
    portfolio: "“Value exchanged, trust compounded.”",
    image: "/assets/teams/nitish-singla.webp",
    alt: "Nitish Singla, Sponsorship Team",
    objectPosition: "50% 20%",
  },
];

const DECOR_TEAM: TeamMember[] = [
  {
    name: "Shlok Joshi",
    role: "Decor Team",
    squad: "Decor Team",
    portfolio: "“Turning blank walls into atmosphere.”",
    image: "/assets/teams/shlok-joshi.webp",
    alt: "Shlok Joshi, Decor Team",
    cropClass: "imgShlok",
  },
  {
    name: "Krisha Jogiya",
    role: "Decor Team",
    squad: "Decor Team",
    portfolio: "“Crafted in detail, felt at first glance.”",
    image: "/assets/teams/krisha-jogiya.webp",
    alt: "Krisha Jogiya, Decor Team",
    objectPosition: "55% 20%",
  },
];

const VOLUNTEERS: TeamMember[] = [
  {
    name: "Vishwa Solanki",
    role: "Volunteer",
    squad: "Volunteers",
    portfolio: "“First in the room, last to leave.”",
    image: "/assets/teams/vishwa-solanki.webp",
    alt: "Vishwa Solanki, Volunteer",
    objectPosition: "50% 25%",
  },
  {
    name: "Smit Mane",
    role: "Volunteer",
    squad: "Volunteers",
    portfolio: "“Keeping every floor moving smoothly.”",
    image: "/assets/teams/smit-mane.webp",
    alt: "Smit Mane, Volunteer",
    objectPosition: "50% 25%",
  },
  {
    name: "Prisha Pandya",
    role: "Volunteer",
    squad: "Volunteers",
    portfolio: "“Warmth at every check-in desk.”",
    image: "/assets/teams/prisha-pandya.webp",
    alt: "Prisha Pandya, Volunteer",
    objectPosition: "50% 20%",
  },
  {
    name: "Sharwari Ghodase",
    role: "Volunteer",
    squad: "Volunteers",
    portfolio: "“Always where the moment needs hands.”",
    image: "/assets/teams/sharwari-ghodase.webp",
    alt: "Sharwari Ghodase, Volunteer",
    objectPosition: "50% 20%",
  },
  {
    name: "Gaurav Gangwani",
    role: "Volunteer",
    squad: "Volunteers",
    portfolio: "“Quiet hustle behind every smooth turn.”",
    image: "/assets/teams/gaurav-gangwani.webp",
    alt: "Gaurav Gangwani, Volunteer",
    cropClass: "imgGaurav",
  },
  {
    name: "Raghav Motwani",
    role: "Volunteer",
    squad: "Volunteers",
    portfolio: "“Built on grit and good energy.”",
    image: "/assets/teams/raghav-motwani.webp",
    alt: "Raghav Motwani, Volunteer",
    objectPosition: "50% 20%",
  },
];

const ALL_MEMBERS: TeamMember[] = [
  ...CO_CONVENORS,
  ...EVENTS_HEADS,
  ...TECH_TEAM,
  ...SPONSORSHIP_TEAM,
  ...DECOR_TEAM,
  ...VOLUNTEERS,
];

const CHAPTERS = [
  { id: "team", num: "01", label: "Committee" },
  { id: "events-heads", num: "02", label: "Events" },
  { id: "tech-team", num: "03", label: "Tech" },
  { id: "sponsorship-team", num: "04", label: "Sponsorship" },
  { id: "decor-team", num: "05", label: "Decor" },
  { id: "volunteers", num: "06", label: "Volunteers" },
];

function PortraitCard({
  member,
  className = "",
  onSelect,
}: {
  member: TeamMember;
  className?: string;
  onSelect: (member: TeamMember, portraitEl: HTMLElement | null) => void;
}) {
  const portraitRef = useRef<HTMLDivElement>(null);
  const cardBtnRef = useRef<HTMLButtonElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = cardBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty("--rx", `${(-py * 6).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(px * 7).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    const el = cardBtnRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div className={className} data-card>
      <button
        ref={cardBtnRef}
        type="button"
        className={styles.cardBtn}
        onClick={() => onSelect(member, portraitRef.current)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`View ${member.name}, ${member.role}`}
      >
        <div className={styles.passCard}>
          {/* Top Clean White Card */}
          <div className={styles.passTop}>
            <div ref={portraitRef} className={styles.portrait}>
              <Image
                src={member.image}
                alt={member.alt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 25vw"
                className={`${styles.img} ${member.cropClass ? styles[member.cropClass] : ""}`}
                style={
                  member.objectPosition
                    ? { objectPosition: member.objectPosition }
                    : undefined
                }
              />
              <span className={styles.cornerTL} aria-hidden="true" />
              <span className={styles.cornerTR} aria-hidden="true" />
              <span className={styles.cornerBL} aria-hidden="true" />
              <span className={styles.cornerBR} aria-hidden="true" />
            </div>
          </div>

          {/* Perforated Tear-Line */}
          <div className={styles.passDivider} aria-hidden="true">
            <span className={styles.tearLine} />
          </div>

          {/* Bottom 3D Gold / Silver Stub with Ink-Carved Name */}
          <div className={styles.passStub}>
            <span className={styles.role}>{member.role}</span>

            <div className={styles.carvedWrap}>
              <h3 className={styles.name} data-ink-name>
                {member.name}
              </h3>
              <span className={styles.inkNib} data-ink-nib aria-hidden="true" />
              <svg
                className={styles.inkStrokeSvg}
                viewBox="0 0 220 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M2 7.5 C 48 3.2, 118 10.4, 218 4.8"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  pathLength={1}
                  data-ink-path
                />
              </svg>
            </div>

            {member.portfolio && (
              <p className={styles.portfolio}>{member.portfolio}</p>
            )}
          </div>
        </div>
      </button>
    </div>
  );
}

export function TeamSection() {
  const [activeChapter, setActiveChapter] = useState("team");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogPortraitRef = useRef<HTMLDivElement>(null);
  const dialogContentRef = useRef<HTMLDivElement>(null);
  const sourceRectRef = useRef<DOMRect | null>(null);

  const activeMember =
    selectedIndex !== null ? ALL_MEMBERS[selectedIndex] : null;

  /* ---------- GSAP + ScrollTrigger Choreography ---------- */
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      /* Scroll progress hairline along sticky chapter bar */
      const progressEl = root.querySelector<HTMLElement>("[data-scroll-progress]");
      if (progressEl) {
        gsap.to(progressEl, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        });
      }

      /* Active chapter tracking */
      CHAPTERS.forEach(({ id }) => {
        const sec = root.querySelector<HTMLElement>(`#${id}`);
        if (!sec) return;
        ScrollTrigger.create({
          trigger: sec,
          start: "top 45%",
          end: "bottom 45%",
          onEnter: () => setActiveChapter(id),
          onEnterBack: () => setActiveChapter(id),
        });
      });

      /* Department kinetic deck deal + scroll-scrubbed ink-carved name inscription */
      const isMobile = window.innerWidth <= 640;
      const animateGuild = (selector: string, startAt = "top 82%") => {
        const cards = gsap.utils.toArray<HTMLElement>(`${selector} [data-card]`, root);
        if (!cards.length) return;

        gsap.from(cards, {
          y: isMobile ? 22 : 38,
          rotateZ: isMobile ? 0 : (i) => (i % 2 === 0 ? -1.4 : 1.4),
          opacity: 0,
          duration: isMobile ? 0.6 : 0.85,
          stagger: isMobile ? 0.06 : 0.09,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: { trigger: selector, start: isMobile ? "top 88%" : startAt, once: true },
        });

        const names = gsap.utils.toArray<HTMLElement>(`${selector} [data-ink-name]`, root);
        const nibs = gsap.utils.toArray<HTMLElement>(`${selector} [data-ink-nib]`, root);
        const paths = gsap.utils.toArray<SVGPathElement>(`${selector} [data-ink-path]`, root);

        const carveTl = gsap.timeline({
          scrollTrigger: {
            trigger: selector,
            start: isMobile ? "top 92%" : "top 84%",
            end: isMobile ? "top 58%" : "top 32%",
            scrub: isMobile ? 0.35 : 0.65,
          },
        });

        carveTl
          .fromTo(
            names,
            {
              clipPath: "inset(0 100% 0 0)",
              letterSpacing: "0.05em",
              opacity: 0.28,
            },
            {
              clipPath: "inset(0 0% 0 0)",
              letterSpacing: "-0.025em",
              opacity: 1,
              duration: 1,
              stagger: 0.16,
              ease: "none",
            },
            0
          )
          .fromTo(
            nibs,
            { left: "0%", opacity: 0 },
            {
              left: "100%",
              opacity: 1,
              duration: 0.9,
              stagger: 0.16,
              ease: "none",
            },
            0
          )
          .to(
            nibs,
            { opacity: 0, duration: 0.15, stagger: 0.16 },
            0.88
          )
          .fromTo(
            paths,
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              duration: 1,
              stagger: 0.16,
              ease: "none",
            },
            0.08
          );
      };

      animateGuild("#team", "top 85%");
      animateGuild("#events-heads", "top 80%");
      animateGuild("#tech-team", "top 80%");
      animateGuild("#sponsorship-team", "top 80%");
      animateGuild("#decor-team", "top 80%");
      animateGuild("#volunteers", "top 80%");
    }, root);

    return () => ctx.revert();
  }, []);

  /* Spotlight <dialog> syncs to time.js night/day theme */
  useEffect(() => {
    const dialog = dialogRef.current;
    const clock = window.taksh;
    if (!dialog || !clock) return;

    const syncTheme = () => {
      const s = clock.parts[".page>.section.ink"] as
        | {
            bg?: string;
            fg?: string;
            dim?: string;
            line?: string;
            panel?: string;
            acc?: string;
          }
        | undefined;
      if (!s) return;
      if (s.bg) dialog.style.setProperty("--bg", s.bg);
      if (s.fg) dialog.style.setProperty("--fg", s.fg);
      if (s.dim) dialog.style.setProperty("--dim", s.dim);
      if (s.line) dialog.style.setProperty("--line", s.line);
      if (s.panel) dialog.style.setProperty("--panel", s.panel);
      if (s.acc) dialog.style.setProperty("--acc", s.acc);
    };

    syncTheme();
    return clock.watch(syncTheme);
  }, []);

  /* Shared-Element FLIP transition into Profile Modal */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedIndex !== null && !dialog.open) {
      dialog.showModal();
      const targetEl = dialogPortraitRef.current;
      const contentEl = dialogContentRef.current;
      const from = sourceRectRef.current;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (targetEl && from && !reduced) {
        const to = targetEl.getBoundingClientRect();
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        const sx = from.width / Math.max(1, to.width);
        const sy = from.height / Math.max(1, to.height);

        gsap.fromTo(
          targetEl,
          { x: dx, y: dy, scaleX: sx, scaleY: sy, transformOrigin: "top left" },
          {
            x: 0,
            y: 0,
            scaleX: 1,
            scaleY: 1,
            duration: 0.48,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }
      if (contentEl && !reduced) {
        gsap.fromTo(
          contentEl,
          { opacity: 0, x: 18 },
          { opacity: 1, x: 0, duration: 0.4, delay: 0.08, ease: "power2.out" }
        );
      }
      sourceRectRef.current = null;
    } else if (selectedIndex === null && dialog.open) {
      dialog.close();
    }
  }, [selectedIndex]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % ALL_MEMBERS.length
        );
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSelectedIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + ALL_MEMBERS.length) % ALL_MEMBERS.length
        );
      }
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, [selectedIndex]);

  const openMember = (
    member: TeamMember,
    portraitEl: HTMLElement | null
  ) => {
    sourceRectRef.current = portraitEl?.getBoundingClientRect() ?? null;
    const idx = ALL_MEMBERS.findIndex((m) => m.name === member.name);
    if (idx >= 0) setSelectedIndex(idx);
  };

  const scrollToChapter = (
    e: React.MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    const target = rootRef.current?.querySelector<HTMLElement>(`#${id}`);
    if (!target) return;
    e.preventDefault();
    const y = Math.max(
      0,
      target.getBoundingClientRect().top + window.scrollY - 122
    );
    window.scrollTo({
      top: y,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <div ref={rootRef}>
      {/* ================================================================
          STICKY CHAPTER NAVIGATOR
         ================================================================ */}
      <div className={styles.chapterNavWrap}>
        <nav className="wrap" aria-label="Team chapters">
          <div className={styles.chapterNav}>
            {CHAPTERS.map(({ id, num, label }) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={(e) => scrollToChapter(e, id)}
                className={`${styles.chapterPill} ${activeChapter === id ? styles.chapterPillActive : ""}`}
              >
                <span className={styles.chapterPillNum}>{num}</span>
                <span>{label}</span>
              </a>
            ))}
          </div>
        </nav>
        <div className={styles.progressTrack} aria-hidden="true">
          <div className={styles.progressBar} data-scroll-progress />
        </div>
      </div>

      {/* ================================================================
          3. CHAPTER 01 — PINNED HORIZONTAL ORGANISING COMMITTEE
         ================================================================ */}
      <section
        className={`section paper ${styles.band} ${styles.bandCommittee}`}
        id="team"
        aria-labelledby="team-title"
      >
        <div className={`wrap ${styles.bandInner}`}>
          <span className={styles.chapterTag}>01 · Organising Committee</span>
          <div className="head">
            <h2 id="team-title">
              Founding Organising <em>Committee</em>
            </h2>
            <p className="sub">
              The Co-Convenors leading TAKSH ’27 at Newton School of Technology, Pune.
            </p>
          </div>

          <div className={styles.grid}>
            {CO_CONVENORS.map((member) => (
              <PortraitCard
                key={member.name}
                member={member}
                className={styles.card}
                onSelect={openMember}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          4. CHAPTERS 02–06 — DISTINCT DEPARTMENT EXHIBITIONS
         ================================================================ */}
      <section
        className={`section ink ${styles.band} ${styles.bandEvents}`}
        id="events-heads"
        aria-labelledby="events-title"
      >
        <div className={`wrap ${styles.bandInner}`}>
          <span className={styles.chapterTag}>02 · Events</span>
          <div className="head">
            <h2 id="events-title">
              Events <em>Heads</em>
            </h2>
            <p className="sub">
              Leading competitions, stage programming and on-ground event execution.
            </p>
          </div>
          <div className={styles.grid}>
            {EVENTS_HEADS.map((member) => (
              <PortraitCard
                key={member.name}
                member={member}
                className={styles.card}
                onSelect={openMember}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        className={`section paper ${styles.band} ${styles.bandTech}`}
        id="tech-team"
        aria-labelledby="tech-title"
      >
        <div className={`wrap ${styles.bandInner}`}>
          <span className={styles.chapterTag}>03 · Technology</span>
          <div className="head">
            <h2 id="tech-title">
              Tech <em>Team</em>
            </h2>
            <p className="sub">
              Engineering the digital experience, web platform and systems behind TAKSH ’27.
            </p>
          </div>
          <div className={styles.grid}>
            {TECH_TEAM.map((member) => (
              <PortraitCard
                key={member.name}
                member={member}
                className={styles.card}
                onSelect={openMember}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        className={`section ink ${styles.band} ${styles.bandSponsorship}`}
        id="sponsorship-team"
        aria-labelledby="sponsorship-title"
      >
        <div className={`wrap ${styles.bandInner}`}>
          <span className={styles.chapterTag}>04 · Sponsorship</span>
          <div className="head">
            <h2 id="sponsorship-title">
              Sponsorship <em>Team</em>
            </h2>
            <p className="sub">
              Building brand partnerships and sponsor relations for TAKSH ’27.
            </p>
          </div>
          <div className={`${styles.grid} ${styles.gridThree}`}>
            {SPONSORSHIP_TEAM.map((member) => (
              <PortraitCard
                key={member.name}
                member={member}
                className={styles.card}
                onSelect={openMember}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        className={`section paper ${styles.band} ${styles.bandDecor}`}
        id="decor-team"
        aria-labelledby="decor-title"
      >
        <div className={`wrap ${styles.bandInner}`}>
          <span className={styles.chapterTag}>05 · Decor</span>
          <div className="head">
            <h2 id="decor-title">
              Decor <em>Team</em>
            </h2>
            <p className="sub">
              Crafting the visual atmosphere, stage presence and campus experience for TAKSH ’27.
            </p>
          </div>
          <div className={`${styles.grid} ${styles.gridTwo}`}>
            {DECOR_TEAM.map((member) => (
              <PortraitCard
                key={member.name}
                member={member}
                className={styles.card}
                onSelect={openMember}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        className={`section ink ${styles.band} ${styles.bandVolunteers}`}
        id="volunteers"
        aria-labelledby="volunteers-title"
      >
        <div className={`wrap ${styles.bandInner}`}>
          <span className={styles.chapterTag}>06 · Volunteers</span>
          <div className="head">
            <h2 id="volunteers-title">
              The <em>Volunteers</em>
            </h2>
            <p className="sub">
              The student volunteers supporting operations and hospitality across TAKSH ’27.
            </p>
          </div>
          <div className={`${styles.grid} ${styles.gridThree}`}>
            {VOLUNTEERS.map((member) => (
              <PortraitCard
                key={member.name}
                member={member}
                className={styles.card}
                onSelect={openMember}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================
          5. SHARED-ELEMENT PROFILE MODAL
         ================================================================ */}
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label={activeMember ? activeMember.name : "Team member details"}
        onClose={() => setSelectedIndex(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setSelectedIndex(null);
        }}
      >
        {activeMember && (
          <div className={styles.dialogBody}>
            <div ref={dialogPortraitRef} className={styles.dialogPortrait}>
              <Image
                src={activeMember.image}
                alt={activeMember.alt}
                fill
                sizes="(max-width: 700px) 100vw, 340px"
                className={`${styles.dialogImg} ${activeMember.cropClass ? styles[activeMember.cropClass] : ""}`}
                style={
                  activeMember.objectPosition
                    ? { objectPosition: activeMember.objectPosition }
                    : undefined
                }
              />
            </div>
            <div ref={dialogContentRef} className={styles.dialogContent}>
              <div className={styles.dialogTop}>
                <span className={styles.dialogSquad}>{activeMember.squad}</span>
                <button
                  type="button"
                  className={styles.dialogClose}
                  onClick={() => setSelectedIndex(null)}
                >
                  Close
                </button>
              </div>
              <div className={styles.dialogInfo}>
                <span className={styles.role}>{activeMember.role}</span>
                <h3 className={styles.dialogTitle}>{activeMember.name}</h3>
                {activeMember.portfolio && (
                  <p className={styles.dialogPortfolio}>
                    {activeMember.portfolio}
                  </p>
                )}
              </div>
              <div className={styles.dialogNav}>
                <span className={styles.dialogCounter}>
                  {(selectedIndex ?? 0) + 1} / {ALL_MEMBERS.length}
                </span>
                <div className={styles.dialogNavBtns}>
                  <button
                    type="button"
                    className={styles.dialogNavBtn}
                    onClick={() =>
                      setSelectedIndex(
                        (prev) =>
                          ((prev ?? 0) - 1 + ALL_MEMBERS.length) %
                          ALL_MEMBERS.length
                      )
                    }
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    className={styles.dialogNavBtn}
                    onClick={() =>
                      setSelectedIndex(
                        (prev) => ((prev ?? 0) + 1) % ALL_MEMBERS.length
                      )
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
