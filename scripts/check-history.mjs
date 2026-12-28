import { chromium, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const results = [];
try {
  for (const mobile of [true, false]) {
    for (let i = 0; i < 10; i++) {
      const page = await browser.newPage({
        baseURL: "http://127.0.0.1:52481/",
        viewport: { width: mobile ? 390 : 1440, height: 820 },
      });
      page.setDefaultTimeout(5000);
      const cdp = await page.context().newCDPSession(page);
      const cpu = i % 2 ? 3 : 1;
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
      for (const warm of [false, true]) {
        const r = { mobile, i, cpu, warm, events: [] };
        results.push(r);
        try {
          await page.goto(
            mobile
              ? "/browse/?category=art&leaf=art.stationery&gift=1"
              : "/browse/?sort=desc",
          );
          await page.evaluate(() => {
            window.events = [];
            function record(event) {
              window.events.push({
                event,
                t: performance.now(),
                url: location.pathname + location.search,
                key: window.navigation?.currentEntry?.key,
                from: history.state?.fromMarket,
                card: history.state?.marketReturn?.id,
                focus: document.activeElement.id,
                y: scrollY,
              });
            }
            for (const name of ["click", "popstate"])
              addEventListener(name, () => record(name), true);
            window.navigation?.addEventListener("currententrychange", () =>
              record("entry"),
            );
          });
          const card = mobile
            ? page.locator("#card-L21")
            : page.locator("article > a:first-child").nth(22);
          if (mobile) {
            for (const [name, count] of [
              ["سفارشی", 2],
              ["قابل شخصی‌سازی", 1],
            ]) {
              await page
                .getByRole("button", { name: "فیلترها", exact: true })
                .click();
              const panel = page.getByRole("dialog");
              await panel.getByLabel(name, { exact: true }).check();
              await panel.getByText("نمایش نتایج").click();
              await expect(page.locator("article")).toHaveCount(count);
            }
            await expect(page).toHaveURL(/personal=1/);
          }
          await card.scrollIntoViewIfNeeded();
          await card.focus();
          r.start = await page.evaluate(() => ({
            url: location.search,
            id: document.activeElement.id,
            y: scrollY,
            chips: document.querySelectorAll(".chip").length,
            count: document.querySelectorAll("article").length,
          }));
          await page.keyboard.press("Enter");
          await expect(page.locator(".detail")).toBeVisible();
          if (mobile) await page.goBack();
          else await page.getByRole("button", { name: /بازگشت/ }).click();
          await expect(card).toBeFocused({ timeout: 2000 });
          await expect
            .poll(() => page.evaluate(() => scrollY), { timeout: 1500 })
            .toBe(r.start.y);
          r.end = await page.evaluate(() => ({
            url: location.search,
            id: document.activeElement.id,
            y: scrollY,
            chips: document.querySelectorAll(".chip").length,
            count: document.querySelectorAll("article").length,
          }));
          expect(r.end).toEqual(r.start);
          r.ok = true;
        } catch (e) {
          r.error = e.message.slice(0, 300);
        }
        r.events = await page.evaluate(() => window.events);
        writeFileSync(
          "Research/polish/history.json",
          JSON.stringify(results, null, 2),
        );
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
console.log(results.length, results.filter((x) => !x.ok).length);
if (results.some((x) => !x.ok)) process.exitCode = 1;
