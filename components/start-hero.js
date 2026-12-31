import { startTicketDots, startTitleDots } from "./dots";

/** Hero: film, timer, ticket dots, and the dot effect on the heading. Returns a function that stops all of it. */
export function startHero(site) {
  const hero = site.querySelector(".hero");
  const ends = new AbortController(), { signal } = ends;
  const observers = [];
  const watchWith = (observer, element) => { observer.observe(element); observers.push(observer); };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Film: a silent preview in the frame, the full film in a player ---------- */
  const clip = hero.querySelector(".film video"), row = hero.querySelector(".film-row");
  const pause = row.querySelector("[data-pause]"), player = site.querySelector(".player"), full = player.querySelector("video");
  let stopped = calm.matches, near = false;
  const run = () => {
    if (stopped || !near || player.open) return clip.pause();
    // Set here, so that nothing downloads until the film is on screen. Phones get the smaller file.
    if (!clip.src) clip.src = innerWidth > 700 ? "/assets/video/film.mp4" : "/assets/video/film-preview.mp4";
    clip.play().catch(() => {});
  };
  const label = () => { pause.textContent = clip.paused ? "Play" : "Pause"; };
  clip.muted = true; // React leaves the attribute out of the HTML, and browsers only start silent films by themselves
  clip.addEventListener("play", label, { signal });
  clip.addEventListener("pause", label, { signal });
  row.hidden = false;
  label();
  run();
  pause.addEventListener("click", () => { stopped = !clip.paused; run(); }, { signal });
  const watch = () => {
    if (!full.src) full.src = "/assets/video/film.mp4";
    player.showModal();
    run();
    full.play().catch(() => {});
  };
  row.addEventListener("click", (e) => { if (!e.target.closest("[data-watch]")) e.stopPropagation(); }, { signal });
  hero.querySelector(".film").addEventListener("click", watch, { signal });
  player.querySelector("[data-close]").addEventListener("click", () => player.close(), { signal });
  player.addEventListener("click", (e) => { if (e.target === player) player.close(); }, { signal });
  player.addEventListener("close", () => { full.pause(); run(); }, { signal });
  watchWith(new IntersectionObserver(([e]) => { near = e.isIntersecting; run(); }), hero.querySelector(".film"));

  /* The bar shows Newton while the big TAKSH logo is on screen */
  watchWith(new IntersectionObserver(([e]) => document.documentElement.classList.toggle("at-top", e.isIntersecting), { rootMargin: "-72px 0px 0px" }), hero.querySelector(".mark"));

  /* ---------- Timer: change the time below once the start time is fixed ---------- */
  const START = Date.parse("2027-01-29T09:00:00+05:30");
  const timer = hero.querySelector(".timer");
  const reset = (e) => { e.target.classList.remove("tick"); delete e.target.dataset.was; };
  timer.addEventListener("animationend", reset, { signal });
  timer.addEventListener("animationcancel", reset, { signal });
  const tick = () => {
    const s = Math.floor((START - Date.now()) / 1000);
    const roll = !timer.hidden && !calm.matches && !document.hidden;
    timer.hidden = s <= 0;
    if (s <= 0) return clearInterval(clock);
    const v = [s / 86400, (s / 3600) % 24, (s / 60) % 60, s % 60];
    timer.querySelectorAll("b").forEach((b, i) => {
      const next = String(Math.floor(v[i])).padStart(2, "0");
      if (next === b.textContent) return;
      if (roll) { b.dataset.was = b.textContent; b.classList.add("tick"); }
      b.textContent = next;
    });
  };
  const clock = setInterval(tick, 1000);
  tick();

  const stopTicket = startTicketDots(site.querySelector(".pass-art"));
  const stopTitle = startTitleDots(hero.querySelector(".dither"), { loop: true, may: () => !stopped && !player.open });

  return () => {
    ends.abort();
    observers.forEach((o) => o.disconnect());
    clearInterval(clock);
    stopTicket();
    stopTitle();
    clip.pause();
    player.close();
    document.documentElement.classList.remove("at-top");
  };
}
