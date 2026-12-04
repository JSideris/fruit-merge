import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({
  base: "/FruitMerge/",
  preview: { host: "127.0.0.1", port: 0 },
});
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 720 },
      hasTouch: mobile,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.addInitScript(() => {
      window.notes = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (...args) {
        window.notes++;
        return start.apply(this, args);
      };
    });
    await page.goto(
      "http://127.0.0.1:" + server.httpServer.address().port + "/FruitMerge/",
    );
    const box = await page.locator("canvas").boundingBox();
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      ),
    );
    const x = box.x + box.width * 0.24,
      y = box.y + 200;
    if (mobile) await page.touchscreen.tap(x, y);
    else {
      await page.mouse.move(x, y);
      await page.keyboard.press("Space");
    }
    await page.waitForFunction(
      () => document.querySelector("#score").value === "3",
    );
    await page.waitForFunction(() => window.notes >= 3);
    await page.click("#help");
    await page.click("#continue");
    await page.click("#audio");
    await page.click("#pause");
    await page.click("#restart");
    assert.equal(await page.locator("#score").innerText(), "0");
    await page.reload();
    await page.waitForSelector("canvas");
    assert.equal(await page.locator("#best").innerText(), "3");
    assert.equal(
      await page.locator("#audio").getAttribute("aria-pressed"),
      "false",
    );
    assert.deepEqual(errors, []);
    console.log(mobile ? "Touch passed" : "Keyboard passed");
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
