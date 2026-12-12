const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 860, height: 570 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.GAME_URL || "http://localhost:5173");
    await p.click("#next");
    assert.equal(await p.innerText("#world"), "Coral Bay");
    await p.click("#play");
    await p.waitForFunction(
      () => document.querySelector("#score").textContent === "1",
    );
    await p.keyboard.press("ArrowUp");
    await p.keyboard.press("Space");
    assert.equal(await p.innerText("#message"), "Paused");
    await p.click("#play");
    await p.waitForFunction(
      () => document.querySelector("#message").textContent === "Game Over",
    );
    await p.click("#play");
    assert.equal(await p.innerText("#score"), "0");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.reload();
    await p.waitForFunction(
      () => document.querySelector("#world").textContent === "Palm Cove",
    );
    assert.ok(Number(await p.innerText("#best")) >= 1);
    assert.deepEqual(errors, []);
    console.log("Game smoke test passed");
  } finally {
    await b.close();
  }
})();
