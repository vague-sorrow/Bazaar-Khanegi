import { test as base, expect } from "@playwright/test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
async function chooseDemo(page: import("@playwright/test").Page, id: string) {
  const toggle = page.getByRole("button", { name: /امتحان امکانات/ });
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await page.getByTestId("demo-account-" + id).click();
}
const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".txt": "text/plain",
};
const test = base.extend({
  baseURL: async ({}, use) => {
    const root = path.resolve("out") + path.sep;
    const server = createServer(async (req, res) => {
      try {
        const pathname = decodeURIComponent(
          new URL(req.url!, "http://localhost").pathname,
        );
        const file = path.resolve(
          root,
          "." + pathname + (pathname.endsWith("/") ? "index.html" : ""),
        );
        if (!file.startsWith(root)) throw Error();
        res.setHeader(
          "content-type",
          contentTypes[path.extname(file)] || "application/octet-stream",
        );
        res.end(await readFile(file));
      } catch {
        res.writeHead(404).end();
      }
    });
    // Keep the allocated origin away from Chrome's restricted ports.
    let addr;
    for (let attempt = 0; attempt < 15; attempt++) {
      try {
        await new Promise<void>((resolve, reject) => {
          const error = (e: Error) => {
            server.off("listening", listen);
            reject(e);
          };
          const listen = () => {
            server.off("error", error);
            resolve();
          };
          server.once("error", error);
          server.once("listening", listen);
          server.listen(32000 + Math.floor(Math.random() * 26000), "127.0.0.1");
        });
        addr = server.address();
        break;
      } catch (e) {
        if (!["EADDRINUSE","EACCES"].includes((e as NodeJS.ErrnoException).code || "")) throw e;
      }
    }
    if (!addr || typeof addr === "string") throw Error("No test port");
    try {
      await use("http://127.0.0.1:" + addr.port);
    } finally {
      server.close();
    }
  },
});
test("one local registration and sign-in form preserves the account after reload and hides credentials from quick selection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login/");
  await expect(
    page.getByRole("heading", { name: "ورود و ثبت‌نام", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "ثبت‌نام", exact: true }).click();
  await page.getByLabel("نام نمایشی", { exact: true }).fill("حساب آزمون محلی");
  await page.getByLabel("نام کاربری", { exact: true }).fill("market-test");
  await page.getByLabel("رمز عبور", { exact: true }).fill("test-only-pass");
  await page.getByRole("button", { name: "ساخت حساب", exact: true }).click();
  await expect(page).toHaveURL(/\/account\/$/);
  await expect(
    page.getByRole("heading", { name: "حساب آزمون محلی" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "حساب آزمون محلی" }),
  ).toBeVisible();
  const widths = await page
    .locator(".account-profile-actions > .btn")
    .evaluateAll((items) => items.map((e) => e.getBoundingClientRect().width));
  expect(widths.length).toBe(3);
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
  await expect(
    page.getByRole("link", { name: "راهنما و پشتیبانی" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "خروج", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "انتخاب حساب", exact: true }),
  ).toBeVisible();
  await page.goto("/login/");
  await expect(page.locator(".auth-choices")).not.toContainText(
    "حساب آزمون محلی",
  );
  await page.getByLabel("نام کاربری", { exact: true }).fill("MARKET-TEST");
  await page.getByLabel("رمز عبور", { exact: true }).fill("wrong-pass-123");
  await page.getByRole("button", { name: "ورود به حساب", exact: true }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "نام کاربری یا رمز عبور درست نیست." }),
  ).toBeVisible();
  await page.getByLabel("رمز عبور", { exact: true }).fill("test-only-pass");
  await page.getByRole("button", { name: "ورود به حساب", exact: true }).click();
  await expect(page).toHaveURL(/\/account\/$/);
  await expect(
    page.getByRole("heading", { name: "حساب آزمون محلی" }),
  ).toBeVisible();
});
test("sample login and intent remain available at small widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/login/?intent=publish");
  await expect(page.locator(".auth-page")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(321);
  await chooseDemo(page, "A01");
  await expect(page).toHaveURL(/\/publish\//);
});

test("demo choices are secondary, expandable and free of internal ids", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/login/");
  const form=page.locator(".auth-form-card");
  const toggle=page.getByRole("button",{name:/امتحان امکانات/});
  await expect(form).toBeVisible();
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(page.locator(".auth-choices .account-choice").first()).not.toBeVisible();
  expect((await form.boundingBox())!.y).toBeLessThan((await toggle.boundingBox())!.y);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded","true");
  await expect(page.locator(".auth-choices .account-choice")).toHaveCount(5);
  await expect(page.locator(".auth-choices .account-choice img")).toHaveCount(5);
  await expect(page.getByTestId("demo-account-A03").locator("img")).toHaveAttribute("src","/photos/account-A03.webp");
  await expect(page.locator(".auth-choices")).not.toContainText(/A0[123]|A1[01]/);
  await expect(page.locator(".auth-choices .account-choice").first()).toBeVisible();
  await toggle.click();
  await expect(page.locator(".auth-choices .account-choice").first()).not.toBeVisible();
});
test("invalid local auth fields receive inline accessible feedback",async ({page})=>{
  await page.goto("/login/");
  await page.getByLabel("نام کاربری",{exact:true}).fill("نام");
  await page.getByLabel("رمز عبور",{exact:true}).fill("short");
  await page.getByRole("button",{name:"ورود به حساب",exact:true}).click();
  await expect(page.getByLabel("نام کاربری",{exact:true})).toHaveAttribute("aria-invalid","true");
  await expect(page.locator("#auth-username-error")).toBeVisible();
  await expect(page.getByLabel("نام کاربری",{exact:true})).toBeFocused();
  await page.getByLabel("نام کاربری",{exact:true}).fill("home-maker");
  await page.getByRole("button",{name:"ورود به حساب",exact:true}).click();
  await expect(page.getByLabel("رمز عبور",{exact:true})).toHaveAttribute("aria-invalid","true");
  await expect(page.locator("#auth-password-error")).toBeVisible();
});

test("support request validates fields inline and keeps draft text", async ({page})=>{
  await page.goto("/login/");
  await chooseDemo(page,"A01");
  await expect(page).toHaveURL(/account\/$/);
  await expect(page.getByRole("button",{name:"خروج"})).toBeVisible();
  await page.goto("/support/");
  await page.getByRole("button",{name:"ذخیره درخواست"}).click();
  await expect(page.locator("#support-topic-error")).toBeVisible();
  await expect(page.locator("#support-subject")).toHaveAttribute("aria-invalid","true");
  await expect(page.locator("#support-body")).toHaveAttribute("aria-invalid","true");
  await expect(page.locator("#support-subject-error")).toBeVisible();
  await expect(page.locator("#support-body-error")).toBeVisible();
  await page.locator("#support-subject").fill("عنوان آزمایشی مشکل");
  await expect(page.locator("#support-subject-error")).not.toBeVisible();
  await expect(page.locator("#support-body-error")).toBeVisible();
  await expect(page.locator("#support-subject")).toHaveValue("عنوان آزمایشی مشکل");
});

test("auth notice is compact and password visibility uses keyboard-only focus", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/login/");
  await expect(page.locator(".auth-note")).toHaveText("ورود آزمایشی و محلی؛ اطلاعات شخصی یا رمز واقعی وارد نکنید.");
  await expect(page.locator(".auth-note")).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
  const eye=page.locator(".auth-password-box button");
  await eye.click();
  await expect(page.getByLabel("رمز عبور",{exact:true})).toHaveAttribute("type","text");
  await expect(eye).toHaveCSS("outline-style","none");
  await page.getByLabel("رمز عبور",{exact:true}).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button",{name:"پنهان کردن رمز عبور"})).toBeFocused();
  await expect(page.getByRole("button",{name:"پنهان کردن رمز عبور"})).toHaveCSS("outline-style","solid");
  await expect(page.locator(".auth-submit")).toHaveCSS("justify-content","center");
});