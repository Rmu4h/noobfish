import type { MoveSound } from "./chess/motion";

/** The slide takes 220 ms (globals.css). The piece is heard as it settles on its square. */
const LANDING = 0.18;
const VOLUME = 0.8;
const MOVES = ["move1", "move2", "move3"];
const FILES = [...MOVES, "capture", "castle", "check"];

let files: Map<string, Promise<ArrayBuffer>> | null = null;
let output: { context: AudioContext; gain: GainNode; sounds: Map<string, AudioBuffer> } | null = null;
let pending: { source: AudioBufferSourceNode; at: number } | null = null;
let turn = 0;

/** Fetches the sounds ahead of the first move. */
export function loadSounds() {
  files ??= new Map(
    FILES.map((name) => {
      const file = fetch(`/sounds/${name}.wav`).then((r) => {
        if (!r.ok) throw new Error(`Sound ${name}: ${r.status}`);
        return r.arrayBuffer();
      });
      // The review works without sound.
      file.catch(() => {});
      return [name, file];
    }),
  );
  return files;
}

/** Browsers allow audio only after a click or a key press, so this starts with the first move. */
function start() {
  if (output) return output;
  const context = new AudioContext();
  const gain = context.createGain();
  gain.gain.value = VOLUME;
  gain.connect(context.destination);
  const sounds = new Map<string, AudioBuffer>();
  for (const [name, file] of loadSounds())
    file.then((data) => context.decodeAudioData(data)).then((sound) => sounds.set(name, sound)).catch(() => {});
  return (output = { context, gain, sounds });
}

/** Plays the sound of a move whose slide starts now. */
export function playMove(kind: MoveSound) {
  try {
    const { context, gain, sounds } = start();
    if (context.state !== "running") void context.resume().catch(() => {});
    // A move that was skipped before it landed stays silent.
    if (pending && context.currentTime < pending.at) pending.source.stop();
    pending = null;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const asked = performance.now();
    const name = kind === "move" ? MOVES[turn++ % MOVES.length] : kind;
    const play = () => {
      const buffer = sounds.get(name);
      if (!buffer) return false;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      const left = (still ? 0 : LANDING) - (performance.now() - asked) / 1000;
      const at = context.currentTime + Math.max(0, left);
      source.start(at);
      pending = { source, at };
      return true;
    };
    // The very first sound may still be decoding. It is dropped if it would come too late.
    if (!play()) setTimeout(play, LANDING * 1000);
  } catch {
    // No audio in this browser.
  }
}
