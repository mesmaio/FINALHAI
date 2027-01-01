import type { Group } from "three";

export type Mood = "enter" | "wave" | "idle" | "think" | "talk" | "point";
type Arm = { shoulder: Group; elbow: Group; hand: Group };
type Leg = { hip: Group; knee: Group; ankle: Group };
export type Rig = { root: Group; hips: Group; chest: Group; head: Group; eyes: Group; pupils: Group; mouth: Group; right: Arm; left: Arm; legR: Leg; legL: Leg; book: Group };

const phone = typeof matchMedia === "function" && matchMedia("(max-width: 700px)");
const { sin, cos, PI } = Math;

export function ease(a: number, b: number, t: number) {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

function blend(from: number, to: number, amount: number) {
  return amount === 1 ? to : from + (to - from) * amount;
}

function turn(g: Group, x: number, y: number, z: number, amount: number) {
  const r = g.rotation;
  r.set(blend(r.x, x, amount), blend(r.y, y, amount), blend(r.z, z, amount));
}

// Each foot stays put for one step, then overtakes the other. Bend the knee
// on the way through, solving the two six-pixel links for the same stride.
function stride(leg: Leg, phase: number, weight: number, lastReach?: number) {
  const u = phase % 2;
  const reach = lastReach ?? (3 - 6 * u + 12 * ease(1, 2, u)) * weight;
  const settle = lastReach === undefined || weight === 0 ? 0 : .33 * sin(PI * u) ** 2;
  const bend = settle + (.06 + 1.34 * (ease(.44, 1.26, u) - ease(1.38, 2, u))) * weight;
  const thigh = -Math.asin(reach / (12 * cos(bend / 2))) - bend / 2;
  leg.hip.rotation.x = thigh;
  leg.knee.rotation.x = bend;
  // There is no ankle joint, so let the sandal roll from heel to toe.
  const shin = thigh + bend;
  return 6 * cos(thigh) + 6.05 * cos(shin) + Math.max(3 * sin(shin), -2 * sin(shin));
}

/** t counts from the start, since from the last change of mood, both in seconds. */
export function move(rig: Rig, mood: Mood, t: number, since: number, dt: number, open: number, look: { x: number; y: number }) {
  const { root, hips, chest, head, eyes, pupils, mouth, right, left, legR, legL, book } = rig;
  // Start in the full pose so the reduced-motion picture needs only one frame.
  const soft = t === 0 ? 1 : -Math.expm1(-7 * dt), quick = t === 0 ? 1 : -Math.expm1(-12 * dt);

  // Finish the entrance even if a question interrupts it. On the last step
  // turn about the planted left foot, whose final position is (2.05, 0).
  const arriving = (mood === "enter" && t === since) || (t > 0 && root.position.x > 0);
  const step = arriving ? Math.min(4, t * 4 / 1.5) : 4;
  const walk = 1 - ease(3, 4, step);
  const pivot = -PI / 2 * walk, reachL = 3 * (4 - step) ** 2;
  root.rotation.y = pivot;
  root.position.x = step < 3 ? 5.05 + 6 * (3 - step) : 2.05 * (1 - cos(pivot)) - reachL * sin(pivot);
  root.position.z = step < 3 ? -2.05 : 2.05 * sin(pivot) - reachL * cos(pivot);
  const floorR = stride(legR, step, 1 - ease(3.32, 4, step));
  const floorL = stride(legL, step + 1, walk, step < 3 ? undefined : reachL);
  hips.position.y = Math.max(floorR, floorL);

  // Sample moving targets halfway through the frame to keep the same timing at lower frame rates.
  const time = Math.max(0, t - dt / 2), age = Math.max(0, since - dt / 2);
  const swing = walk * cos(PI * time * 4 / 1.5 + .52);
  const breath = sin(1.63 * time + .16 * sin(.79 * time));
  const think = mood === "think", talk = mood === "talk", point = mood === "point";
  const down = point && phone && phone.matches;
  const invite = point ? (1 - walk) * ease(.06, .48, age) : 0;
  const across = down ? 0 : invite;
  const greeting = mood === "enter" ? age - 1.5 : mood === "wave" ? age + .18 : -1;
  const bow = ease(-.08, .24, greeting) - ease(.24, .68, greeting);
  const wave = ease(.12, .5, greeting) - ease(1.65, 2.2, greeting);
  // Let phrases come to rest between emphases. The voice adds smaller accents.
  const phrase = sin(3.15 * age + .85 * sin(1.37 * age));
  const accent = talk ? ease(-.65, .98, phrase) * (.72 + .28 * cos(2.28 * age)) + .15 * open : 0;
  const sway = .025 * sin(.83 * time) + .035 * walk * sin(PI * step);
  turn(chest, .018 * breath + .12 * bow + .055 * walk + .04 * accent,
    .01 + (down ? .2 : .69) * invite + .14 * swing + .09 * accent, sway - .035 * invite, soft);

  // Keep the book low when presenting the chat, leaving the free hand room
  // to reach across in front of the chest. On a phone he indicates the panel below.
  const page = mood === "idle" ? ease(.88, 1, sin(.82 * time - 1)) : 0;
  turn(left.shoulder, -.61 + .19 * across - .21 * swing - .09 * page, 0, .06, soft);
  turn(left.elbow, -.92 + .38 * across + .12 * swing, 0, -.29, soft);
  turn(left.hand, .08 + .06 * breath, 0, .04 - .28 * across, soft);
  turn(book, .13 * page, -.05 * breath, -.12 * page, soft);

  let lift = .06 + .025 * breath, bend = .16, reach = 0, out = .055;
  if (wave) {
    lift += 1.29 * wave;
    bend += 1.36 * wave;
    out += .24 * wave;
    reach = wave * (.05 + .32 * sin(8.6 * (greeting - .48)));
  } else if (think) {
    lift = 1.19; bend = 1.3; reach = .48;
  } else if (point) {
    lift += (down ? .52 : 1.28) * invite;
    bend += (down ? -.08 : .12) * invite;
    reach = 1.03 * across;
  } else if (talk) {
    lift = .32 + .53 * accent;
    bend = .5 + .77 * accent + .13 * sin(4.1 * age);
    reach = .18 * sin(2.33 * age) + .12 * accent;
    out += .12 * accent;
  }
  turn(right.shoulder, blend(-lift, -.06, walk) + .4 * swing, 0, blend(-out, -.11, walk), quick);
  turn(right.elbow, blend(-bend, -.3, walk), 0, reach * (1 - walk), quick);
  // Clear the ribs before swinging the forearm across, including on the way back.
  right.elbow.rotation.z = Math.min(right.elbow.rotation.z, 1.1 * ease(.62, 1.24, -right.shoulder.rotation.x));
  turn(right.hand, -.14 * accent, 0, .32 * reach * wave, quick);

  const glance = .16 * sin(1.17 * time) * ease(.76, 1, cos(1.91 * time)) + .24 * page;
  const gaze = point ? (down ? 0 : .26) : .38 * look.x + glance + (think ? -.2 : 0);
  const nod = point ? (down ? .37 : .1) : .18 * look.y + .23 * page + (think ? -.13 : 0);
  turn(head, nod + .14 * bow + .06 * accent, gaze + .33 * walk, (think ? .04 : 0) - .03 * wave, soft);

  // Keep the inside edge of the square sleeve against the body as it
  // rises, and let each shoulder give the turning chin a little room.
  const roll = right.shoulder.rotation.z;
  right.shoulder.position.x = -4.01 - 1.8 * cos(roll) + 1.4 * sin(roll);
  left.shoulder.position.x = 6.25;
  right.shoulder.position.y = 9.35 - 5 * head.rotation.z;
  left.shoulder.position.y = 9.35 + 5 * head.rotation.z;

  pupils.position.x = blend(pupils.position.x, .58 * gaze, quick);
  // Vary the spacing without keeping a timer on the rig.
  const blink = Math.abs((t + .42 * sin(1.21 * t) + .28 * sin(.57 * t)) % 3.9 - 2.1);
  eyes.scale.y = .07 + .93 * ease(.015, .104, blink);
  mouth.scale.set(blend(mouth.scale.x, 1 - open * .25, quick), blend(mouth.scale.y, .3 + open * 1.5, quick), 1);
}
