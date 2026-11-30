import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import directory from "../../docs/data/directory-source.json";
import demos from "../../docs/data/demo-gyms.json";

const evidence = process.env.FORGE_V4_EVIDENCE;
const representative = "/gyms/chennai/pink-thiruvanmiyur";
const flagship = "/gyms/chennai/perungudi-strength-lab";
const emptyTile = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4/8/wHwAFgAJ/Iv1D4QAAAABJRU5ErkJggg==";

async function save(page: Page, file: string) {
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: join(evidence,file+".png"), fullPage: true, animations: "disabled" });
}

async function imageIntegrity(page: Page) {
  const images = page.locator("main img:not(.leaflet-tile)");
  for (const element of await images.all()) {
    if (!await element.isVisible()) continue;
    await element.scrollIntoViewIfNeeded();
    await expect(element).toHaveAttribute("alt", /.+/);
    await expect.poll(() => element.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  }
}

async function a11y(page: Page) {
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter(({ impact }) => impact === "critical" || impact === "serious")
    .map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
}

test.describe("v4 marketplace", () => {
  test("all 28 real directory details faithfully render their sources and exclude marketplace features", async ({ page }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/png", body: Buffer.from(emptyTile,"base64") }));
    await page.setViewportSize({ width: 390, height: 844 });
    expect(directory).toHaveLength(28);
    for (const record of directory) {
      const response = await page.goto(`/gyms/chennai/${record.slug}`);
      expect(response?.status(), record.id).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(record.name);
      await expect(page.getByText(record.address, { exact: true })).toBeVisible();
      await expect(page.getByText(record.hours.text, { exact: true })).toBeVisible();
      await expect(page.getByText(/as of 30 Nov 2026/).first()).toBeVisible();
      await expect(page.getByText("Not on FORGE yet", { exact: true })).toBeVisible();
      await expect(page.getByText("Illustration", { exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: /book|plans|reviews|staff|ambience/i })).toHaveCount(0);
      await expect(page.getByRole("button", { name: /book|3D/i })).toHaveCount(0);
      await expect(page.getByText("Sponsored", { exact: true })).toHaveCount(0);
      await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
      const claimable = record.listingType !== "equipment_store" && record.status === "directory";
      await expect(page.getByRole("link", { name: "Claim this gym" })).toHaveCount(claimable ? 1 : 0);
      if (record.phone) {
        await expect(page.getByRole("link", { name: "Call", exact: true })).toHaveAttribute("href", "tel:" + record.phone.replace(/[^+\d]/g,""));
      }
      const formatter = new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0});
      for (const price of record.pricing) {
        const row = page.getByRole("term").filter({ hasText: new RegExp(`^${price.label}$`) }).locator("..");
        await expect(row).toContainText(formatter.format(price.inr));
        await expect(row).toContainText(price.source);
        await expect(row).toContainText("as of 30 Nov 2026");
      }
      if (record.locationStatus === "unconfirmed") await expect(page.getByText("Location unconfirmed", { exact: true })).toBeVisible();
      else {
        await expect(page.getByText("Location approximate", { exact: true })).toBeVisible();
        await expect(page.getByRole("link", { name: "OSM directions" })).toHaveAttribute("href", /directions\?to=\d/);
      }
      await imageIntegrity(page);
      await save(page,`directory-${record.id}-390-light`);
    }
    expect(errors).toEqual([]);
  });

  test("directory filtering, pagination, claim links and map controls reach their real destinations", async ({ page }) => {
    await page.goto("/gyms");
    const count = await page.getByRole("status").innerText();
    expect(Number.parseInt(count, 10)).toBeGreaterThanOrEqual(36);
    await page.getByRole("link", { name: "Next", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await page.getByRole("link", { name: "Previous", exact: true }).click();
    await expect(page).toHaveURL(/page=1/);
    await page.getByText("Filters", { exact: true }).click();
    await page.getByRole("combobox", { name: "Locality", exact: true }).selectOption("Sholinganallur");
    await page.getByLabel("Name or locality", { exact: true }).fill("Pink");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("status")).toHaveText("1 result");
    await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/png", body: Buffer.from(emptyTile,"base64") }));
    await page.getByRole("link", { name: "Map", exact: true }).click();
    await expect(page.getByRole("link", { name: /OpenStreetMap contributors/ })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Map ready" })).toBeAttached();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await page.getByRole("button", { name: "Zoom out" }).click();
    await page.getByRole("button", { name: /Pink Fitness/ }).click();
    await expect(page).toHaveURL(/pink-sholinganallur/);
    await page.getByRole("link", { name: "Claim this gym" }).click();
    await expect(page.getByRole("heading", { name: "Claim this gym" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", /login\?next=/);
    await page.goto("/gyms");
    await page.getByRole("link", { name: "Suggest a gym" }).click();
    await expect(page.getByRole("heading", { name: "Suggest a gym" })).toBeVisible();
  });

  test("blocked tiles and denied location preserve a navigable marketplace", async ({ page }) => {
    await page.route("https://tile.openstreetmap.org/**", (route) => route.abort("failed"));
    await page.goto("/gyms?view=map");
    await expect(page.getByText("Map tiles unavailable. Gym links remain available.", { exact: true }).last()).toBeVisible();
    await page.getByRole("button", { name: "Near me" }).click();
    await expect(page.getByText("Showing results near central Chennai.")).toBeVisible();
    await expect(page.getByRole("list", { name: "Gyms", exact: true }).getByRole("link").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /OpenStreetMap contributors/ })).toBeVisible();
  });

  test("all eight demo detail pages serve five owned responsive angles apiece and real plan and staff sections", async ({ page }) => {
    test.setTimeout(100_000);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(demos).toHaveLength(8);
    for (const gym of demos) {
      await page.goto(`/gyms/chennai/${gym.id}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(gym.name);
      await expect(page.getByText("FORGE Demo · Demo data", { exact: true })).toBeVisible();
      for (let index = 0; index < 5; index++) {
        await imageIntegrity(page);
        await expect(page.locator("figure source")).toHaveAttribute("srcset", new RegExp(`/${index + 1}-360\\.webp 360w`));
        await page.getByRole("button", { name: "Next photo" }).click();
      }
      await page.getByRole("button", { name: "Previous photo" }).click();
      await expect(page.locator("figcaption")).toContainText("5 / 5");
      await page.getByRole("link", { name: "Plans", exact: true }).click();
      await expect(page.getByText("₹7,500", { exact: true })).toBeVisible();
      await page.getByRole("link", { name: "Staff", exact: true }).click();
      await expect(page.getByText(gym.staff[0][0], { exact: true })).toBeVisible();
    }
  });

  test("3D opens on demand, supports zones and keyboard, then exposes stills with WebGL off", async ({ page, browser }) => {
    await page.goto(flagship);
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.getByRole("button", { name: "3D", exact: true }).click();
    const tour = page.getByRole("region", { name: "Gym 3D viewer" });
    await expect(tour.locator("canvas")).toBeVisible({ timeout: 18_000 });
    for (const name of ["Free weights","Cardio","Machines","Functional turf","Reception","Mobility"]) {
      await page.getByRole("button", { name, exact: true }).click();
      await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
    }
    await tour.press("ArrowLeft");
    await tour.press("+");
    await page.getByRole("button", { name: "Reset view" }).click();
    await save(page,"demo-tour");
    await page.getByRole("button", { name: "Photos", exact: true }).click();
    await expect(page.locator("canvas")).toHaveCount(0);

    const noWebgl = await browser.newContext({ storageState: await page.context().storageState() });
    try {
      await noWebgl.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
          value: function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
            if (type.startsWith("webgl")) return null;
            return Reflect.apply(original,this,[type,...args]);
          },
        });
      });
      const offlineTour = await noWebgl.newPage();
      await offlineTour.goto(new URL(flagship,page.url()).href);
      await offlineTour.getByRole("button", { name: "3D", exact: true }).click();
      await expect(offlineTour.getByRole("status").filter({ hasText: "3D unavailable" })).toBeVisible();
      await imageIntegrity(offlineTour);
      await expect(offlineTour.locator("canvas")).toHaveCount(0);
    } finally {
      await noWebgl.close();
    }
  });

  for (const width of [390,1440]) for (const colorScheme of ["light","dark"] as const) {
    test(`marketplace design smoke at ${width} ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/png", body: Buffer.from(emptyTile,"base64") }));
      for (const [path,label] of [["/gyms","search"],[representative,"directory"],[flagship,"demo"]] as const) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await imageIntegrity(page);
        await a11y(page);
        await save(page,`${label}-${width}-${colorScheme}`);
      }
    });
  }
});
