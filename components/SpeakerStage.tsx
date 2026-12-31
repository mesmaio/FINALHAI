"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Image from "next/image";
import type { Speaker } from "@/lib/speakers-data";
import { getPortraitVars, speakerLabel } from "./speaker-portrait";
import styles from "./PastSpeakers.module.css";

/** How long each speaker stays in the middle. */
const STAY = 3000;

interface Props {
  speakers: Speaker[];
  /** Stands still while a profile is open. */
  busy: boolean;
  onOpen: (speakerId: string, trigger: HTMLButtonElement) => void;
}

/**
 * Past speakers on a phone, where nothing can hover: one large portrait in colour with its name below.
 * It moves on by itself while it is on the screen, and a finger can swipe it. PastSpeakers.module.css
 * shows this on phones and the moving rows everywhere else.
 */
export function SpeakerStage({ speakers, busy, onOpen }: Props) {
  const stageRef = useRef<HTMLUListElement>(null);
  const drag = useRef<{ id: number; x: number; size: number; moved: boolean } | null>(null);
  const swiped = useRef(false);
  const [at, setAt] = useState(0);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false);
  /* Counts swipes, so that a swipe that ends where it began also restarts the wait */
  const [touches, setTouches] = useState(0);

  const count = speakers.length;
  const current = speakers[at];

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || held || busy || count < 2) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      /* Someone going through the portraits with a keyboard sets the pace */
      if (document.hidden || stageRef.current?.querySelector(":focus-visible")) return;
      setAt((prev) => (prev + 1) % count);
    }, STAY);
    return () => clearInterval(timer);
  }, [at, inView, held, busy, count, touches]);

  const onPointerDown = (event: PointerEvent<HTMLUListElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    const size = event.currentTarget.querySelector("button")?.offsetWidth || 240;
    drag.current = { id: event.pointerId, x: event.clientX, size, moved: false };
    swiped.current = false;
    setHeld(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLUListElement>) => {
    const from = drag.current;
    const stage = stageRef.current;
    if (!from || !stage || event.pointerId !== from.id) return;
    const dx = event.clientX - from.x;
    if (!from.moved) {
      if (Math.abs(dx) < 8) return;
      from.moved = swiped.current = true;
      stage.setPointerCapture(from.id);
      stage.dataset.dragging = "";
    }
    /* 0.82 is the distance between two portraits, as in the stylesheet */
    stage.style.setProperty("--drag", (dx / (from.size * 0.82)).toFixed(3));
  };

  const endDrag = (event: PointerEvent<HTMLUListElement>) => {
    const from = drag.current;
    if (!from || event.pointerId !== from.id) return;
    drag.current = null;
    const stage = stageRef.current;
    stage?.style.removeProperty("--drag");
    if (stage) delete stage.dataset.dragging;
    setHeld(false);
    setTouches((prev) => prev + 1);
    /* A cancelled touch means the page itself is being scrolled */
    const dx = event.type === "pointerup" && from.moved ? event.clientX - from.x : 0;
    if (Math.abs(dx) > 36) setAt((prev) => (prev + (dx < 0 ? 1 : -1) + count) % count);
  };

  if (!current) return null;

  return (
    <div className={styles.stageWrap} role="region" aria-label="Past speakers">
      <ul
        ref={stageRef}
        className={styles.stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {speakers.map((speaker, index) => {
          /* Places from the middle, the short way round */
          const place = ((index - at + count + Math.floor(count / 2)) % count) - Math.floor(count / 2);
          const away = Math.abs(place);
          return (
            <li
              key={speaker.id}
              className={styles.stageItem}
              data-away={Math.min(away, 3)}
              style={{ "--place": place } as CSSProperties}
            >
              <button
                type="button"
                className={`${styles.portraitBtn} ${speaker.studioBg ? styles.portraitBtnStudio : ""}`}
                tabIndex={away > 1 ? -1 : 0}
                aria-label={`View profile: ${speakerLabel(speaker)}`}
                onClick={(event) => {
                  if (swiped.current) return;
                  onOpen(speaker.id, event.currentTarget);
                }}
              >
                <Image
                  src={speaker.photo}
                  alt=""
                  fill
                  sizes="300px"
                  loading="lazy"
                  draggable={false}
                  className={styles.portraitImg}
                  style={getPortraitVars(speaker)}
                />
                <span className={styles.vignette} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <div key={current.id} className={styles.stageWho}>
        <p className={styles.stageName}>{current.name}</p>
        {current.role ? <p className={styles.stageRole}>{current.role}</p> : null}
        {current.org ? <p className={styles.stageOrg}>{current.org}</p> : null}
      </div>

      <div className={styles.stageBar} aria-hidden="true">
        {speakers.map((speaker, index) => (
          <i key={speaker.id} data-on={index === at || undefined} />
        ))}
      </div>
    </div>
  );
}
