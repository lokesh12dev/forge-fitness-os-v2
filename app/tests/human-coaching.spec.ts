import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { expect, test, type APIResponse, type BrowserContext, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import SQLite from "better-sqlite3";
import { computeTotpCode } from "../../packages/auth/src/mfa";

const dbUrl = process.env.FORGE_DATABASE_URL;
const password = "test-account-" + randomUUID();

async function retryThrottled(request: () => Promise<APIResponse>) {
  let response = await request();
  for (let retry = 0; response.status() === 429 && retry < 2; retry++) {
    const retryAfter = Number(response.headers()["retry-after"]) || 10;
    await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000 + 500));
    response = await request();
  }
  return response;
}

async function register(context: BrowserContext, label: string) {
  const email = label.toLowerCase() + "-" + randomUUID() + "@example.test";
  const res = await retryThrottled(() => context.request.post("/api/auth/sign-up/email", {
    data: { email, password, name: label },
  }));
  expect(res.ok(), `Sign-up HTTP ${res.status()}`).toBeTruthy();
  const { user } = await res.json();
  return { id: user.id as string, email };
}

async function captureDesign(page: Page, screen: string) {
  if (process.env.FORGE_CAPTURE_DESIGN !== "1") return;
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (const theme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await page.evaluate((mode) => document.documentElement.setAttribute("data-theme", mode), theme);
      await page.screenshot({ path: `../docs/design/${screen}-${width}-${theme}.png`, animations: "disabled" });
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
}

test("human-first flows verify access, coaching, workout planning and gym visits", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  test.skip(process.env.FORGE_E2E_ISOLATED !== "1" || !dbUrl?.startsWith("file:///"),
    "Use an explicitly isolated SQLite database.");
  const db = new SQLite(fileURLToPath(dbUrl!));
  const client = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, colorScheme: "dark" });
  const coach = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, colorScheme: "light" });
  const stranger = await browser.newContext({ baseURL });
  const owner = await browser.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL! } });
  for (const context of [client, coach, stranger, owner]) {
    context.setDefaultTimeout(10_000);
  }
  try {
    const athlete = await register(client, "Athlete");
    const trainer = await register(coach, "Trainer");
    await register(stranger, "Stranger");
    const businessOwner = await register(owner, "Owner");
    db.prepare("INSERT INTO business_accounts (user_id, role) VALUES (?, 'TRAINER'), (?, 'OWNER')")
      .run(trainer.id, businessOwner.id);
    const threadId = randomUUID();
    db.prepare("INSERT INTO coaching_threads (id, client_id, coach_id, created_at) VALUES (?, ?, ?, ?)")
      .run(threadId, athlete.id, trainer.id, Date.now());

    // A client session, even one belonging to a trainer, cannot access the desk.
    expect((await coach.request.get("/business/inbox", { maxRedirects: 0 })).status()).toBe(307);
    expect((await stranger.request.get("/api/chat/" + threadId)).status()).toBe(404);
    const rejected = await coach.request.post("/api/business/auth/login", {
      data: { email: trainer.email, password: "incorrect-password" },
    });
    expect(rejected.status()).toBe(401);
    expect((await client.request.post("/api/business/auth/login", {
      data: { email: athlete.email, password, role: "OWNER" },
    })).status()).toBe(400);

    const trainerPage = await coach.newPage();
    await trainerPage.goto("/business/login");
    await trainerPage.getByLabel("Email").fill(trainer.email);
    await trainerPage.getByLabel("Password").fill(password);
    await trainerPage.getByRole("button", { name: "Sign in" }).click();
    await expect(trainerPage.getByRole("heading", { name: "Inbox" })).toBeVisible();
    await trainerPage.getByRole("link", { name: "Athlete" }).click();
    await expect(trainerPage.getByRole("heading", { name: "Athlete" })).toBeVisible();

    const athletePage = await client.newPage();
    await athletePage.goto("/app/chat");
    await athletePage.getByRole("link", { name: "Trainer" }).click();
    await expect(athletePage.getByRole("heading", { name: "Trainer" })).toBeVisible();
    await client.setOffline(true);
    for (const body of ["First offline message", "Second offline message"]) {
      await athletePage.getByRole("textbox", { name: "Message", exact: true }).fill(body);
      await athletePage.getByRole("button", { name: "Send" }).click();
    }
    await expect(athletePage.getByText("Queued", { exact: true })).toHaveCount(2);
    await client.setOffline(false);
    await expect(trainerPage.getByRole("listitem").filter({ hasText: "First offline message" })).toBeVisible();
    await expect(trainerPage.getByRole("listitem").filter({ hasText: "Second offline message" })).toBeVisible();
    expect(await trainerPage.getByRole("listitem").allTextContents()).toEqual([
      expect.stringContaining("First offline message"),
      expect.stringContaining("Second offline message"),
    ]);
    await trainerPage.getByRole("textbox", { name: "Message", exact: true }).fill("Reply from trainer");
    await trainerPage.getByRole("button", { name: "Send" }).click();
    await expect(athletePage.getByText("Reply from trainer")).toBeVisible({ timeout: 12_000 });
    expect((await new AxeBuilder({ page: athletePage }).analyze()).violations
      .filter(({ impact }) => impact === "critical" || impact === "serious")).toEqual([]);

    const replay = { kind: "send", key: randomUUID(), body: "Only once" };
    const before = await client.request.post("/api/chat/" + threadId, { data: replay });
    const after = await client.request.post("/api/chat/" + threadId, { data: replay });
    expect(await after.json()).toEqual(await before.json());
    expect((await client.request.post("/api/chat/" + threadId, { data: { ...replay, body: "Different" } })).status()).toBe(409);

    await trainerPage.getByText("Meal estimate", { exact: true }).click();
    await trainerPage.getByLabel("Food", { exact: true }).selectOption("dal_tadka");
    await trainerPage.getByLabel("Portion (g)", { exact: true }).fill("75");
    await trainerPage.getByLabel("Meal", { exact: true }).selectOption("lunch");
    await trainerPage.getByRole("button", { name: "Send estimate" }).click();
    await expect(athletePage.getByText("74 kcal", { exact: false })).toBeVisible({ timeout: 12_000 });
    expect(db.prepare("SELECT count(*) AS count FROM nutrition_logs WHERE user_id = ?").get(athlete.id))
      .toEqual({ count: 0 });
    await athletePage.getByRole("button", { name: "Confirm meal" }).click();
    await expect(athletePage.getByText("Logged", { exact: true })).toBeVisible();
    expect(db.prepare("SELECT calories, source FROM nutrition_logs WHERE user_id = ?").all(athlete.id))
      .toEqual([{ calories: 74, source: "coach" }]);

    const ownerLogin = () => owner.request.post("/api/business/auth/login", {
      data: { email: businessOwner.email, password },
    });
    expect((await ownerLogin()).status()).toBe(401);
    const enable = await owner.request.post("/api/auth/two-factor/enable", { data: { password } });
    expect(enable.ok()).toBeTruthy();
    const { totpURI } = await enable.json();
    const secret = new URL(totpURI).searchParams.get("secret")!;
    const code = computeTotpCode(secret);
    expect((await owner.request.post("/api/auth/two-factor/verify-totp", { data: { code } })).ok()).toBeTruthy();
    expect((await ownerLogin()).status()).toBe(403);
    const invalidCode = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
    expect((await owner.request.post("/api/business/auth/login", {
      data: { email: businessOwner.email, password, totpCode: invalidCode },
    })).status()).toBe(401);
    const verified = await owner.request.post("/api/business/auth/login", {
      data: { email: businessOwner.email, password, totpCode: computeTotpCode(secret) },
    });
    expect(verified.ok()).toBeTruthy();
    const ownerPage = await owner.newPage();
    await ownerPage.goto("/business");
    await expect(ownerPage.getByRole("heading", { name: "Gym listings" })).toBeVisible();
    await ownerPage.getByLabel("City URL").fill("hyderabad");
    await ownerPage.getByLabel("Gym URL").fill("test-gym");
    await ownerPage.getByLabel("Name", { exact: true }).fill("Browser Test Gym");
    await ownerPage.getByLabel("Address").fill("Madhapur, Hyderabad");
    await ownerPage.getByLabel("Ambience").fill("Quiet and beginner-friendly");
    await ownerPage.getByLabel("Day pass price").fill("175");
    await ownerPage.getByLabel("Description").fill("Strength training and cardio equipment.");
    await ownerPage.getByLabel("Public staff details").fill("Certified strength coach available.");
    await ownerPage.getByRole("button", { name: "Submit for review" }).click();
    await expect(ownerPage.getByText("Listing submitted for review.")).toBeVisible();
    expect((await client.request.get("/gyms/hyderabad/test-gym")).status()).toBe(404);

    await captureDesign(athletePage, "coaching");
    db.prepare("UPDATE coaching_threads SET revoked_at = ? WHERE id = ?").run(Date.now(), threadId);
    expect((await coach.request.get("/api/chat/" + threadId + "?side=coach")).status()).toBe(404);
    expect((await client.request.get("/api/chat/" + threadId)).status()).toBe(404);

    db.prepare("UPDATE business_accounts SET role = 'ADMIN' WHERE user_id = ?").run(trainer.id);
    expect((await coach.request.get("/business/gym", { maxRedirects: 0 })).status()).toBe(307);
    const adminEnroll = await retryThrottled(() => coach.request.post("/api/auth/two-factor/enable", {
      data: { password }, headers: { origin: baseURL! },
    }));
    expect(adminEnroll.ok()).toBeTruthy();
    const adminSecret = new URL((await adminEnroll.json()).totpURI).searchParams.get("secret")!;
    const adminTotp = () => computeTotpCode(adminSecret);
    const adminSetup = await retryThrottled(() => coach.request.post("/api/auth/two-factor/verify-totp", {
      data: { code: adminTotp() }, headers: { origin: baseURL! },
    }));
    expect(adminSetup.ok()).toBeTruthy();
    const adminLogin = await retryThrottled(() => coach.request.post("/api/business/auth/login", {
      data: { email: trainer.email, password, totpCode: adminTotp() }, headers: { origin: baseURL! },
    }));
    expect(adminLogin.ok()).toBeTruthy();
    await trainerPage.goto("/business/gym");
    await trainerPage.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(trainerPage.getByText("Listing published.")).toBeVisible();
    const dateInIst = new Date(Date.now() + (5.5 * 60 + 30) * 60_000).toISOString().slice(0, 16);
    await ownerPage.getByText("Add visit time", { exact: true }).click();
    await ownerPage.getByLabel("Start date and time").fill(dateInIst);
    await ownerPage.getByLabel("Capacity").fill("1");
    await ownerPage.getByRole("button", { name: "Add", exact: true }).click();
    await expect(ownerPage.getByText("Visit time added.")).toBeVisible();

    await athletePage.goto("/gyms?q=Browser");
    await athletePage.getByRole("link", { name: /Browser Test Gym/ }).click();
    await captureDesign(athletePage, "gym-detail");
    await athletePage.getByRole("button", { name: "Book", exact: true }).click();
    await expect(athletePage.getByText("Visit reserved.")).toBeVisible();
    const calendar = await athletePage.getByRole("link", { name: "Add to calendar" }).getAttribute("href");
    const calendarResponse = await client.request.get(calendar!);
    expect(calendarResponse.headers()["content-type"]).toMatch(/^text\/calendar/);
    expect(await calendarResponse.text()).toContain("SUMMARY:Browser Test Gym day pass");
    expect((await stranger.request.get(calendar!)).status()).toBe(404);
    const otherPage = await stranger.newPage();
    await otherPage.goto("/gyms/hyderabad/test-gym");
    await expect(otherPage.getByText("No visits available.")).toBeVisible();
    await expect(otherPage.getByRole("button", { name: "Book", exact: true })).toHaveCount(0);

    await ownerPage.reload();
    await ownerPage.getByRole("button", { name: "Check in" }).click();
    await expect(ownerPage.getByText("Visitor checked in.")).toBeVisible();
    await athletePage.reload();
    await athletePage.getByText("Write review", { exact: true }).click();
    await athletePage.getByLabel("Review", { exact: true }).fill("The gym was welcoming and quiet.");
    await athletePage.getByRole("button", { name: "Post review" }).click();
    await expect(athletePage.getByText("Review posted.")).toBeVisible();
    await otherPage.reload();
    await expect(otherPage.getByText("The gym was welcoming and quiet.")).toBeVisible();


    await athletePage.goto("/app/train/plan");
    await expect(athletePage.getByRole("link", { name: /^Chat/ })).toBeVisible();
    await captureDesign(athletePage, "train-plan");
    await athletePage.getByLabel("Workout", { exact: true }).selectOption("rt-leg-day");
    await athletePage.getByRole("button", { name: "Save", exact: true }).click();
    await expect(athletePage.getByRole("status").filter({ hasText: "Saved for" })).toBeVisible();
    await athletePage.goto("/app");
    await expect(athletePage.getByRole("heading", { name: "Leg Day" })).toBeVisible();
    await athletePage.getByRole("button", { name: "Start", exact: true }).click();
    await expect(athletePage).toHaveURL(/\/app\/train\/wk_/);
    const [started] = db.prepare("SELECT name FROM workouts WHERE user_id = ? AND status = 'active'")
      .all(athlete.id);
    expect(started).toEqual({ name: "Leg Day" });

  } finally {
    db.close();
    await Promise.allSettled([client.close(), coach.close(), stranger.close(), owner.close()]);
  }
});
