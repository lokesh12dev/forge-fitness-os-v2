import { defineConfig } from "@playwright/test";

const port = process.env.FORGE_E2E_PORT ?? "3100";
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: origin,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx next start -p ${port} -H 127.0.0.1`,
    url: origin + "/design-system",
    env: {
      ...process.env,
      FORGE_SHOW_DESIGN_SYSTEM: "1",
      BETTER_AUTH_URL: origin,
      NEXT_PUBLIC_APP_URL: origin,
    },
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
