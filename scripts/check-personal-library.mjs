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
const entries = [
  ["typography", "character-blur-cycle"],
  ["motion-graphics", "soft-blue-background"],
  ["logo-stings", "logo-focus-cycle"],
  ["transitions", "soft-focus-dissolve"],
  ["transitions", "white-zoom-dissolve"],
];
for (const [category, slug] of entries) {
  await page.goto(`http://localhost:3000/docs/${category}/${slug}`, {
    waitUntil: "networkidle",
    timeout: 120000,
  });
  const seek = page.getByRole("slider", {
    name: `Seek ${slug.replaceAll("-", " ")} preview`,
  });
  await seek.waitFor();
  await seek.press("Space");
  await seek.press("Home");
  await seek.press("Shift+ArrowRight");
  assert.equal(await page.locator("[data-docs-player] img").count(), 0);
  assert.equal(await page.locator("[data-docs-player]").count(), 1);
  await page.screenshot({
    path: `out/personal-library/${slug}-platform.png`,
    fullPage: true,
  });
  const control = slug.includes("dissolve") ? "transitionFrames" : "holdFrames";
  const before = Number(await seek.getAttribute("aria-valuemax"));
  const slider = page.locator(`[data-control="${control}"] [role="slider"]`);
  await slider.focus();
  for (let i = 0; i < 10; i++) await slider.press("ArrowRight");
  await page.waitForTimeout(200);
  const after = Number(await seek.getAttribute("aria-valuemax"));
  assert.ok(after > before, `${slug}: ${control} extends duration`);
  await seek.press("End");
  await page.waitForTimeout(80);
  if (!slug.includes("dissolve")) {
    const hidden = await page
      .locator("[data-docs-player] .aspect-video")
      .evaluate((el) => {
        const role = el.querySelector('[role="img"]');
        if (role) {
          if (role.getAttribute("aria-label") === "Introducing")
            return [...role.querySelectorAll("span")].every(
              (n) => +getComputedStyle(n).opacity === 0,
            );
          return +getComputedStyle(role).opacity === 0;
        }
        const svg = el.querySelector("svg");
        return svg && +getComputedStyle(svg.parentElement).opacity === 0;
      });
    assert.ok(hidden, `${slug}: fully disappeared at the end`);
  }
  console.log(slug, JSON.stringify({ before, after }));
}
for (const category of [
  "typography",
  "motion-graphics",
  "logo-stings",
  "transitions",
]) {
  await page.goto(`http://localhost:3000/docs/${category}`, {
    waitUntil: "networkidle",
  });
  assert.ok((await page.locator("h1").innerText()).length > 0);
  await page.screenshot({
    path: `out/personal-library/category-${category}.png`,
    fullPage: true,
  });
}
const visiblePages = await page
  .locator('aside a[href^="/docs/"]')
  .evaluateAll((ns) => [...new Set(ns.map((n) => n.getAttribute("href")))]);
assert.ok(visiblePages.includes("/docs/transitions/soft-focus-dissolve"));
assert.ok(!visiblePages.some((h) => h.includes("soft-blur-in")));
await page.goto("http://localhost:3000/showcases", {
  waitUntil: "networkidle",
});
assert.ok((await page.locator("body").innerText()).includes("完整视频完成后"));
await page.goto("http://localhost:3000/docs/typography/soft-blur-in", {
  waitUntil: "networkidle",
});
assert.ok(page.url().endsWith("/docs/typography"));
const search = await page.request.get(
  "http://localhost:3000/api/search?query=blur",
);
const hits = await search.json();
assert.ok(
  hits.every((h) =>
    entries.some(([cat, name]) => h.url === `/docs/${cat}/${name}`),
  ),
);
await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://localhost:3000/docs/logo-stings/logo-focus-cycle", {
  waitUntil: "networkidle",
});
assert.ok(
  await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  "no mobile overflow",
);
await page.screenshot({
  path: "out/personal-library/mobile-platform.png",
  fullPage: true,
});
assert.deepEqual(errors, []);
console.log(
  "PASS: original category structure, five previews, complete exits, duration changes, owned-only search/navigation, mobile",
);
await browser.close();
