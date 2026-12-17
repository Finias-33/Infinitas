import { towers } from "./config";
import { pads, blocked, dist, type Point } from "./map";
export type Building = {
  i: number;
  k: number;
  lv: number;
  branch: number;
  hp: number;
  cd: number;
};
export class Base {
  tech: number[] = [];
  has(id: number) {
    return Number(this.tech.includes(id));
  }
  research(id: number) {
    const cost = id % 8 === 7 ? 2 : 1;
    if (
      id < 0 ||
      id >= 32 ||
      this.has(id) ||
      this.points < cost ||
      (id % 8 && !this.has(id - 1))
    )
      return false;
    const old = Object.values(this.buildings).map((b) => [b.i, this.max(b)]);
    this.points -= cost;
    this.tech.push(id);
    for (const [i, m] of old)
      this.buildings[i].hp += this.max(this.buildings[i]) - m;
    return true;
  }
  points = 0;
  power() {
    return 1 + 0.15 * this.has(0) + 0.3 * this.has(7);
  }
  haste() {
    return 1 + 0.12 * this.has(1);
  }
  p: Point = { x: 0, z: 4 };
  gold = 340;
  buildings: Record<number, Building> = {};
  max(b: Building) {
    return Math.round(
      towers[b.k][2] *
        (1 +
          (b.lv - 1) * 0.55 +
          0.25 * this.has(8) +
          (b.k >= 6 ? 0.4 * this.has(9) : 0) +
          (b.branch ? 0.35 : 0)),
    );
  }
  cost(k: number, b?: Building, action = 0) {
    const price = towers[k][1];
    return Math.ceil(
      price *
        (!b
          ? 1 - 0.15 * this.has(17)
          : action === -1
            ? (1 - 0.25 * this.has(10)) * (1 - 0.35 * this.has(19))
            : 1 - 0.2 * this.has(18)) *
        (!b
          ? 1
          : action === -1
            ? (1 - b.hp / this.max(b)) * 0.48
            : action
              ? 1.6
              : 0.58 * b.lv),
    );
  }
  buy(i: number, k: number, action = 0) {
    const b = this.buildings[i],
      cost = this.cost(k, b, action);
    if (!pads[i] || pads[i].wall !== k >= 6 || cost > this.gold) return false;
    if (!b) {
      if (blocked(this.p, i)) return false;
      const a = { i, k, lv: 1, branch: 0, hp: 0, cd: 0 };
      a.hp = this.max(a);
      this.buildings[i] = a;
    } else {
      if (k !== b.k) return false;
      if (action === -1) {
        if (b.hp >= this.max(b)) return false;
        b.hp = this.max(b);
      } else {
        const old = this.max(b);
        if (action === 0 && b.lv < 3) b.lv++;
        else if (action > 0 && action <= 2 && b.lv === 3 && !b.branch && k < 6)
          b.branch = action;
        else return false;
        b.hp += this.max(b) - old;
      }
    }
    this.gold -= cost;
    return true;
  }
  spec(b: Building) {
    const { k, lv, branch: q } = b,
      t = towers[k];
    const aura = Math.max(
      0,
      ...Object.values(this.buildings)
        .filter(
          (a) =>
            a.k === 5 && a !== b && dist(pads[b.i], pads[a.i]) <= 9 + a.lv - 1,
        )
        .map((a) => (a.branch === 1 ? 0.4 : 0.2)),
    );
    return {
      damage: Math.round(
        t[3] *
          (1 + 0.52 * (lv - 1)) *
          (1 + aura) *
          this.power() *
          (k === 0 && q === 2
            ? 3
            : k === 1 && q === 1
              ? 2
              : k === 1 && q === 2
                ? 0.65
                : k === 2 && q === 2
                  ? 3
                  : k === 3 && q === 2
                    ? 2
                    : k === 4 && q === 1
                      ? 0.55
                      : 1),
      ),
      rate:
        t[4] *
        this.haste() *
        (k === 1 && q === 1
          ? 0.68
          : k === 3 && q === 2
            ? 0.5
            : k === 4 && q === 1
              ? 4
              : 1) *
        (1 + 0.12 * (lv - 1)),
      range: t[5]
        ? t[5] + lv - 1 + (k >= 2 && k <= 4 ? 2 * this.has(28) : 0)
        : 0,
    };
  }
}
