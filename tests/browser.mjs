import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { port: 4174, host: "127.0.0.1", strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || "/usr/bin/chromium",
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  p.setDefaultTimeout(45000);
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  await p.goto("http://127.0.0.1:4174");
  const click = (a) => p.locator('[data-a="' + a + '"]').click();
  const snap = async (n) => {
    if (process.env.SCREEN_DIR)
      await p.screenshot({ path: process.env.SCREEN_DIR + "/" + n + ".jpg" });
  };
  await p.waitForSelector(".home");
  await snap("title-final");
  await click("new");
  await p.keyboard.down("d");
  await p.waitForTimeout(1200);
  await p.keyboard.up("d");
  await click("build");
  await click("dir0");
  await click("buy0");
  await click("tech");
  await click("close");
  await click("speed");
  await click("speed");
  await click("go");
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("Infinitas-v1")));
  const g = await state();
  const built = Object.values(g.buildings);
  assert.equal(built.length, 1);
  assert.ok([0, 4].includes(built[0].i));
  assert.equal(built[0].k, 0);
  assert.equal(g.gold, 270);
  assert.ok(g.p.x > 0);
  await p.waitForFunction(
    () => document.querySelectorAll(".stat")[3].innerText.trim() !== "270",
    null,
    { timeout: 150000 },
  );
  await click("pause");
  await snap("combat-final");
  await click("settings");
  await click("save");
  const saved = await state();
  assert.ok(saved.gold > 270);
  await p.reload();
  await click("continue");
  assert.equal((await state()).buildings[built[0].i].k, 0);
  assert.deepEqual(errors, []);
  console.log("Browser smoke passed:", saved.phase, saved.gold, saved.w);
} finally {
  await browser?.close();
  await server.close();
}
