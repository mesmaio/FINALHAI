import {
  AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter,
  PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer,
} from "three";
import { move, type Mood, type Rig } from "./acharya-motion";

type Paint = (x: number, y: number, w: number, h: number) => string | null;
const SKIN = "#b9794f", SHADE = "#a4683f", CREAM = "#efe6d2", FOLD = "#d9ccb2", INDIGO = "#263b7a", DEEP = "#1b2a5a", ICE = "#9dc2e4", BERRY = "#963541", HAIR = "#241a17", GOLD = "#d9a441";

/** The Acharya: a teacher of old Takshashila, built from blocks like the people on the Karobaar poster. One unit is one block pixel. */
export function buildAcharya(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const loads: { dispose(): void }[] = [renderer];
  signal.addEventListener("abort", () => loads.forEach((item) => item.dispose()));

  // Each block side is a tiny drawing, two dots to a unit, every dot a little lighter or darker than the next
  let seed = 27;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cloth = (w: number, h: number, paint: Paint, grain = .07) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * 2)); c.height = Math.max(1, Math.round(h * 2));
    const pen = c.getContext("2d")!;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const colour = paint(x, y, c.width, c.height);
      if (!colour) continue;
      pen.fillStyle = colour; pen.fillRect(x, y, 1, 1);
      const tone = chance() * grain;
      pen.fillStyle = chance() > .5 ? `rgb(255 255 255/${tone})` : `rgb(0 0 0/${tone})`; pen.fillRect(x, y, 1, 1);
    }
    const map = new CanvasTexture(c);
    map.magFilter = map.minFilter = NearestFilter;
    map.generateMipmaps = false;
    map.colorSpace = SRGBColorSpace;
    loads.push(map);
    return map;
  };
  /** Sides in the order right, left, top, bottom, front, back. A missing side takes the first one. */
  const block = (w: number, h: number, d: number, sides: Paint | (Paint | undefined)[], at: [number, number, number], parent: Group, glow = 0) => {
    const list = Array.isArray(sides) ? sides : [sides], shape = new BoxGeometry(w, h, d);
    const skins = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].map(([a, b], i) => {
      const map = cloth(a, b, list[i] ?? list[0]!);
      const skin = new MeshStandardMaterial({ map, alphaTest: .5, roughness: .9, ...(glow && { emissive: "#ffffff", emissiveMap: map, emissiveIntensity: glow }) });
      loads.push(skin);
      return skin;
    });
    loads.push(shape);
    const mesh = new Mesh(shape, skins);
    mesh.position.set(...at);
    mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const joint = (x: number, y: number, z: number, parent: Group) => { const g = new Group(); g.position.set(x, y, z); parent.add(g); return g; };

  const scene = new Scene(), root = new Group();
  scene.add(root);
  const plain = (colour: string): Paint => () => colour;
  const hips = joint(0, 12, 0, root), chest = joint(0, 0, 0, hips), head = joint(0, 12, 0, chest);

  // Head: shaved, with the teacher's knot of hair, a tilak and heavy brows
  const crown: Paint = (x, y, w, h) => y > h * .55 && x > w * .3 && x < w * .7 ? HAIR : SKIN;
  const side: Paint = (x, y, w, h) => y > h - 3 ? SHADE : SKIN;
  const face: Paint = (x, y) => {
    if (y >= 1 && y <= 4 && (x === 7 || x === 8)) return y > 3 ? GOLD : BERRY;
    if (y === 5 && ((x >= 2 && x <= 5) || (x >= 10 && x <= 13))) return HAIR;
    if (y > 13) return SHADE;
    return SKIN;
  };
  block(8, 8, 8, [side, side, crown, plain(SHADE), face, (x, y, w) => (y < 7 && x > w * .3 && x < w * .7 ? HAIR : SKIN)], [0, 4, 0], head);
  block(1.6, 1.8, 1, plain(SHADE), [0, 3.4, 4.4], head);
  for (const s of [-1, 1]) {
    block(.8, 2, 1.6, plain(SHADE), [s * 4.3, 4, 0], head);
    block(.9, .8, .9, plain(GOLD), [s * 4.4, 2.6, 0], head, .25);
  }
  block(2.4, 1.8, 2.4, plain(HAIR), [0, 8.6, -2.6], head);
  block(1.4, 4.4, 1.2, plain(HAIR), [0, 6.6, -4.5], head);
  // Eyes and mouth move, so they are pieces of their own
  const eyes = joint(0, 4.6, 4.06, head), pupils = joint(0, 0, .04, eyes);
  for (const s of [-1, 1]) {
    block(2, 1.4, .1, plain("#ffffff"), [s * 2, 0, 0], eyes);
    block(1, 1.4, .1, (x, y) => (y ? "#3a5fae" : DEEP), [s * 1.75, 0, 0], pupils);
  }
  const mouth = joint(0, 1.7, 4.06, head);
  block(2.6, 1, .1, plain("#5d2a24"), [0, 0, 0], mouth);

  // Chest: a cream upper cloth, the sacred thread, and an indigo shawl over the left shoulder with a lotus on it
  const LOTUS = ["...1...", ".1.1.1.", "1111111", ".11111.", "..111.."];
  block(8, 12, 4, [plain(SKIN), plain(SKIN), plain(SKIN), plain(CREAM), (x, y) => (Math.abs(x - 3 - y * .55) < 1 && y < 18 ? CREAM : y > 21 ? BERRY : y > 18 ? CREAM : SKIN), (x, y) => (y > 21 ? BERRY : y > 18 ? CREAM : SKIN)], [0, 6, 0], chest);
  const drape = (flip: boolean): Paint => (x, y, w) => {
    const u = flip ? w - 1 - x : x, edge = 9.5 - y * .5;
    if (u < edge) return null;
    if (u < edge + 1.2 || y > 21) return ICE;
    const l = LOTUS[y - 3]?.[u - 9];
    return !flip && l === "1" ? "#d6e5f2" : (u + y) % 6 === 0 ? DEEP : INDIGO;
  };
  const full: Paint = (x, y) => (y > 21 ? ICE : (x + y) % 6 === 0 ? DEEP : INDIGO);
  block(8.7, 11.6, 4.7, [full, () => null, (x, y, w) => (x > w * .56 ? INDIGO : null), () => null, drape(false), drape(true)], [0, 6.3, 0], chest);

  const sleeve = (left: boolean): Paint => (x, y) => (left ? (y > 9 ? ICE : (x + y) % 6 === 0 ? DEEP : INDIGO) : y === 7 || y === 8 ? GOLD : SKIN);
  const arm = (s: number) => {
    const shoulder = joint(s * 5.9, 10.6, 0, chest), elbow = joint(0, -4.6, 0, shoulder);
    block(3.6, 6.2, 3.8, sleeve(s > 0), [0, -1.7, 0], shoulder);
    block(3.4, 5.4, 3.6, (x, y) => (y > 6 && y < 9 ? GOLD : SKIN), [0, -2.9, 0], elbow);
    const hand = joint(0, -5.6, 0, elbow);
    block(3.2, 1.8, 3.4, plain(SKIN), [0, -.6, 0], hand);
    return { shoulder, elbow, hand };
  };
  const right = arm(-1), left = arm(1);
  // A palm-leaf book, tied with a berry cord
  const cover: Paint = (x, y, w, h) => (x === 4 || x === 9 ? BERRY : x === 0 || y === 0 || x === w - 1 || y === h - 1 ? GOLD : "#6d4128");
  const book = joint(0, -1.6, 1.6, left.hand);
  block(7, 1.7, 2.4, [(x, y) => (y === 0 || y === 2 ? "#5a3420" : "#e0c48f"), undefined, cover, cover, (x, y) => (x === 4 || x === 9 ? BERRY : y === 0 || y === 2 ? "#5a3420" : "#e0c48f")], [0, 0, 0], book);

  // Dhoti: folds down the front, a berry border at the foot
  const dhoti: Paint = (x, y, w, h) => (y > h - 3 ? BERRY : x % 4 === 1 ? FOLD : CREAM);
  const leg = (s: number) => {
    const hip = joint(s * 2.05, 0, 0, hips), knee = joint(0, -6, 0, hip);
    block(4.1, 6.4, 4.3, (x) => (x % 4 === 1 ? FOLD : CREAM), [0, -2.9, 0], hip);
    block(4, 4.6, 4.2, dhoti, [0, -2.1, 0], knee);
    const ankle = joint(0, -4.2, 0, knee);
    block(3.2, 1.4, 3.4, plain(SKIN), [0, -.7, 0], ankle);
    block(3.6, .7, 5, plain("#6d4128"), [0, -1.5, .5], ankle);
    return { hip, knee, ankle };
  };
  const legR = leg(-1), legL = leg(1);
  block(3, 8.4, .7, dhoti, [0, -3.6, 2.45], hips);

  const shadow = new Mesh(new CircleGeometry(8.5, 24), new MeshBasicMaterial({ color: "#050a1e", transparent: true, opacity: .32, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .02; shadow.scale.y = .62;
  root.add(shadow);
  loads.push(shadow.geometry, shadow.material);

  renderer.shadowMap.enabled = true;
  const sun = new DirectionalLight("#fff1dc", 3), rim = new DirectionalLight("#6fb2ff", 3.4);
  sun.position.set(-26, 50, 46); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sun.shadow.normalBias = .25;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 40, bottom: -8, near: 5, far: 140 });
  rim.position.set(34, 30, -30);
  scene.add(sun, rim, new AmbientLight("#b9cdf2", 1.5));

  const rig: Rig = { root, hips, chest, head, eyes, pupils, mouth, right, left, legR, legL, book };
  loads.push(sun.shadow);
  return { rig, renderer, scene, sun };
}

export function startAcharya(canvas: HTMLCanvasElement, signal: AbortSignal, still: boolean) {
  const { rig, renderer, scene } = buildAcharya(canvas, signal);
  const camera = new PerspectiveCamera(24, 1, 1, 400);
  // The browser only keeps a few 3D views. In development the same canvas is used again, so it must be gone first
  signal.addEventListener("abort", () => { if (!canvas.isConnected) renderer.forceContextLoss(); });
  const look = { x: 0, y: 0 };
  let mood: Mood = still ? "idle" : "enter", open = 0, begun = 0, last = 0, raf = 0, moodAt = 0;
  const size = () => {
    const box = canvas.parentElement!, w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const far = Math.max(94, 62 / camera.aspect);
    camera.position.set(0, 21, far); camera.lookAt(0, 17.2, 0);
    camera.updateProjectionMatrix();
    if (still) { move(rig, "idle", 0, 0, 1, 0, look); renderer.render(scene, camera); }
  };
  const draw = (now: number) => {
    raf = 0;
    if (signal.aborted || document.hidden) { last = 0; return; }
    raf = requestAnimationFrame(draw);
    begun ||= now; moodAt ||= now;
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016;
    last = now;
    move(rig, mood, (now - begun) / 1000, (now - moodAt) / 1000, dt, open, look);
    renderer.render(scene, camera);
  };
  const resized = new ResizeObserver(size);
  resized.observe(canvas.parentElement!);
  signal.addEventListener("abort", () => { resized.disconnect(); cancelAnimationFrame(raf); });
  size();
  if (!still) {
    raf = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) raf ||= requestAnimationFrame(draw); }, { signal });
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      look.x = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / innerWidth * 2));
      look.y = Math.max(-1, Math.min(1, (e.clientY - box.top - box.height * .25) / innerHeight * 2));
    }, { passive: true, signal });
  }
  return {
    mood(next: Mood) { if (next !== mood) { mood = next; moodAt = 0; } },
    /** How far the mouth is open, from 0 to 1. */
    speak(amount: number) { open = amount; },
  };
}
