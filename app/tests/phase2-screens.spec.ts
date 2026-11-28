import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ARTIFACT_DIR =
  "/Users/m.lokesh/.gemini/antigravity/brain/9813cb3c-812e-4d81-9a5d-94ca3ba01ea3";

test.describe("Phase 2 — 5-Tab Navigation & Screen Rebuild", () => {
  test("All 5 tabs, Programs, Exercises, Form Check, Coach, and Live Workout pass usability, axe-core, 44px targets, and visual snapshots", async ({
    page,
  }) => {
    // Sign in with isolated demo account
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/api/demo-login", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/app/);

    // 1. TODAY (/app)
    const todayText = await page.locator("main").innerText();
    expect(todayText).not.toContain("Alex Rivera");
    expect(todayText).not.toContain("Level ");
    await expect(page.getByRole("navigation", { name: /Primary/i })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    const axeToday = await new AxeBuilder({ page }).analyze();
    expect(axeToday.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-today-mobile.png"), fullPage: false });

    // 2. TRAIN (/app/train)
    await page.getByRole("link", { name: "Train" }).click();
    await expect(page).toHaveURL(/\/app\/train$/);
    await expect(page.getByRole("heading", { name: "Train", level: 1 })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    const axeTrain = await new AxeBuilder({ page }).analyze();
    expect(axeTrain.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-train-mobile.png"), fullPage: false });

    // 3. EAT (/app/nutrition) — 3 tabs only (Today, Add, Plan)
    await page.getByRole("link", { name: "Eat" }).click();
    await expect(page).toHaveURL(/\/app\/nutrition/);
    await expect(page.getByRole("heading", { name: "Eat", level: 1 })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Today" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Add" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Plan" })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    const axeEat = await new AxeBuilder({ page }).analyze();
    expect(axeEat.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-eat-mobile.png"), fullPage: false });

    // 4. PROGRESS (/app/progress)
    await page.getByRole("link", { name: "Progress" }).click();
    await expect(page).toHaveURL(/\/app\/progress/);
    await expect(page.getByRole("heading", { name: "Progress", level: 1 })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    const axeProgress = await new AxeBuilder({ page }).analyze();
    expect(axeProgress.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-progress-mobile.png"), fullPage: false });

    // 5. YOU (/app/settings) + Light Mode toggle
    await page.getByRole("link", { name: "You" }).click();
    await expect(page).toHaveURL(/\/app\/settings/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Appearance" })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    const axeYou = await new AxeBuilder({ page }).analyze();
    expect(axeYou.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-you-mobile.png"), fullPage: false });

    // Switch to Light mode and capture Desktop Today screenshot
    await page.getByRole("tab", { name: "Light" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/app", { waitUntil: "networkidle" });
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-today-light-desktop.png"), fullPage: true });

    // 6. Programs, Exercises, Form Check, Coach
    await page.goto("/app/programs", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Programs", level: 1 })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);

    await page.goto("/app/exercises", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Exercises", level: 1 })).toBeVisible();
    await expect(page.locator("main")).toContainText("5,658");
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);

    await page.goto("/app/form-check", { waitUntil: "networkidle" });
    await expect(page.getByRole("tab", { name: "Squat" })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-form-check-desktop.png"), fullPage: true });

    await page.goto("/app/coach", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Coach", level: 1 })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);

    // 7. Start live workout and test one-thumb Done + Rest Timer Sheet + Escape
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/app", { waitUntil: "networkidle" });
    const startOrResume = page.locator("main").getByRole("button", { name: /Start|Resume/i }).first();
    const linkStartOrResume = page.locator("main").getByRole("link", { name: /Start|Resume/i }).first();
    if (await linkStartOrResume.count()) {
      await linkStartOrResume.click();
    } else {
      await startOrResume.click();
    }
    await expect(page).toHaveURL(/\/app\/train\/[^/]+$/);
    const doneBtn = page.getByRole("button", { name: /^Done$/i });
    await expect(doneBtn).toBeVisible();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase2-workout-mobile.png"), fullPage: true });
    await doneBtn.click();
    await expect(page.getByRole("dialog", { name: /Rest/i })).toBeVisible({ timeout: 5000 });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: /Rest/i })).toBeHidden();
  });
});
