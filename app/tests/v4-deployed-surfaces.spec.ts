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
      expect(new URL(page.url()).pathname).toBe(path);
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

test("the directory illustration loads its owned small image when the large image fails", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/directory-art/historical-900.webp", (route) => route.abort("failed"));
  await page.goto("/gyms/chennai/fitness-one-historic");
  const image = page.getByRole("img", { name: "Historic listing illustration" });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => [element.naturalWidth, new URL(element.currentSrc).pathname]))
    .toEqual([360,"/directory-art/historical-360.webp"]);
});
