import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const evidence = process.env.FORGE_V4_EVIDENCE;

for (const width of [390,1440]) for (const colorScheme of ["light","dark"] as const) {
  test(`client and business sign-in are distinct at ${width} ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in", exact: true })).toBeVisible();
    for (const [title, name, path] of [["Sign in","client-login","/login"],["Business sign in","business-login","/business/login"]]) {
      await expect(page).toHaveURL((url) => url.pathname === path);
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await expect(page.getByLabel("Email", { exact: true })).toBeVisible();
      await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.filter(({ impact }) => impact === "critical" || impact === "serious")).toEqual([]);
      if (evidence) {
        await mkdir(evidence, { recursive: true });
        await page.screenshot({ path: join(evidence,`${name}-${width}-${colorScheme}.png`), fullPage: true });
      }
      if (name === "client-login") await page.getByRole("link", { name: "Business sign in", exact: true }).click();
    }
    await expect(page.getByText("For trainers, nutritionists, staff, and owners.")).toBeVisible();
    await page.getByRole("link", { name: "Client sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
}

test.describe("responsive image recovery", () => {
  test.use({ deviceScaleFactor: 2 });
  test("the directory illustration loads its owned small image when the large image fails", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    let blocked = false;
    await page.route("**/directory-art/historical-900.webp", (route) => {
      blocked = true;
      return route.abort("failed");
    });
    await page.goto("/gyms/chennai/fitness-one-historic");
    const image = page.getByRole("img", { name: "Historic listing illustration" });
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => ({
      loaded: element.complete && element.naturalWidth > 0,
      image: new URL(element.currentSrc).pathname,
    }))).toEqual({ loaded: true, image: "/directory-art/historical-360.webp" });
    expect(blocked).toBe(true);
  });
});
