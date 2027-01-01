"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { PAST_SPEAKERS, type Speaker } from "@/lib/speakers-data";
import { getPortraitVars, speakerLabel } from "./speaker-portrait";
import { SpeakerStage } from "./SpeakerStage";
import styles from "./PastSpeakers.module.css";

/** Splits speakers evenly across horizontal rows (2 rows up to 17 speakers, 3 rows for 18+). */
function buildRows(speakers: Speaker[]): Speaker[][] {
  if (speakers.length === 0) return [];
  const rowCount = speakers.length >= 18 ? 3 : 2;
  const rows: Speaker[][] = Array.from({ length: rowCount }, () => []);
  speakers.forEach((speaker, index) => {
    rows[index % rowCount].push(speaker);
  });
  return rows.filter((row) => row.length > 0);
}

export function PastSpeakers({ children }: { children?: ReactNode }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const parallaxRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const rows = buildRows(PAST_SPEAKERS);
  const activeSpeaker = selectedIndex !== null ? PAST_SPEAKERS[selectedIndex] : null;

  /* Viewport reveal animation */
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /* Subtle scroll-linked horizontal parallax drift across rows */
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      if (innerWidth <= 720) {
        parallaxRefs.current.forEach((el) => el?.style.removeProperty("--parallax-x"));
        return;
      }
      const rect = node.getBoundingClientRect();
      const viewport = innerHeight;
      if (rect.bottom < 0 || rect.top > viewport) return;
      const progress = (viewport - rect.top) / (viewport + rect.height);
      const centered = (progress - 0.5) * 2; // -1 to +1
      parallaxRefs.current.forEach((el, idx) => {
        if (!el) return;
        const direction = idx % 2 === 0 ? -1 : 1;
        const shift = centered * 46 * direction;
        el.style.setProperty("--parallax-x", `${shift.toFixed(1)}px`);
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateParallax);
    };

    updateParallax();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  /* Open / close native dialog safely and support ArrowLeft / ArrowRight cycling */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedIndex !== null && !dialog.open) {
      dialog.showModal();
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
          prev === null ? null : (prev + 1) % PAST_SPEAKERS.length
        );
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + PAST_SPEAKERS.length) % PAST_SPEAKERS.length
        );
      }
    };
    addEventListener("keydown", onKeyDown);
    return () => removeEventListener("keydown", onKeyDown);
  }, [selectedIndex]);

  const openSpeaker = (speakerId: string, trigger: HTMLButtonElement) => {
    const index = PAST_SPEAKERS.findIndex((s) => s.id === speakerId);
    if (index === -1) return;
    lastTriggerRef.current = trigger;
    setSelectedIndex(index);
  };

  const handleDialogClose = () => {
    setSelectedIndex(null);
    lastTriggerRef.current?.focus();
  };

  const stepSpeaker = (delta: number) => {
    setSelectedIndex((prev) =>
      prev === null ? null : (prev + delta + PAST_SPEAKERS.length) % PAST_SPEAKERS.length
    );
  };

  return (
    <div
      ref={sectionRef}
      className={styles.showcase}
      data-visible={visible}
      data-paused={paused}
    >
      <div className={styles.grain} aria-hidden="true" />

      <div className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Our esteemed speakers</p>
          <h2 className={styles.title} id="past-speakers-title">
            The minds that <span className={styles.titleMuted}>made it happen.</span>
          </h2>
        </div>
        <div className={styles.headerSide}>
          <p className={styles.subtitle}>
            Celebrating the visionaries, founders, leaders and changemakers who have been part of our journey.
          </p>
          <p className={styles.count}>
            <span className={styles.countDot} aria-hidden="true" />
            {String(PAST_SPEAKERS.length).padStart(2, "0")} speakers &middot; Archive
          </p>
        </div>
      </div>

      <div className={styles.rows} role="region" aria-label="Past speakers portrait gallery">
        {rows.map((rowSpeakers, rowIndex) => {
          const isLeft = rowIndex % 2 === 0;
          const duration = rowIndex === 0 ? "52s" : rowIndex === 1 ? "60s" : "56s";

          return (
            <div key={rowIndex} className={styles.rowViewport}>
              <div
                className={styles.parallax}
                ref={(el) => {
                  parallaxRefs.current[rowIndex] = el;
                }}
              >
                <ul
                  className={`${styles.track} ${isLeft ? styles.trackLeft : styles.trackRight}`}
                  style={{ "--duration": duration } as CSSProperties}
                >
                  {[0, 1].map((copyIndex) =>
                    rowSpeakers.map((speaker) => {
                      const isDuplicate = copyIndex === 1;
                      const label = speakerLabel(speaker);

                      return (
                        <li
                          key={`${speaker.id}-${copyIndex}`}
                          className={`${styles.item} ${
                            isDuplicate ? styles.duplicateItem : ""
                          }`}
                          aria-hidden={isDuplicate || undefined}
                        >
                          <button
                            type="button"
                            className={`${styles.portraitBtn} ${
                              speaker.studioBg ? styles.portraitBtnStudio : ""
                            }`}
                            tabIndex={isDuplicate ? -1 : 0}
                            aria-label={isDuplicate ? undefined : `View profile: ${label}`}
                            onClick={(event) => openSpeaker(speaker.id, event.currentTarget)}
                          >
                            <Image
                              src={speaker.photo}
                              alt={isDuplicate ? "" : speaker.name}
                              fill
                              sizes="(max-width: 720px) 180px, (max-width: 960px) 260px, 340px"
                              loading="lazy"
                              className={styles.portraitImg}
                              style={getPortraitVars(speaker)}
                            />
                            <span className={styles.vignette} aria-hidden="true" />
                            <span className={styles.overlay} aria-hidden="true">
                              <span className={styles.caption}>
                                <span className={styles.speakerName}>{speaker.name}</span>
                                {speaker.role ? (
                                  <span className={styles.speakerRole}>{speaker.role}</span>
                                ) : null}
                                {speaker.org ? (
                                  <span className={styles.speakerOrg}>{speaker.org}</span>
                                ) : null}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* On phones, in place of the rows */}
      <SpeakerStage speakers={PAST_SPEAKERS} busy={selectedIndex !== null} onOpen={openSpeaker} />

      <div className={styles.controls}>
        <p className={`${styles.hint} ${styles.rowsHint}`}><span className={styles.hoverHint}>Hover to pause &middot; </span>Select any portrait for details</p>
        <p className={`${styles.hint} ${styles.stageHint}`}>Swipe, or tap a portrait for details</p>
        <button
          type="button"
          className={styles.motionBtn}
          aria-pressed={paused}
          onClick={() => setPaused((prev) => !prev)}
        >
          {paused ? "Resume motion" : "Pause motion"}
        </button>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={activeSpeaker ? "speaker-dialog-name" : undefined}
        onClose={handleDialogClose}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            dialogRef.current.close();
          }
        }}
      >
        {activeSpeaker ? (
          <>
            <div className={styles.dialogInner}>
              <button
                type="button"
                className={styles.closeBtn}
                aria-label="Close speaker profile"
                onClick={() => dialogRef.current?.close()}
              >
                &times;
              </button>

              <div
                className={`${styles.modalPortrait} ${
                  activeSpeaker.studioBg ? styles.modalPortraitStudio : ""
                }`}
              >
                <Image
                  src={activeSpeaker.photo}
                  alt={activeSpeaker.name}
                  fill
                  sizes="280px"
                  className={styles.modalImg}
                  style={getPortraitVars(activeSpeaker)}
                />
              </div>

              <div className={styles.modalContent}>
                {activeSpeaker.edition ? (
                  <p className={styles.modalEdition}>{activeSpeaker.edition}</p>
                ) : null}
                <h3 id="speaker-dialog-name" className={styles.modalName}>
                  {activeSpeaker.name}
                </h3>
                {activeSpeaker.role ? (
                  <p className={styles.modalRole}>{activeSpeaker.role}</p>
                ) : null}
                {activeSpeaker.org ? (
                  <p className={styles.modalOrg}>{activeSpeaker.org}</p>
                ) : null}
                {activeSpeaker.topic ? (
                  <p className={styles.modalTopic}>
                    <b>Session</b>
                    {activeSpeaker.topic}
                  </p>
                ) : null}
                {activeSpeaker.bio ? (
                  <p className={styles.modalBio}>{activeSpeaker.bio}</p>
                ) : null}

                {activeSpeaker.linkedin ? (
                  <div className={styles.modalActions}>
                    <a
                      className={styles.linkedinLink}
                      href={activeSpeaker.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      LinkedIn Profile
                      <span aria-hidden="true">&#8599;</span>
                    </a>
                  </div>
                ) : null}
              </div>
            </div>

            <div className={styles.modalNav}>
              <button
                type="button"
                className={styles.navBtn}
                onClick={() => stepSpeaker(-1)}
                aria-label="Previous speaker"
              >
                &#8592; Prev
              </button>
              <span className={styles.navCount}>
                {String((selectedIndex ?? 0) + 1).padStart(2, "0")} /{" "}
                {String(PAST_SPEAKERS.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                className={styles.navBtn}
                onClick={() => stepSpeaker(1)}
                aria-label="Next speaker"
              >
                Next &#8594;
              </button>
            </div>
          </>
        ) : null}
      </dialog>
      {children}
    </div>
  );
}
