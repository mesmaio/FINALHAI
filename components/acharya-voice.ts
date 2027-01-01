/** Written answers are recordings, made by scripts/acharya-voice. Live answers are text only. */

/** For each recording: letters of the answer, and the time in ms at which he has said them. */
type Marks = Record<string, number[]>;
/** at: letters said so far. open: how far his mouth is open, from 0 to 1. */
export type Voice = { at: () => number; open: () => number; stop: () => void };

const DIR = "/assets/voice/";
let ctx: AudioContext | undefined, out: GainNode | undefined, marks: Promise<Marks> | undefined, muted = false;

/** The file name of an answer. A changed text has a new name, so an old recording never says the wrong words. */
export function keyOf(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(36);
}

/** Letters said at a time, from the marks around it. */
export function lettersAt(line: number[], ms: number) {
  let i = 2;
  while (i < line.length - 2 && line[i + 1] < ms) i += 2;
  const [a, from, b, to] = line.slice(i - 2, i + 2);
  return Math.floor(a + (b - a) * Math.min(1, Math.max(0, (ms - from) / (to - from))));
}

/** Call this in a click: browsers only allow sound that starts from one. */
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 1;
    out.connect(ctx.destination);
  }
  ctx.resume().catch(() => {});
}

export function mute(on: boolean) {
  muted = on;
  out?.gain.setTargetAtTime(on ? 0 : 1, ctx!.currentTime, .02);
}

function recording(audio: AudioBuffer, line: number[]): Voice {
  const source = ctx!.createBufferSource(), ear = ctx!.createAnalyser(), wave = new Float32Array(512), begun = ctx!.currentTime;
  ear.fftSize = 512;
  source.buffer = audio;
  source.connect(ear).connect(out!);
  source.start();
  return {
    at: () => lettersAt(line, (ctx!.currentTime - begun - (ctx!.outputLatency || 0)) * 1000),
    open: () => {
      ear.getFloatTimeDomainData(wave);
      return Math.min(1, Math.max(0, Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) - .015) * 5);
    },
    stop: () => source.stop(),
  };
}

/** Gets an answer ready to say. The result starts it, or gives null when he cannot be heard. */
export async function prepare(text: string, signal: AbortSignal): Promise<() => Voice | null> {
  const silent = () => null;
  if (muted || !ctx) return silent;
  try {
    marks ??= fetch(`${DIR}lines.json`, { signal: AbortSignal.timeout(4000) }).then((reply) => reply.json());
    marks.catch(() => { marks = undefined; });
    const key = keyOf(text), line = (await marks)[key];
    if (!line) return silent;
    const file = await fetch(`${DIR}${key}.mp3`, { signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]) });
    const audio = await ctx.decodeAudioData(await file.arrayBuffer());
    return () => ctx!.state === "running" ? recording(audio, line) : null;
  } catch { return silent; } // he types without a voice
}
