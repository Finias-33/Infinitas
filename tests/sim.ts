import { Game } from "../src/game";
import { road } from "../src/map";
import { wave } from "../src/config";
let seed = Number(process.argv[2] || 1);
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const mode of ["idle", "hero", "mixed"]) {
  const g = new Game();
  for (let w = 1; w <= 30; w++) {
    const sides = wave(w).sides;
    if (mode !== "idle") {
      g.p = road(sides[0], 4, 0);
      for (const i of [
        0, 1, 2, 3, 4, 5, 6, 7, 16, 17, 18, 19, 20, 21, 22, 23, 8, 9, 10, 11,
        12, 13, 14, 15, 24, 25, 26, 27, 28, 29, 30, 31,
      ])
        g.research(i);
      if (mode === "mixed") {
        for (const [j, k] of [
          [0, 0],
          [4, 3],
          [1, 2],
          [5, 1],
          [2, 4],
          [6, 0],
        ]) {
          for (const side of sides) {
            const i = side * 8 + j;
            if (!g.buildings[i]) g.buy(i, k);
          }
          if (j === 4 || j === 5 || j === 6)
            for (let r = 0; r < 3; r++)
              for (const side of sides)
                for (const a of [j - 4, j]) {
                  const i = side * 8 + a,
                    b = g.buildings[i];
                  if (b && !b.branch)
                    g.buy(i, b.k, b.lv === 3 ? (b.k === 0 ? 2 : 1) : 0);
                }
        }
      }
      for (let r = 0; r < 8; r++)
        for (const i of [4, 0, 1, 10, 2, 9, 5, 6, 7, 8, 3]) g.upgrade(i);
    }
    if (g.offers.length) g.choose(g.offers[0]);
    g.begin();
    let ticks = 0;
    while (g.phase === "fight" && ticks++ < 60 * 160) g.step(1 / 60);
    if (w % 5 === 0 || g.phase !== "ready")
      console.log(
        mode,
        w,
        g.phase,
        g.hp,
        g.gold,
        Object.keys(g.buildings).length,
        Math.round(ticks / 60),
      );
    if (g.phase !== "ready") break;
  }
}
