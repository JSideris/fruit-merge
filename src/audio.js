import { start, PolySynth, Synth, getDestination, now } from "tone";
let synth,
  ready = false,
  pending;
export function mute(value) {
  getDestination().mute = value;
}
export async function unlock() {
  if (ready) return;
  await start();
  synth ??= new PolySynth(Synth, {
    oscillator: { type: "sine" },
    envelope: { attack: 0.004, decay: 0.1, sustain: 0.12, release: 0.23 },
    volume: -13,
  }).toDestination();
  ready = true;
  if (pending) {
    play(...pending);
    pending = undefined;
  }
}
export function play(kind, k = 0, chain = 1) {
  if (!ready) {
    pending = [kind, k, chain];
    return;
  }
  const notes = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047];
  const root = notes[k];
  const phrase =
    kind === "drop"
      ? [392, 262]
      : kind === "end"
        ? [392, 330, 294, 196]
        : k === 10
          ? [523, 659, 784, 1047, 1568]
          : chain > 1
            ? [root, root * 1.25, root * 1.5, root * 2]
            : [root, root * 1.5, root * 2];
  const t = now();
  phrase.forEach((note, i) =>
    synth.triggerAttackRelease(
      note,
      kind === "end" ? 0.25 : 0.075,
      t + i * (kind === "end" ? 0.18 : kind === "drop" ? 0.034 : 0.065),
    ),
  );
}
