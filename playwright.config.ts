import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  use: { channel: "chrome" },
  reporter: "list",
  workers: 2,
});
