import { OrthographicCamera, Quaternion, Vector3 } from "three";
import { ease, type Rig } from "./acharya-motion";
import { buildAcharya } from "./acharya-scene";

const { sin, cos, PI } = Math;
const acts = ["read", "glance", "invite", "wave"] as const;
const rest = -.42, side = -PI / 2, up = new Vector3(0, 1, 0), yaw = new Quaternion();

// Each sandal has two destinations. Only move it during its own step.
// Solve the thigh and shin back from the ankle, keeping the sole level.
function plant({ hip, knee, ankle }: Rig["legL"], s: number, step: number, turn: number, x: number, height: number) {
  const phase = step - (s < 0 ? 1 : 0);
  const first = ease(0, 1, phase), last = ease(2, 3, phase);
  const lift = 1.55 * Math.abs(sin(PI * (first + last)));
  // Curve the last two steps around the supporting foot as he turns.
  const arc = sin(PI * last), start = 23 + 3 * s;
  const dx = start - 12 * first + (s * 2.05 * cos(rest) - start + 12) * last - x - (s < 0 ? 3.8 * last * arc : 0);
  const dz = s * (2.05 * (1 - (1 + sin(rest)) * last) + 2.5 * arc);
  const across = dx * cos(turn) - dz * sin(turn) - hip.position.x - hip.parent!.position.x;
  const forward = dx * sin(turn) + dz * cos(turn);
  const down = height - 1.85 - lift, length = Math.hypot(across, down, forward);
  const bend = Math.acos(Math.min(1, (length ** 2 - 36 - 4.2 ** 2) / (12 * 4.2)));
  hip.rotation.set(-Math.asin(forward / length) - Math.asin(4.2 * sin(bend) / length), 0, Math.atan2(across, down), "ZXY");
  knee.rotation.x = bend;
  ankle.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert()
    .multiply(yaw.setFromAxisAngle(up, side + (rest - side) * last - turn));
}

function pose(rig: Rig, t: number, age: number, act: typeof acts[number], attention: number, mx: number, my: number) {
  const { root, hips, chest, head, pupils, eyes, mouth, right, left, book, legL, legR } = rig;
  const step = Math.min(4, t / .38), walk = 1 - ease(2.8, 4, step);
  const x = step < 3 ? 23 - 6 * step : 5 * (4 - step) ** 2 * (1 + .8 * (step - 3));
  const swing = cos(PI * step) * walk, breath = sin(1.7 * t + .23 * sin(.7 * t));
  const shift = sin(1.04 * t + .36 * sin(.81 * t));
  const greet = ease(1.48, 1.98, t) - ease(3.05, 3.64, t);
  const notice = Math.max(attention, greet);
  const beat = (ease(0, .72, age) - ease(2, 2.8, age)) * (1 - notice);
  const read = act === "read" ? beat : 0, glance = act === "glance" ? beat : 0;
  const invite = act === "invite" ? beat : 0, wave = greet + (act === "wave" ? beat : 0);
  const welcome = Math.max(invite, attention * (1 - wave));
  const face = .42 * notice + (1 - notice) * (.33 * mx + .055 * shift + .29 * glance);
  const turn = side + (rest + .46 * face - side) * ease(2.55, 4, step);
  root.position.x = x;
  root.rotation.y = turn;
  hips.position.x = -.49 * shift * (1 - walk);
  hips.position.y = 11.12 + .18 * sin(PI * step) ** 2 + .85 * ease(3.45, 4, step);
  plant(legL, 1, step, turn, x, hips.position.y);
  plant(legR, -1, step, turn, x, hips.position.y);

  const bow = ease(1.4, 1.76, t) - ease(1.76, 2.22, t);
  chest.rotation.set(.025 * breath + .1 * bow + .06 * read, .54 * face * (1 - walk) + .12 * swing,
    .053 * shift * (1 - walk) + .035 * sin(PI * step));
  const gaze = .14 + .16 * mx + .32 * read + .48 * glance + .17 * sin(1.32 * t) * ease(.1, .89, sin(.83 * t));
  head.rotation.set(.39 * read + .17 * bow - .1 + .16 * my * (1 - notice) + .04 * breath,
    gaze * (1 - notice) + .28 * walk, -.055 * notice - .045 * read);
  pupils.position.x = .45 * head.rotation.y;
  eyes.scale.y = .06 + .94 * ease(.018, .12, Math.abs((t + .39 * sin(1.32 * t)) % 3.8 - 2.33));
  mouth.scale.y = .3;

  left.shoulder.position.set(6.25, 9.25, 0);
  left.shoulder.rotation.set(-.61 - .18 * swing - .31 * read, 0, .06);
  left.elbow.rotation.set(-.92 + .09 * swing - .23 * read, 0, -.29 - .14 * read);
  left.hand.rotation.set(.08 + .06 * breath + .31 * read, 0, .04);
  book.rotation.set(.19 * read, -.06 * breath, -.13 * read);

  const out = .09 + .32 * wave + .58 * welcome;
  right.shoulder.position.set(-4.01 - 1.8 * cos(out) - 1.4 * sin(out), 9.25, 0);
  right.shoulder.rotation.set(-.08 + .48 * swing - 1.26 * wave - .76 * welcome - .035 * breath, 0, -out);
  right.elbow.rotation.set(-.21 - 1.34 * wave - .79 * welcome, 0, wave * (.36 * sin(7 * t) - .17) - .32 * welcome);
  right.hand.rotation.z = -.34 * welcome + .15 * wave * sin(7 * t);
}

export function stand(button: HTMLButtonElement, ends: AbortController, arrive: boolean) {
  const { signal } = ends, canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const { rig, renderer, scene, sun } = buildAcharya(canvas, signal);
  // Match the picture's 26.6 units across, with extra room on the right for the walk.
  const camera = new OrthographicCamera(-18.4, 34.8, 39.65, -5.51, 1, 200);
  camera.position.set(0, 100 * sin(.24), 100 * cos(.24));
  camera.lookAt(0, 0, 0);
  sun.shadow.mapSize.setScalar(512);
  button.prepend(canvas);
  let previous = 0;
  const size = () => {
    const scale = Math.min(devicePixelRatio, 2);
    renderer.setSize(canvas.clientWidth * scale, canvas.clientHeight * scale, false);
    // A new size empties the canvas, so fill it at once
    if (previous) renderer.render(scene, camera);
  };
  const resized = new ResizeObserver(size);
  let raf = 0, due = 0, t = arrive ? 0 : 4;
  const pause = () => t + 5 + Math.random() * 3;
  let next = pause(), act = acts.indexOf("wave"), since = -Infinity;
  let over = arrive && button.matches(":hover"), focused = arrive && button.matches(":focus-visible"), attention = 0;
  let x = 0, y = 0, mx = 0, my = 0, moved = -10;
  const draw = (now: number) => {
    if (document.hidden || signal.aborted) return;
    raf = requestAnimationFrame(draw);
    if (now < due - 1) return;
    due = Math.max(due, now - 16) + 1000 / 30;
    const dt = previous ? Math.min(.08, (now - previous) / 1000) : 0;
    previous = now;
    t += dt;
    const active = over || focused;
    if (active) next = Infinity;
    else if (next === Infinity) next = pause();
    if (t >= next) {
      act = (act + 1 + Math.floor(Math.random() * (acts.length - 1))) % acts.length;
      since = t;
      next = pause();
    }
    if (t - moved > 2) x = y = 0;
    mx += (x - mx) * -Math.expm1(-3 * dt);
    my += (y - my) * -Math.expm1(-3 * dt);
    attention += (Number(active && t > 1.5) - attention) * -Math.expm1(-5 * dt);
    pose(rig, t, t - since, acts[act], attention, mx, my);
    try { renderer.render(scene, camera); } catch { ends.abort(); return; }
    if (!button.hasAttribute("data-live")) button.dataset.live = "";
    if (t >= 1.5 && button.hasAttribute("data-arriving")) delete button.dataset.arriving;
  };
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(raf);
    resized.disconnect();
    canvas.remove();
    renderer.forceContextLoss();
  });
  canvas.addEventListener("webglcontextlost", () => ends.abort(), { signal });
  button.addEventListener("pointerenter", e => { over = e.pointerType !== "touch"; }, { signal });
  button.addEventListener("pointerleave", () => { over = false; }, { signal });
  button.addEventListener("focus", () => { focused = button.matches(":focus-visible"); }, { signal });
  button.addEventListener("blur", () => { focused = false; }, { signal });
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    x = 2 * e.clientX / innerWidth - 1;
    y = 2 * e.clientY / innerHeight - 1;
    moved = t;
  }, { signal, passive: true });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    previous = due = 0;
    if (!document.hidden) raf = requestAnimationFrame(draw);
  }, { signal });
  resized.observe(canvas);
  size();
  if (!document.hidden) raf = requestAnimationFrame(draw);
}
