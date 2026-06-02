import { test, expect } from "@playwright/test";

/**
 * Realtime testleri — çalıştırmak için:
 *   pnpm dev (3004) + operatör app (3002)
 *   TEST_BASE_URL=http://localhost:3004 pnpm exec playwright test
 */
test.describe("6 — Realtime (opsiyonel)", () => {
  test.skip(!process.env.RUN_E2E, "RUN_E2E=1 ile etkinleştirin");

  test("admin dashboard yüklenir", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("body")).toBeVisible();
  });
});
