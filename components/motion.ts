export const motion = "screen and (prefers-reduced-motion:no-preference) and (scripting:enabled)";

const MARK_DIRECTION = 1; // Positive X turns the face towards the viewer's right.

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** All the turns use the same camera, with a separate centre and lag for each subject. */
export function follow(el: HTMLElement, play: "turn" | "bust", draw: (frame: number) => void, signal: AbortSignal, lag = 60) {
  const mouse = matchMedia("(hover:hover) and (pointer:fine)");
  let pointer: number | null = null, visible = false, raf = 0, last = 0;
  let at = 0, lead = 0, goal = 0;
  const target = () => {
    const box = el.getBoundingClientRect(), h = innerHeight;
    const mark = play === "turn";
    let turn = 2 * (h - box.top) / (h + box.height) - 1;
    if (mouse.matches) {
      if (pointer === null) return mark ? 28 : 12;
      turn = (pointer - box.left - box.width / 2) / Math.max(box.width, innerWidth * .24);
    }
    return mark ? 40 * clamp(.5 + MARK_DIRECTION * turn / 2) : 24 * clamp(.5 + turn / 2);
  };
  const frame = (now: number) => {
    raf = 0;
    if (!el.offsetWidth || document.hidden) return;
    // Two equal dampers, as in Depth. Integrate both over the actual frame interval.
    const t = (last ? now - last : 16) / lag, k = Math.exp(-t);
    at = goal + (at - goal + (lead - goal) * t) * k;
    lead = goal + (lead - goal) * k;
    if (Math.abs(at - goal) + Math.abs(lead - goal) > .001) {
      last = now;
      raf = requestAnimationFrame(frame);
    } else { at = lead = goal; last = 0; }
    draw(at);
  };
  const update = () => {
    if (!visible || document.hidden) return;
    const next = target();
    if (next !== goal) { goal = next; raf ||= requestAnimationFrame(frame); }
  };
  const reset = () => {
    cancelAnimationFrame(raf); raf = last = 0;
    if (visible && !document.hidden && el.offsetWidth) draw(at = lead = goal = target());
  };
  const eye = new IntersectionObserver(([e]) => { visible = e.isIntersecting; reset(); });
  eye.observe(el);
  signal.addEventListener("abort", () => { eye.disconnect(); cancelAnimationFrame(raf); });
  document.addEventListener("visibilitychange", reset, { signal });
  window.addEventListener("resize", update, { signal });
  window.addEventListener("scroll", update, { passive: true, signal });
  const rest = () => { pointer = null; update(); };
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") { pointer = e.clientX; update(); }
  }, { signal });
  document.addEventListener("pointerleave", rest, { signal });
  window.addEventListener("blur", rest, { signal });
  mouse.addEventListener("change", rest, { signal });
}
