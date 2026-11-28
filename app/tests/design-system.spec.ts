import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ARTIFACT_DIR =
  "/Users/m.lokesh/.gemini/antigravity/brain/9813cb3c-812e-4d81-9a5d-94ca3ba01ea3";

test.describe("Design System & Auth Verification", () => {
  test("Design System renders Light, Dark, 200% zoom, 44px targets, Escape dialogs, and passes axe-core at 390x844 and 1440x900", async ({
    page,
  }) => {
    // 1. Mobile 390x844 — Light Mode
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/design-system", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { name: "Design System", level: 1 })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);

    // Check interactive tap target sizes inside <main>
    const smallTargets = await page.evaluate(() => {
      const bad: string[] = [];
      document.querySelectorAll("main button, main a").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && (rect.height < 44 || rect.width < 44)) {
          bad.push(`${el.tagName}:${(el.textContent || "").trim()} (${Math.round(rect.width)}x${Math.round(rect.height)})`);
        }
      });
      return bad;
    });
    expect(smallTargets).toEqual([]);

    const axeLightMobile = await new AxeBuilder({ page }).analyze();
    expect(axeLightMobile.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "design-system-light-mobile.png"),
      fullPage: true,
    });

    // 2. Switch to Dark OLED (390x844)
    await page.getByRole("tab", { name: "Dark OLED" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.waitForTimeout(300);
    const axeDarkMobile = await new AxeBuilder({ page }).analyze();
    expect(axeDarkMobile.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "design-system-dark-mobile.png"),
      fullPage: true,
    });

    // 3. Test Sheet & Escape Focus Trap on Mobile
    const openSheetBtn = page.getByRole("button", { name: "Open Sheet" });
    await openSheetBtn.focus();
    await openSheetBtn.click();
    await expect(page.getByRole("dialog", { name: "Rest Timer" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Rest Timer" })).toBeHidden();

    // 4. Test Large Text / Narrow 320px No Horizontal Overflow
    await page.getByRole("switch", { name: /Enable large text/i }).click();
    await page.setViewportSize({ width: 320, height: 640 });
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    await page.getByRole("switch", { name: /Enable large text/i }).click();

    // 5. Desktop 1440x900 — Dark & Light Snapshots + Axe
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(250);
    const axeDarkDesktop = await new AxeBuilder({ page }).analyze();
    expect(axeDarkDesktop.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "design-system-dark-desktop.png"),
      fullPage: true,
    });

    await page.getByRole("tab", { name: "Light" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.waitForTimeout(300);
    const axeLightDesktop = await new AxeBuilder({ page }).analyze();
    expect(axeLightDesktop.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "design-system-light-desktop.png"),
      fullPage: true,
    });
  });

  test("Unauthenticated /app redirects to /login and isolated demo login never leaks Alex Rivera", async ({
    page,
  }) => {
    await page.goto("/app", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/api/demo-login", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/app/);
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("Alex Rivera");
  });
});
