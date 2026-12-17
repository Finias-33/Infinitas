import "./style.css";
import {
  Castle,
  Heart,
  Coins,
  FlaskConical,
  Play,
  Settings,
  BookOpen,
  RotateCcw,
  Map,
  Pause,
  FastForward,
  Swords,
  Hammer,
  X,
  Skull,
  Shield,
  Flame,
  Zap,
  Snowflake,
  Crosshair,
  Bomb,
  Flag,
  ArrowUp,
  Save,
  Wrench,
  Target,
  Star,
  createElement,
} from "lucide";
import { Game } from "./game";
import { pads, road, blocked, dist } from "./map";
import { wave, boons, towers, directions, heroStats, research } from "./config";
import { hero, render, toggle, overview, renderer } from "./scene";
import { models, effect, pick, project } from "./models";
import { sound, setVolume, volume } from "./audio";
import { save, load } from "./storage";
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
$("#ui").innerHTML =
  '<div id="hud"></div><canvas id="overlay"></canvas><div id="layer"></div><div id="toast"></div>';
const icons = [
  Play,
  RotateCcw,
  Settings,
  BookOpen,
  Hammer,
  Swords,
  FlaskConical,
  Map,
  Pause,
  FastForward,
  Castle,
  Heart,
  Coins,
  Skull,
  X,
  Shield,
  Flame,
  Zap,
  Snowflake,
  Crosshair,
  Bomb,
  Flag,
  ArrowUp,
  Save,
  Wrench,
  Target,
  Star,
].map((i) => createElement(i).outerHTML);
const towerIcons = [19, 20, 18, 17, 16, 21, 15, 15, 15];
const button = (a: string, i: number, s = "", cls = "", disabled = false) =>
  `<button aria-label="${s.replace(/<[^>]*>/g, "") || a}" data-a="${a}" class="${cls}" ${disabled ? "disabled" : ""}>${icons[i]}${s}</button>`;
const layer = $("#layer"),
  hud = $("#hud"),
  keys = new Set<string>();
let g = new Game(),
  menu = true,
  page = "",
  paused = false,
  speed = 1,
  selected = -1,
  hover = -1,
  radius = 0,
  toastTimer = 0,
  moving = false;
const fx: {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}[] = [];
function toast(text: string) {
  $("#toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ($("#toast").textContent = ""), 1900);
}
const crest = `<svg class="crest" viewBox="0 0 160 126" fill="none" stroke="#182e42" stroke-width="6" stroke-linejoin="round">
<g id="sword"><path fill="#fcf8da" d="M21 13L45 20 125 95 109 109 27 34Z"/><path stroke="#95b7c9" d="M33 26L111 98"/><path fill="#ffb82c" d="M94 101L117 77 126 86 119 94 140 111 129 122 109 102 102 110Z"/></g><use href="#sword" transform="translate(160) scale(-1 1)"/>
<path fill="#ffc135" d="M80 8Q101 21 126 22L123 70Q118 96 80 115Q42 96 37 70L34 22Q59 21 80 8Z"/>
<path stroke="#fff09c" stroke-width="4" fill="#2162b8" d="M80 21L114 32 111 68Q107 85 80 101Q53 85 49 68L46 32Z"/>
<path stroke="none" fill="#ffe075" d="M80 32L88 50 108 53 93 67 97 86 80 76 63 86 67 67 52 53 72 50Z"/></svg>`;
function home() {
  menu = true;
  page = "";
  paused = false;
  hud.innerHTML = "";
  selected = -1;
  g = new Game();
  fx.length = 0;
  layer.innerHTML = `<div class="home">${crest}<h1>草原<span>要塞</span></h1><div class="sub">INFINITAS</div>
 ${button("new", 0, "开始游戏", "primary")}${button("continue", 1, "继续游戏", "", !load())}
 <div class="links">${button("settings", 2, "游戏设置")}${button("help", 3, "玩法说明")}</div></div><div class="version">V 1.0.0</div>`;
}
function enter(game: Game) {
  g = game;
  menu = false;
  speed = 1;
  paused = false;
  selected = -1;
  keys.clear();
  if (overview) toggle();
  g.emit = (e) => {
    effect(e);
    sound(e.name);
    if (e.name === "boss") toast("魔王来袭！小心治疗与破城冲击");
    if (e.name === "destroy") toast("设施已被摧毁");
    if (e.value || e.name === "hurt") {
      const [x, y] = project(e.p, 1.6);
      fx.push({
        x,
        y,
        text: e.name === "crit" ? "暴击 " + e.value : e.value || "受损",
        life: 0.75,
        color:
          e.name === "coin" ? "#ffe341" : e.name === "hit" ? "#fff" : "#ff8354",
      });
    }
  };
  hud.innerHTML =
    '<div class="top"></div><canvas width="200" height="200" class="map"></canvas><div class="pill"></div><div class="bar"></div>';
  open(g.offers.length ? "draft" : "");
  refresh();
  save(g);
}
let sides: number[] = [];
function refresh() {
  sides = wave(g.w).sides;
  $(".bar").innerHTML =
    button("build", 4, "建造 <kbd>B</kbd>") +
    button("hero", 5, "角色 <kbd>U</kbd>") +
    button("tech", 6, "科技 <kbd>T</kbd>") +
    button(
      "go",
      g.phase === "ready" ? 0 : 13,
      g.phase === "ready" ? "开始进攻" : "战斗中",
      "primary",
      g.phase !== "ready",
    ) +
    button("pause", paused ? 0 : 8) +
    button("map", 7, overview ? "跟随" : "全局") +
    button("speed", 9, speed + "×") +
    button("settings", 2);
  $(".pill").innerHTML = paused
    ? "已暂停 · 空格继续"
    : (g.phase === "ready" ? "准备阶段" : "来袭方向") +
      "　" +
      sides.map((i) => directions[i]).join(" · ") +
      (g.w % 5 ? "" : "　魔王波");
}
function open(name: string) {
  page = name;
  hover = -1;
  radius = 0;
  if (name !== "slot") selected = -1;
  if (!name) {
    layer.innerHTML = "";
    if (menu) home();
    return;
  }
  let title = "",
    body = "",
    ic = 2,
    cls = "";
  if (name === "restart") {
    title = "重新开始？";
    ic = 1;
    body =
      '<p>开始新战役会替换此浏览器中的现有进度。</p><div class="stack">' +
      button("restart", 0, "开始新战役", "primary") +
      button("close", 14, "保留存档") +
      "</div>";
  }
  if (name === "draft") {
    title = "战后补给 · 三选一";
    ic = 26;
    body =
      '<div class="stack">' +
      g.offers
        .map((i) =>
          button(
            "pick" + i,
            [25, 12, 11, 17, 24, 6, 19][i],
            "<span>" +
              boons[i][0] +
              "<small>" +
              boons[i][1] +
              "</small></span>",
          ),
        )
        .join("") +
      "</div>";
  }
  if (name === "settings") {
    title = "游戏设置";
    body = `<div class="stack"><div class="row">音量<input aria-label="音量" type="range" value="${volume}" min="0" max="1" step=".01"></div>${button("mute", 2, volume ? "关闭音效" : "打开音效")}${button("help", 3, "玩法说明")}${menu ? "" : button("save", 23, "保存并返回主菜单")}${button("close", 0, menu ? "返回" : "继续游戏", "primary")}</div>`;
  }
  if (name === "help") {
    title = "玩法说明";
    ic = 3;
    body =
      "<p>守住中央要塞 30 波，每 5 波迎战魔王。清场后获得金币和科技点，胜利后可以继续无尽挑战。</p><p>WASD / 方向键移动无敌英雄，靠近敌人自动射击。观察小地图红色入口，优先在来袭方向布防。</p><p>点击圆形加号建塔，点击路面木桩筑墙。封住单侧可引流，两侧封死时敌人会破墙。塔升至三级可选专精。</p><p>B 建造　U 角色　T 科技　Tab 全局<br>滚轮缩放　空格暂停　Esc 设置<br>菜单自动暂停，进度保存在此浏览器。</p>" +
      button("close", 0, "知道了", "primary");
  }
  if (name === "build") {
    title = "选择建设位置";
    ic = 4;
    cls = "panel";
    body =
      '<p>点击场景中的加号或路障，或选择下方方向的最近空位。</p><div class="stack">' +
      directions
        .map(
          (d, j) =>
            button("dir" + j, 10, d + "路 · 建塔") +
            button("wall" + j, 15, d + "路 · 筑墙"),
        )
        .join("") +
      "</div>";
  }
  if (name === "slot") {
    const b = g.buildings[selected],
      p = pads[selected];
    title =
      directions[p.side] +
      "路 · " +
      (b ? towers[b.k][0] + " Lv." + b.lv : p.wall ? "修筑围墙" : "建造防御塔");
    ic = 4;
    cls = "panel";
    if (!b) {
      const invalid =
        blocked(g.p, selected) || g.enemies.some((e) => blocked(e, selected));
      body =
        "<p>" +
        (invalid ? "位置被占用，请先移开单位" : "位置可用 · 悬停预览射程") +
        '</p><div class="stack">' +
        towers
          .map((t, k) => {
            const c = g.cost(k);
            return k >= 6 === p.wall
              ? button(
                  "buy" + k,
                  towerIcons[k],
                  `<span>${t[0]}<small>${t[6]} · 耐久 ${g.max({ k, i: selected, lv: 1, branch: 0, hp: 0, cd: 0 })}</small></span><b>● ${c}</b>`,
                  "",
                  invalid || g.gold < c,
                )
              : "";
          })
          .join("") +
        "</div>";
    } else {
      const t = towers[b.k],
        s = g.spec(b);
      radius = s.range;
      const desc = (a: typeof s) =>
        "攻击 " +
        a.damage +
        "　频率 " +
        a.rate.toFixed(2) +
        "　射程 " +
        a.range;
      body = `<p>${t[6 + b.branch]}<br>耐久 ${Math.ceil(b.hp)} / ${g.max(b)}<br>${desc(s)}</p><div class="stack">`;
      for (const j of [
        -1,
        ...(b.lv < 3 ? [0] : b.k < 6 && !b.branch ? [1, 2] : []),
      ]) {
        const cost = g.cost(b.k, b, j),
          next = { ...b, lv: b.lv + Number(!j), branch: j > 0 ? j : b.branch };
        body += button(
          "act" + j,
          j === -1 ? 24 : 22,
          "<span>" +
            (j === -1
              ? "修复"
              : (j ? t[6 + j] : "升级") +
                "<small>耐久 " +
                g.max(next) +
                "<br>" +
                desc(g.spec(next)) +
                "</small>") +
            "</span><b>● " +
            cost +
            "</b>",
          "",
          cost > g.gold || !cost,
        );
      }
      body += "</div>";
    }
  }
  if (name === "hero") {
    title = "角色升级　● " + g.gold;
    ic = 5;
    cls = "hero";
    body =
      '<div class="stack">' +
      heroStats
        .map((s, i) => {
          const max = g.levels[i] >= s[3];
          return button(
            "up" + i,
            22,
            "<span>" +
              s[0] +
              "　" +
              Number(g.stats()[i].toFixed(2)) +
              "<small>Lv." +
              g.levels[i] +
              " / " +
              s[3] +
              "　基础 +" +
              s[2] +
              "</small></span><b>" +
              (max ? "满级" : "● " + g.price(i)) +
              "</b>",
            "",
            max || g.gold < g.price(i),
          );
        })
        .join("") +
      "</div>";
  }
  if (name === "tech") {
    title = "科技树　" + g.points + " 点";
    ic = 6;
    cls = "tree";
    body =
      '<div class="grid">' +
      research
        .map(
          ([h, ...nodes], j) =>
            "<div><h3>" +
            h +
            '</h3><div class="stack">' +
            nodes
              .map((n, k) => {
                const i = j * 8 + k,
                  [label, info] = n.split("|"),
                  done = g.has(i),
                  ok = !k || g.has(i - 1),
                  c = k === 7 ? 2 : 1;
                return button(
                  "tech" + i,
                  [5, 15, 12, 16][j],
                  "<span>" +
                    label +
                    "<small>" +
                    info +
                    "</small></span><b>" +
                    (done ? "✓" : c + "点") +
                    "</b>",
                  "node " + (done ? "done" : ok ? "available" : ""),
                  !!done || !ok || g.points < c,
                );
              })
              .join("") +
            "</div></div>",
        )
        .join("") +
      "</div>";
  }
  if (name === "won" || name === "lost") {
    title = name === "won" ? "要塞守卫成功！" : "要塞失守";
    ic = 21;
    body =
      "<p>已守住 " +
      (g.w - 1) +
      " 波 · 剩余金币 " +
      g.gold +
      '</p><div class="stack">' +
      (name === "won"
        ? button("endless", 0, "继续无尽模式", "primary")
        : button("new", 1, "再战一次", "primary")) +
      button("home", 10, "主菜单") +
      "</div>";
  }
  const panel = cls === "panel",
    scroll = layer.querySelector(".dialog")?.scrollTop || 0;
  layer.innerHTML =
    (panel ? "" : '<div class="shade">') +
    '<div class="' +
    (panel ? "" : "dialog ") +
    cls +
    '"><h2>' +
    icons[ic] +
    title +
    (["won", "lost", "draft"].includes(name) ? "" : button("close", 14)) +
    "</h2>" +
    body +
    "</div>" +
    (panel ? "" : "</div>");
  if (!panel) layer.querySelector(".dialog")!.scrollTop = scroll;
}
function slot(i: number) {
  selected = i;
  open(i < 0 ? "" : "slot");
}
function action(a: string) {
  const n = Number(a.replace(/[a-z]/g, ""));
  if (a.startsWith("pick")) {
    if (g.choose(n)) {
      sound("upgrade");
      save(g);
      open("");
    }
  } else if (a === "close") open("");
  else if (a === "new" && load()) open("restart");
  else if (a === "new" || a === "restart") {
    enter(new Game());
    toast("按 Tab 俯瞰战场，在北路加号建塔");
  } else if (a === "continue") {
    const s = load();
    if (s) {
      enter(s);
      if (s.phase === "won") open("won");
    }
  } else if (a === "mute") {
    setVolume(volume ? 0 : 0.34);
    open(page);
  } else if (a === "home" || a === "save") {
    save(g);
    home();
  } else if (a === "endless") {
    g.phase = "ready";
    open("");
    save(g);
    refresh();
  } else if (["settings", "help", "hero", "tech", "build"].includes(a))
    open(page === a ? "" : a);
  else if (a === "pause") {
    paused = !paused;
    refresh();
  } else if (a === "speed") {
    speed = (speed % 3) + 1;
    refresh();
  } else if (a === "map") {
    toggle();
    refresh();
  } else if (a === "go") {
    open("");
    paused = false;
    g.begin();
    toast("第 " + g.w + " 波 · 敌军来袭");
    refresh();
    save(g);
  } else if (a.startsWith("dir") || a.startsWith("wall")) {
    const i = pads
      .map((_, i) => i)
      .filter(
        (i) =>
          pads[i].side === n &&
          pads[i].wall === a.startsWith("wall") &&
          !g.buildings[i],
      )
      .sort((a, b) => dist(pads[a], g.p) - dist(pads[b], g.p))[0];
    if (i === undefined) toast("该方向没有空位");
    else {
      if (!overview) action("map");
      slot(i);
    }
  } else {
    const tech = a.startsWith("tech"),
      buy = a.startsWith("buy");
    const ok = tech
      ? g.research(n)
      : a.startsWith("up")
        ? g.upgrade(n)
        : g.buy(selected, buy ? n : g.buildings[selected].k, buy ? 0 : n);
    if (ok) {
      sound(tech ? "research" : buy ? "build" : "upgrade");
      toast(
        tech
          ? "科技已解锁"
          : buy
            ? "建造完成"
            : n === -1
              ? "修复完成"
              : "升级完成",
      );
      if (buy) effect({ name: "build", p: pads[selected] });
      save(g);
      open(buy ? "" : page);
    }
  }
}
document.onclick = (e) => {
  const t = e.target as HTMLElement,
    a = t.closest("button")?.dataset.a;
  if (a) action(a);
  else if (
    !menu &&
    t === renderer.domElement &&
    ["", "build", "slot"].includes(page)
  )
    slot(pick(e.clientX, e.clientY));
};
document.oninput = (e) =>
  setVolume(Number((e.target as HTMLInputElement).value));
document.onmousemove = (e) => {
  if (menu) return;
  const t = e.target as HTMLElement,
    a = t.closest("button")?.dataset.a;
  hover = t === renderer.domElement ? pick(e.clientX, e.clientY) : -1;
  if (page === "slot" && !g.buildings[selected])
    radius = a?.startsWith("buy")
      ? g.spec({
          i: selected,
          k: Number(a.slice(3)),
          lv: 1,
          branch: 0,
          cd: 0,
          hp: 0,
        }).range
      : 0;
  renderer.domElement.style.cursor = hover < 0 ? "default" : "pointer";
};
window.onkeydown = (e) => {
  if (e.code === "Tab" || e.code === "Space") e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (page === "won" || page === "lost" || page === "draft") return;
  if (e.code === "Escape") {
    action(page ? "close" : "settings");
    return;
  }
  if (menu) return;
  const a: Record<string, string> = {
    Tab: "map",
    KeyB: "build",
    KeyU: "hero",
    KeyT: "tech",
    Space: "pause",
  };
  if (a[e.code]) action(a[e.code]);
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  keys.clear();
  if (!menu) {
    save(g);
    if (!page) {
      paused = true;
      refresh();
    }
  }
};
window.onpagehide = () => {
  if (!menu) save(g);
};
const canvas = $("#overlay") as HTMLCanvasElement,
  ctx = canvas.getContext("2d")!;
let prev = "";
function paint(dt: number) {
  if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (menu) return;
  const html = [
    g.w + (g.w <= 30 ? " / 30 波" : " · 无尽"),
    g.enemies.length + g.queue.length + " 敌军",
    '<i><em style="width:' +
      (100 * g.hp) / g.capacity +
      '%"></em></i>' +
      g.hp +
      " / " +
      g.capacity,
    g.gold,
    g.points,
  ]
    .map(
      (v, i) =>
        '<div class="stat">' + icons[[21, 13, 11, 12, 6][i]] + v + "</div>",
    )
    .join("");
  if (html !== prev || !$(".top").innerHTML) {
    $(".top").innerHTML = html;
    prev = html;
  }
  const map = ($("canvas.map") as HTMLCanvasElement).getContext("2d")!;
  map.fillStyle = "#57965a";
  map.fillRect(0, 0, 200, 200);
  map.fillStyle = "#c6b672";
  map.fillRect(88, 0, 24, 200);
  map.fillRect(0, 88, 200, 24);
  function dot(p: { x: number; z: number }, c: string, r: number) {
    map.fillStyle = c;
    map.beginPath();
    map.arc(100 + p.x * 4, 100 + p.z * 4, r, 0, 7);
    map.fill();
  }
  dot({ x: 0, z: 0 }, "#ffdb61", 10);
  sides.forEach((i) => dot(road(i, 23, 0), "#b72731", 8));
  function bar(p: { x: number; z: number }, h: number, f: number, c: string) {
    const [x, y] = project(p, h);
    ctx.fillStyle = "#18283a";
    ctx.fillRect(x - 17, y, 34, 6);
    ctx.fillStyle = c;
    ctx.fillRect(x - 16, y + 1, f * 32, 4);
  }
  for (const b of Object.values(g.buildings)) {
    dot(pads[b.i], "#fff", 4);
    if (b.hp < g.max(b))
      bar(pads[b.i], b.k >= 6 ? 2 : 4, b.hp / g.max(b), "#8dea54");
  }
  for (const e of g.enemies) {
    dot(e, "#ff4244", 3.6);
    bar(
      e,
      e.type === 6 ? 4 : 2.2,
      e.hp / e.max,
      e.slow > 0 ? "#64eeff" : e.elite ? "#f4acff" : "#ff504d",
    );
  }
  dot(g.p, "#102638", 8);
  dot(g.p, "#53eaff", 6);
  for (const i of sides) {
    const [x, y] = project(road(i, overview ? 21 : 8, 0), 0.7);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = "#fb512b";
    ctx.strokeStyle = "#fff4c3";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-12, -9);
    ctx.lineTo(0, -5);
    ctx.lineTo(12, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (hover >= 0 || selected >= 0) {
    const [x, y] = project(pads[selected >= 0 ? selected : hover], 0.45);
    ctx.strokeStyle = "#fff7a0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, overview ? 19 : 43, overview ? 16 : 31, 0, 0, 7);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.font = "900 18px sans-serif";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#312024";
  for (let j = fx.length - 1; j >= 0; j--) {
    const f = fx[j];
    f.y -= dt * 60;
    f.life -= dt;
    ctx.fillStyle = f.color;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
    if (f.life < 0) fx.splice(j, 1);
  }
}
let last = performance.now(),
  acc = 0,
  autosave = 0;
function frame(now: number) {
  const dt = Math.max(0, Math.min(0.12, (now - last) / 1000));
  last = now;
  const run = !page && !menu && !paused;
  moving = false;
  if (run) {
    const axis = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    const x = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft"),
      z = axis("KeyS", "ArrowDown") - axis("KeyW", "ArrowUp");
    moving = !!(x || z);
    if (moving) hero.rotation.y = Math.atan2(x, z);
    else if (g.enemies.length) {
      const e = g.near(g.p, g.stats()[2])[0];
      if (e) hero.rotation.y = Math.atan2(e.x - g.p.x, e.z - g.p.z);
    }
    acc += dt * speed;
    while (acc >= 1 / 60) {
      const fighting = g.phase === "fight";
      g.step(1 / 60, x, z);
      acc -= 1 / 60;
      if (fighting && g.phase !== "fight") {
        save(g);
        refresh();
        if (g.offers.length) open("draft");
        else if (g.phase === "ready") toast("守卫成功 · 获得金币和科技点");
        else {
          sound(g.phase);
          open(g.phase);
        }
        acc = 0;
        break;
      }
    }
    if (now - autosave > 4000) {
      save(g);
      autosave = now;
    }
  }
  models(g, dt, selected, radius, moving, menu);
  render(g.p, dt, menu);
  paint(dt);
  requestAnimationFrame(frame);
}
home();
requestAnimationFrame(frame);
