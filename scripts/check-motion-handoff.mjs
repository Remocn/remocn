import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME_PATH,
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
for (const [category, slug] of [
  ["typography", "character-blur-cycle"],
  ["logo-stings", "logo-focus-cycle"],
  ["motion-graphics", "soft-blue-background"],
]) {
  const prefix = slug.replaceAll("-", "_");
  await page.goto(
    `http://localhost:3000/docs/${category}/${slug}?${prefix}_entranceOwner=transition&${prefix}_exitOwner=transition`,
    { waitUntil: "networkidle" },
  );
  const seek = page.getByRole("slider", {
    name: `Seek ${slug.replaceAll("-", " ")} preview`,
  });
  await seek.press("Space");
  await seek.press("Home");
  const contract = page.getByRole("region", { name: "首尾衔接信息" });
  await contract.waitFor();
  assert.equal(
    await contract.getByText("外部 Transition", { exact: true }).count(),
    2,
  );
  for (const position of ["Home", "End"]) {
    await seek.press(position);
    await page.waitForTimeout(100);
    const visible = await page
      .locator("[data-docs-player] .aspect-video")
      .evaluate((el) => {
        const role = el.querySelector('[role="img"]');
        if (role?.getAttribute("aria-label") === "Introducing")
          return [...role.querySelectorAll("span")].every(
            (n) =>
              getComputedStyle(n).display !== "none" &&
              +getComputedStyle(n).opacity === 1,
          );
        if (role) return +getComputedStyle(role).opacity === 1;
        const svg = el.querySelector("svg");
        return svg && +getComputedStyle(svg.parentElement).opacity === 1;
      });
    assert.ok(
      visible,
      `${slug} ${position}: external transition owns visibility`,
    );
  }
  if (slug === "soft-blue-background") {
    await seek.press("Home");
    await seek.press("Shift+ArrowRight");
    assert.equal(
      await page.locator("[data-docs-player] svg [stroke]").count(),
      0,
    );
    await page
      .locator("[data-docs-player] .aspect-video")
      .screenshot({ path: "out/personal-library/soft-blue-liquid-glass.png" });
  }
  console.log("PASS", slug, "independent external ownership");
}
assert.deepEqual(errors, []);
await browser.close();
