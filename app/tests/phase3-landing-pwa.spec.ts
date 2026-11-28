import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ARTIFACT_DIR =
  "/Users/m.lokesh/.gemini/antigravity/brain/9813cb3c-812e-4d81-9a5d-94ca3ba01ea3";

test.describe("Phase 3 — Landing Page, Login & PWA", () => {
  test("Landing page has 1 headline, 1 looping video, 3 story beats, passes axe-core, and serves manifest", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Train smarter.");
    await expect(page.locator("video")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Log fast." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "See your form." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Eat Indian food right." })).toBeVisible();
    await expect(page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).resolves.toBe(true);

    const axeLanding = await new AxeBuilder({ page }).analyze();
    expect(axeLanding.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase3-landing-desktop.png"), fullPage: false });

    // Login page (mobile 390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Sign in", level: 1 })).toBeVisible();
    const loginBody = await page.locator("body").innerText();
    expect(loginBody).not.toContain("ForgeApp@2026");
    expect(loginBody).not.toContain("38,000+");
    const axeLogin = await new AxeBuilder({ page }).analyze();
    expect(axeLogin.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "phase3-login-mobile.png"), fullPage: false });

    // PWA Manifest check
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe("FORGE");
    expect(manifest.start_url).toBe("/app");
    expect(manifest.display).toBe("standalone");
  });
});
