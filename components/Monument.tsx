"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion } from "./motion";

const LENGTH = 16; // seconds, a third for each text

/** A full screen that plays like a film: the camera flies round a live 3D Takshashila while the texts change. The visitor can turn it by hand, pause it, or scroll on. */
export function Monument() {
  const box = useRef<HTMLElement>(null), film = useRef({ at: 0, playing: true });
  const [label, setLabel] = useState("Pause");

  useEffect(() => {
    const section = box.current!, canvas = section.querySelector("canvas")!, stage = canvas.parentElement!;
    const allowed = matchMedia(motion), beats = section.querySelectorAll(".beat").length;
    let run: AbortController | undefined, near = false;
    const progress = () => film.current.at;
    let raf = 0, last = 0;
    const play = (now: number) => {
      raf = requestAnimationFrame(play);
      const { current } = film, on = current.playing && section.classList.contains("live") && !stage.classList.contains("held");
      if (on && last) current.at = Math.min(1, current.at + Math.min(.1, (now - last) / 1000) / LENGTH);
      last = now;
      const beat = String(Math.min(beats - 1, Math.floor(current.at * beats)));
      if (section.dataset.beat !== beat) section.dataset.beat = beat;
      if (on && current.at === 1) { current.playing = false; setLabel("Play again"); }
    };
    // It runs only while most of it is on screen
    const watch = new IntersectionObserver((seen) => {
      cancelAnimationFrame(raf); raf = last = 0;
      if (seen.at(-1)!.intersectionRatio >= .6) raf = requestAnimationFrame(play);
    }, { threshold: .6 });
    watch.observe(stage);
    const stop = () => { run?.abort(); run = undefined; section.classList.remove("live"); };
    const fail = () => { stop(); section.classList.add("still"); };
    const start = async () => {
      if (!allowed.matches) return stop();
      if (!near || run || section.classList.contains("still")) return;
      const mine = run = new AbortController();
      try {
        const { startMonument } = await import("./monument-scene");
        if (!mine.signal.aborted) await startMonument(canvas, progress, mine.signal, () => section.classList.add("live"), fail);
      } catch { if (!mine.signal.aborted) fail(); }
    };
    // Next.js keeps earlier pages in the document, hidden. They give their memory back.
    const eye = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (section.offsetWidth) start(); else stop();
    }, { rootMargin: "60% 0px" });
    eye.observe(section);
    allowed.addEventListener("change", start);
    return () => {
      stop(); eye.disconnect(); watch.disconnect(); cancelAnimationFrame(raf);
      allowed.removeEventListener("change", start);
    };
  }, []);

  const press = () => {
    const { current } = film;
    if (current.at === 1) current.at = 0;
    current.playing = !current.playing;
    setLabel(current.playing ? "Pause" : "Play");
  };

  return (
    <section ref={box} className="monument" id="takshashila" aria-labelledby="monument-title" data-beat="0">
      <div className="monument-stage">
        <Image src="/assets/3d/monument.webp" fill sizes="100vw" alt="" aria-hidden="true" unoptimized />
        <canvas tabIndex={0} role="img" aria-label="Takshashila as a city of stone houses on terraces round one great dome, with trees, fields and blue mountains. Press the left and right arrow keys to turn it." />
        <div className="wrap beats">
          <div className="beat">
            <h2 id="monument-title">It began in <em>Takshashila.</em></h2>
            <p>More than two thousand years ago, students travelled from far away to learn in this city.</p>
          </div>
          <div className="beat">
            <h3>A teacher, a student, an empire.</h3>
            <p>Tradition says Chanakya taught here, and helped his student Chandragupta build one of the largest empires of its time.</p>
          </div>
          <div className="beat">
            <h3>Now it is your turn.</h3>
            <p>Friday, 29 January 2027. Newton School of Technology, Pune.</p>
          </div>
        </div>
        <div className="reel">
          <button className="chip" type="button" onClick={press}>{label}</button>
          <p className="turn-me" aria-hidden="true">Drag to turn</p>
        </div>
      </div>
    </section>
  );
}
