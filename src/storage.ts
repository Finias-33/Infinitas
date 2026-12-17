import { Game } from "./game";
const key = "Infinitas-v1";
export function save(g: Game) {
  if (g.phase === "lost") localStorage.removeItem(key);
  else localStorage.setItem(key, JSON.stringify(g));
}
export function load(): Game | null {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (
      data &&
      data.w > 0 &&
      Array.isArray(data.enemies) &&
      data.levels.length === 11
    )
      return Object.assign(new Game(), data);
  } catch {}
  return null;
}
