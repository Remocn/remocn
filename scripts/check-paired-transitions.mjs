import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

await mkdir("out/personal-library", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH,
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
for (const slug of [
  "paired-focus-push",
  "paired-focus-pull",
  "paired-rotate-zoom",
]) {
  const response = await page.goto(
    `http://localhost:3000/docs/transitions/${slug}`,
    { waitUntil: "networkidle" },
  );
  assert.equal(response.status(), 200);
  const seek = page.getByRole("slider", {
    name: `Seek ${slug.replaceAll("-", " ")} preview`,
  });
  await seek.waitFor();
  await seek.press("Space");
  await seek.press("Home");
  await seek.press("Shift+ArrowRight");
  await page.waitForTimeout(100);
  assert.equal(await page.locator("[data-docs-player] img").count(), 0);
  const before = +(await seek.getAttribute("aria-valuemax"));
  if (slug !== "paired-focus-pull") {
    const control = page.locator(
      '[data-control="transitionFrames"] [role="slider"]',
    );
    await control.focus();
    for (let i = 0; i < 3; i++) await control.press("ArrowRight");
    await page.waitForTimeout(100);
    assert.ok(+(await seek.getAttribute("aria-valuemax")) > before);
  }
  await seek.press("Home");
  await seek.press("Shift+ArrowRight");
  await page.waitForTimeout(100);
  if (slug === "paired-rotate-zoom") {
    assert.equal(await page.locator('[data-control="angle"]').count(), 1);
    assert.equal(await page.locator('[data-control="anchorX"]').count(), 1);
    const transforms = await page
      .locator("[data-docs-player]")
      .evaluate((el) =>
        [...el.querySelectorAll("div")]
          .map((n) => n.style.transform)
          .filter((x) => x.includes("rotate(")),
      );
    assert.ok(
      transforms.some((x) => !x.includes("rotate(0deg)")),
      JSON.stringify(transforms),
    );
  }
  await page.screenshot({
    path: `out/personal-library/${slug}.png`,
    fullPage: true,
  });
  console.log("PASS", slug);
}
await page.goto("http://localhost:3000/docs/transitions", {
  waitUntil: "networkidle",
});
for (const slug of [
  "paired-focus-push",
  "paired-rotate-zoom",
  "paired-focus-pull",
])
  assert.ok(
    (await page.locator(`a[href="/docs/transitions/${slug}"]`).count()) > 0,
  );
await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://localhost:3000/docs/transitions/paired-rotate-zoom", {
  waitUntil: "networkidle",
});
assert.ok(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
);
assert.deepEqual(errors, []);
console.log(
  "PASS: transition gallery, controls, rotation, pure code previews and mobile",
);
await browser.close();
