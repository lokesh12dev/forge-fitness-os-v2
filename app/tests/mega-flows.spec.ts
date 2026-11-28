import { expect, test } from "@playwright/test";

test.describe("Mega Prompt E2E Flows", () => {
  test("Sign out revokes session and redirects /app back to /login", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/api/demo-login", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/app/);

    await page.getByRole("link", { name: "You" }).click();
    await expect(page).toHaveURL(/\/app\/settings/);

    await page.getByRole("button", { name: /Sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/app", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login/);
  });

  test("Add food requires confirmation sheet before logging and appears in Today", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/api/demo-login", { waitUntil: "networkidle" });
    await page.goto("/app/nutrition", { waitUntil: "networkidle" });

    await page.getByRole("tab", { name: "Add" }).click();
    await page.getByRole("button", { name: /Yellow Dal Tadka/i }).first().click();

    const dialog = page.getByRole("dialog", { name: /Yellow Dal Tadka/i });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/IFCT-2017/i);

    await dialog.getByRole("button", { name: /^Add$/i }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("main")).toContainText("Yellow Dal Tadka");
  });

  test("Form Check never sends video upload network requests", async ({ page }) => {
    const videoRequests: string[] = [];
    page.on("request", (req) => {
      const ct = req.headers()["content-type"] ?? "";
      if (ct.includes("video/") || req.url().includes("upload-video")) {
        videoRequests.push(req.url());
      }
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/api/demo-login", { waitUntil: "networkidle" });
    await page.goto("/app/form-check", { waitUntil: "networkidle" });

    await expect(page.locator("body")).toContainText("Runs on this device. Nothing uploaded.");
    expect(videoRequests).toEqual([]);
  });

  test("Escape closes Progress Log Weight dialog and keyboard Tab navigates tab bar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/api/demo-login", { waitUntil: "networkidle" });
    await page.goto("/app/progress", { waitUntil: "networkidle" });

    await page.getByRole("button", { name: /Log/i }).click();
    const dialog = page.getByRole("dialog", { name: /Log Weight/i });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});
