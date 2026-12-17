let context: AudioContext;
export let volume = Number(localStorage.getItem("volume") ?? 0.34);
export function setVolume(n: number) {
  volume = n;
  localStorage.setItem("volume", String(n));
}
const notes: Record<string, number[]> = {
  shot: [480, 110],
  blast: [105, 28],
  fire: [160, 40],
  ice: [1350, 700],
  bolt: [880, 54],
  coin: [940, 1450],
  build: [220, 470],
  upgrade: [430, 860],
  research: [540, 1600],
  boss: [180, 43],
  won: [380, 1540],
  lost: [300, 32],
  destroy: [150, 42],
};
let last = 0;
export function sound(name: string) {
  if (!volume || !notes[name]) return;
  context ??= new AudioContext();
  const t = context.currentTime;
  if (name === "shot" && t - last < 0.09) return;
  if (name === "shot") last = t;
  const o = context.createOscillator(),
    g = context.createGain(),
    [a, b] = notes[name],
    d = ["boss", "won", "lost"].includes(name)
      ? 1
      : name === "shot"
        ? 0.085
        : 0.22;
  o.type = ["bolt", "blast", "boss"].includes(name) ? "sawtooth" : "triangle";
  o.frequency.setValueAtTime(a, t);
  o.frequency.exponentialRampToValueAtTime(b, t + d);
  g.gain.setValueAtTime(0.18 * volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(context.destination);
  o.start();
  o.stop(t + d);
}
