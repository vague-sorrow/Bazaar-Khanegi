import { test as base, expect } from "@playwright/test";
import { createServer } from "node:http";
import path from "node:path";
import { readFile } from "node:fs/promises";
const mime: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".txt": "text/plain",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".png": "image/png",
  ".ico": "image/x-icon",
};
async function chooseDemo(page: import("@playwright/test").Page, id: string) {
  const toggle = page.getByRole("button", { name: /امتحان امکانات/ });
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await page.getByTestId("demo-account-" + id).click();
}
const test = base.extend({
  baseURL: async ({}, use) => {
    const root = path.resolve("out") + path.sep;
    const server = createServer(async (req, res) => {
      try {
        const name = decodeURIComponent(
          new URL(req.url!, "http://localhost").pathname,
        );
        const file = path.resolve(
          root,
          "." + name + (name.endsWith("/") ? "index.html" : ""),
        );
        if (!file.startsWith(root)) throw Error();
        const bytes = await readFile(file);
        res.setHeader(
          "content-type",
          mime[path.extname(file)] || "application/octet-stream",
        );
        res.end(bytes);
      } catch {
        console.log("missing", req.url);
        res.writeHead(404).end();
      }
    });
    // Select a high local port; Windows may otherwise allocate Chrome-blocked
    // low ports (e.g. 1719 or 6697). Retry only actual address collisions.
    let addr;
    for (let attempt = 0; attempt < 20; attempt++) {
      const port = 30000 + Math.floor(Math.random() * 30000);
      try {
        await new Promise<void>((resolve, reject) => {
          function failed(error: Error) {
            server.off("listening", bound);
            reject(error);
          }
          function bound() {
            server.off("error", failed);
            resolve();
          }
          server.once("error", failed);
          server.once("listening", bound);
          server.listen(port, "127.0.0.1");
        });
        addr = server.address();
        break;
      } catch (error) {
        if (!["EADDRINUSE","EACCES"].includes((error as NodeJS.ErrnoException).code || "")) throw error;
      }
    }
    if (!addr || typeof addr === "string")
      throw Error("No free high test port");
    try {
      await use("http://127.0.0.1:" + addr.port);
    } finally {
      server.close();
    }
  },
});

test("home discovery opens the complete catalog", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.locator(".categories a:not([aria-hidden=true])"),
  ).toHaveCount(9);
  await page.getByRole("link", { name: "کشف محصولات" }).click();
  await expect(page.locator("article")).toHaveCount(71);
});
test("DEMO-01 and 02 entry, owner check and private saved products", async ({
  page,
  context,
}) => {
  await page.goto("/listing/?id=L05");
  await page.getByRole("button", { name: "ذخیره آگهی" }).first().click();
  await expect(
    page.getByRole("button", { name: "حذف از ذخیره‌ها" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await chooseDemo(page, "A01");
  await expect(page.getByLabel("مقدار")).toBeVisible();
  await page.reload();
  await page.getByRole("link", { name: "ذخیره‌ها" }).click();
  await expect(page.locator("article")).toHaveCount(1);
  const second = await context.newPage();
  await second.goto("/saved/");
  await expect(second.getByText("هنوز محصولی ذخیره نکرده‌اید")).toBeVisible();
  await page.goto("/login/?intent=request&id=L05");
  await chooseDemo(page, "A02");
  await expect(page.locator("#L05")).toBeVisible();
  await page.goto("/listing/?id=L21");
  await expect(
    page.getByRole("button", { name: "گفت‌وگو با سازنده" }),
  ).toBeVisible();
  await page.goto("/saved/");
  await expect(page.getByText("هنوز محصولی ذخیره نکرده‌اید")).toBeVisible();
  await page.goto("/account/");
  await page.getByRole("button", { name: "خروج" }).click();
  await page.reload();
  await expect(page.getByRole("link", { name: "انتخاب حساب" })).toBeVisible();
});
test("mobile panel, DEMO-03, keyboard and back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto("/browse/?category=art&leaf=art.stationery&gift=1");
  await expect(page.locator("article")).toHaveCount(3);
  const open = page.getByRole("button", { name: "فیلترها", exact: true });
  await open.click();
  const dialog = page.getByRole("dialog");
  await dialog.locator('details[data-filter-group="supply"] > summary').click();
  await dialog.getByLabel("سفارشی", { exact: true }).check();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await expect(page.locator("article")).toHaveCount(3);
  await open.click();
  await dialog.locator('details[data-filter-group="supply"] > summary').click();
  await dialog.getByLabel("سفارشی", { exact: true }).check();
  await dialog.getByText("نمایش نتایج").click();
  await expect(page.locator("article")).toHaveCount(2);
  await open.click();
  await dialog.getByLabel("قابل شخصی‌سازی").check();
  await dialog.getByText("نمایش نتایج").click();
  await expect(page.locator("article")).toHaveCount(1);
  await expect
    .poll(() => new URL(page.url()).searchParams.get("personal"))
    .toBe("1");
  await page.locator("#card-L21").click();
  await expect(
    page.getByRole("heading", { name: "دفتر نام‌دار" }),
  ).toBeVisible();
  // A visible React tree can precede the browser history commit. Wait for the actual detail URL before testing Back.
  await expect(page).toHaveURL(/\/listing\/\?id=L21$/);
  await page.goBack();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("personal"))
    .toBe("1");
  await expect(page.locator("#card-L21")).toBeFocused();
  await expect(page.locator("article")).toHaveCount(1);
});
test("restore scroll and focus after returning from detail", async ({
  page,
}) => {
  await page.goto("/browse/?sort=desc");
  const card = page.locator("article > a:first-child").nth(22);
  await card.scrollIntoViewIfNeeded();
  await card.focus();
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press("Enter");
  await expect(page.locator(".detail")).toBeVisible();
  await page.getByRole("button", { name: /بازگشت/ }).click();
  await expect(card).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
});
test("blocked startup requires explicit temporary mode", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw Error("blocked");
      },
    }),
  );
  await page.goto("/");
  await page.getByText("ادامه در حالت موقت").click();
  await expect(page.getByText(/حالت موقت ·/)).toBeVisible();
  await page.locator(".save").first().click();
  await page.getByRole("link", { name: "ذخیره‌ها" }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.reload();
  await expect(page.getByText("ادامه در حالت موقت")).toBeVisible();
});
test("unknown, unavailable, invalid intent, A03", async ({ page }) => {
  await page.goto("/listing/?id=bad");
  await expect(page.getByText("آگهی پیدا نشد")).toBeVisible();
  await page.goto("/maker/?id=M09");
  await page.locator("#card-L36").click();
  await expect(page.getByText(/متوقف شده/)).toBeVisible();
  await expect(page.getByText("درخواست سفارش")).toHaveCount(0);
  await page.goto("/login/?intent=https://example.com");
  await expect(page.getByText(/مقصد معتبر نیست/)).toBeVisible();
  await page.goto("/login/");
  await chooseDemo(page, "A03");
  await expect(page.getByText("هنوز آگهی ندارید")).toBeVisible();
});
for (const width of [320, 390, 768, 1024, 1440]) {
  test("public and account widths " + width, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "/",
      "/browse/",
      "/listing/?id=L05",
      "/maker/?id=M01",
      "/login/",
      "/saved/",
      "/account/",
    ]) {
      await page.goto(route);
      await expect(page.locator("h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      if (route === "/")
        await page.screenshot({ path: info.outputPath("home.png") });
      for (const size of ["100%", "200%"]) {
        await page.evaluate(
          (s) => (document.documentElement.style.fontSize = s),
          size,
        );
        expect
          .soft(
            await page.evaluate(() => document.documentElement.scrollWidth),
            route + size,
          )
          .toBeLessThanOrEqual(width);
      }
    }
    expect(errors).toEqual([]);
  });
}
test("same-account tabs refresh, different sessions stay independent", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("/login/");
    await chooseDemo(tab, "A01");
    await expect(tab.getByRole("button", { name: "خروج" })).toBeVisible();
  }
  await other.goto("/saved/");
  await expect(other.getByText("هنوز محصولی ذخیره نکرده‌اید")).toBeVisible();
  await page.goto("/listing/?id=L21");
  await page.locator(".detail .save").click();
  await expect(other.locator("#card-L21")).toBeVisible();
  await page.goto("/login/");
  await chooseDemo(page, "A03");
  await expect(page.getByText("هنوز آگهی ندارید")).toBeVisible();
  await other.reload();
  await expect(other.locator("#card-L21")).toBeVisible();
  await page.goto("/saved/");
  await expect(page.getByText("هنوز محصولی ذخیره نکرده‌اید")).toBeVisible();
});
test("invalid range, compatible filters, clear and no results", async ({
  page,
}) => {
  await page.goto("/browse/?category=textile&size=EU+38&city=اصفهان&sort=asc");
  await expect(page.locator("#card-L11")).toBeVisible();
  const sidebar = page.locator(".sidebar");
  await sidebar.locator('details[data-filter-group="price"] > summary').click();
  await sidebar.getByLabel("حداقل مبلغ").fill("۵۰۰");
  await sidebar.getByLabel("حداکثر مبلغ").fill("۱۰۰");
  await sidebar.getByText("نمایش نتایج").click();
  await expect(sidebar.getByRole("alert").first()).toBeFocused();
  await expect(page.locator("#card-L11")).toBeVisible();
  await sidebar.getByLabel("حداکثر مبلغ").fill("");
  await sidebar.getByRole("button", { name: /انتخاب دسته/ }).click();
  await sidebar.getByRole("option", { name: "گل، گیاه و تراریوم" }).click();
  await sidebar.getByText("نمایش نتایج").click();
  await expect(
    page.getByText("برای این جست‌وجو محصولی پیدا نشد"),
  ).toBeVisible();
  expect(page.url()).not.toContain("size=");
  expect(page.url()).toContain("city=");
  await page.getByText("پاک‌کردن فیلترها").click();
  await expect(page.locator("article")).toHaveCount(71);
  await expect(page).toHaveURL(/sort=asc$/);
});
test("keyboard gallery, login cancel and forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.goto("/listing/?id=L21");
  const zoom = page.getByRole("button", { name: "بزرگ‌نمایی عکس" });
  await zoom.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(zoom).toBeFocused();
  const intent = page.getByRole("link", { name: "گفت‌وگو با سازنده" });
  await intent.click();
  await page.getByRole("button", { name: "بازگشت" }).click();
  await expect(intent).toBeFocused();
});
test("failed login merge keeps both collections and retries in the same flow", async ({
  page,
}) => {
  await page.goto("/listing/?id=L05");
  await page.locator(".detail .save").click();
  await expect(page.locator(".detail .save")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let calls = 0;
    IDBObjectStore.prototype.put = function (...args) {
      if (++calls === 2) {
        IDBObjectStore.prototype.put = put;
        throw new DOMException("quota", "QuotaExceededError");
      }
      return put.apply(this, args);
    };
  });
  await chooseDemo(page, "A01");
  await expect(page.getByText(/ورود ناتمام/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "تلاش دوباره" }).click();
  await expect(page).toHaveURL(/request\/\?listing=L05$/);
  await page.goto("/listing/?id=L05");
  await expect(page.locator(".detail .save")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("button", { name: "درخواست سفارش" }),
  ).toBeVisible();
});
test("deleted record is not reseeded or disclosed and can be unsaved", async ({
  page,
}) => {
  await page.goto("/listing/?id=L05");
  await page.locator(".detail .save").click();
  await expect(page.locator(".detail .save")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  // Inject the future deletion state without implementing publishing or deletion.
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("marketplace");
        request.onsuccess = () => {
          const db = request.result,
            tx = db.transaction("market", "readwrite"),
            store = tx.objectStore("market"),
            read = store.get(1);
          read.onsuccess = () => {
            const d = read.result;
            d.listings = d.listings.filter(
              (l: { id: string }) => l.id !== "L05",
            );
            d.deleted.push({
              id: "L05",
              makerId: "M02",
              version: 2,
              status: "deleted",
              deletedAt: new Date().toISOString(),
            });
            store.put(d, 1);
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
  );
  await page.reload();
  await expect(page.getByText("آگهی حذف شده است")).toBeVisible();
  await expect(page.getByText("شیرینی گردویی")).toHaveCount(0);
  await page.goto("/saved/");
  await page.getByRole("button", { name: "حذف از ذخیره‌ها" }).click();
  await expect(page.getByText("هنوز محصولی ذخیره نکرده‌اید")).toBeVisible();
});
test("guest publish, restore step, cover, preview, first publication and edit", async ({
  page,
}) => {
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A03");
  await expect(page).toHaveURL(/publish\/$/);
  await chooseListingLeaf(page, "textile.bag");
  await page
    .locator("#photos")
    .setInputFiles(["public/photos/0-sm.webp", "public/photos/1-sm.webp"]);
  await page.getByRole("button", { name: "کاور کردن عکس ۲" }).press("Enter");
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await page.locator("#title").fill("کیف دست‌دوز");
  await expect(
    page.getByText("پیش‌نویس ذخیره شد", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("#title")).toHaveValue("کیف دست‌دوز");
  for (const [id, value] of Object.entries({
    description: "دسته چرمی",
    material: "کتان",
    amount: "۱۲۰۰۰",
  }))
    await page.locator("#" + id).fill(value);
  await chooseListingCity(page, "قم");
  await page.locator("#post").check();
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await page.locator("#name").fill("کارگاه من");
  await page.locator("#makerCity").fill("رشت");
  await expect(page.locator("article img")).toHaveJSProperty("complete", true);
  await page.getByRole("button", { name: "انتشار آگهی", exact: true }).click();
  await page.getByRole("link", { name: "مشاهده آگهی" }).click();
  await expect(page.locator("h1")).toHaveText("کیف دست‌دوز");
  await expect(page.locator(".zoom img")).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", { name: "مدیریت آگهی" }).click();
  await page.getByRole("link", { name: "ویرایش", exact: true }).click();
  await expect(page).toHaveURL(/edit\/?\?id=/);
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await expect(page.locator("#title")).toHaveValue("کیف دست‌دوز");
});
test("profile link and private edit login, management, pause and delete", async ({
  page,
}) => {
  const missing: string[] = [];
  page.on("response", (r) => {
    if (r.status() === 404) missing.push(r.url());
  });
  await page.goto("/edit/?id=L05");
  await page.getByRole("link", { name: "انتخاب حساب" }).click();
  await chooseDemo(page, "A01");
  await expect(page.getByText(/در دسترس شما نیست/)).toBeVisible();
  await page.goto("/login/");
  await chooseDemo(page, "A02");
  await page.getByRole("link", { name: "ویرایش پروفایل" }).click();
  await page.locator("#name").fill("نام تازه");
  await page.locator("#makerCity").fill("ساری");
  await page.getByRole("button", { name: "ذخیره تغییرات" }).click();
  await expect(page.getByText("تغییرات ثبت شد")).toBeVisible();
  await page.reload();
  await expect(page.locator("#name")).toHaveValue("نام تازه");
  await page.goto("/mine/");
  const entry = page.locator("#L05");
  await entry.getByText("توقف عرضه").click();
  await expect(entry.getByText("فعال‌سازی مجدد")).toBeVisible();
  await entry.getByRole("link", { name: "ویرایش" }).click();
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await page.locator("#title").fill("نام آگهی جدید");
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await page.getByRole("button", { name: "اعمال ویرایش" }).click();
  await expect(page).toHaveURL(/listing\/\?id=L05$/);
  await expect(page.locator("h1")).toHaveText("نام آگهی جدید");
  await expect(
    page.locator(".detail").getByText("ناموجود", { exact: true }),
  ).toBeVisible();
  await page.goto("/mine/");
  page.once("dialog", (d) => d.dismiss());
  await entry.getByText("حذف آگهی").click();
  await expect(entry).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await entry.getByText("حذف آگهی").click();
  await expect(entry).toHaveCount(0);
  await page.goto("/listing/?id=L05");
  await expect(page.locator("h1")).toHaveText("آگهی حذف شده است");
  expect(missing).toEqual([]);
});
test("two edit tabs keep the second input and stop stale saves", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  for (const p of [page, other]) {
    await p.goto("/login/?intent=edit&id=L05");
    await chooseDemo(p, "A02");
    await expect(p).toHaveURL(/edit\/\?id=L05$/);
    if (p === page)
      await p.getByRole("button", { name: "ادامه", exact: true }).click();
    await expect(p.locator("#title")).toHaveValue("شیرینی گردویی");
    await expect(
      p.getByText("پیش‌نویس ذخیره شد", { exact: true }),
    ).toBeVisible();
  }
  await page.locator("#title").fill("نسخه اول");
  await other.locator("#title").fill("نسخه دوم");
  await expect(other.getByText(/ذخیره متوقف شد/)).toBeVisible();
  await expect(other.locator("#title")).toHaveValue("نسخه دوم");
  await page.reload();
  await expect(page.locator("#title")).toHaveValue("نسخه اول");
});
test("image errors keep valid files, keyboard cover removal, six cap and category confirmation", async ({
  page,
}) => {
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A03");
  await chooseListingLeaf(page, "textile.clothing");
  const good = await readFile("public/photos/1-sm.webp");
  await page.locator("#photos").setInputFiles([
    { name: "bad.png", mimeType: "image/png", buffer: Buffer.from("bad") },
    { name: "ok.webp", mimeType: "image/webp", buffer: good },
  ]);
  await expect(page.getByText(/bad.png/)).toBeVisible();
  await page
    .locator("#photos")
    .setInputFiles(
      Array.from({ length: 6 }, (_, i) => "public/photos/" + i + "-sm.webp"),
    );
  await expect(page.getByText(/حداکثر ۶ عکس/)).toBeVisible();
  await expect(page.locator(".photoGrid img")).toHaveCount(6);
  await page.getByRole("button", { name: "کاور کردن عکس ۳" }).press("Enter");
  await page
    .getByRole("button", { name: "حذف عکس ۱", exact: true })
    .press("Enter");
  await expect(page.locator(".photoGrid img")).toHaveCount(5);
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await page.locator("#size").fill("EU 38");
  await page.locator("#material").fill("کتان");
  await page.getByRole("button", { name: "قبلی" }).click();
  page.once("dialog", (d) => d.dismiss());
  await chooseListingLeaf(page, "textile.bag");
  await expect(page.locator("#leaf")).toHaveAttribute("data-value", "textile.clothing");
  page.once("dialog", (d) => d.accept());
  await chooseListingLeaf(page, "textile.bag");
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await expect(page.locator("#size")).toHaveCount(0);
  await expect(page.locator("#material")).toHaveValue("کتان");
});
test("unknown edit result locks resubmit, recovers unseen receipt after refresh", async ({
  page,
}) => {
  await page.goto("/login/?intent=edit&id=L05");
  await chooseDemo(page, "A02");
  for (let i = 0; i < 2; i++)
    await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await expect(
    page.getByText("پیش‌نویس ذخیره شد", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const result = put.apply(this, args);
      if (this.name === "market") {
        IDBObjectStore.prototype.put = put;
        const tx = IDBDatabase.prototype.transaction;
        IDBDatabase.prototype.transaction = function (...args) {
          if (args[1] === "readonly") throw new DOMException("read failure");
          return tx.apply(this, args);
        };
      }
      return result;
    };
  });
  await page.getByRole("button", { name: "اعمال ویرایش" }).click();
  await expect(page.getByText(/نتیجه هنوز مشخص نیست/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "اعمال ویرایش" }),
  ).toBeDisabled();
  await page.reload();
  await expect(page.getByRole("link", { name: "مشاهده آگهی" })).toHaveAttribute(
    "href",
    "/listing/?id=L05",
  );
});
test("phase three routes fit five widths", async ({ page }, info) => {
  await page.goto("/login/");
  await chooseDemo(page, "A02");
  await expect(page.getByRole("button", { name: "خروج" })).toBeVisible();
  for (const route of [
    "/mine/",
    "/account/profile/",
    "/publish/",
    "/edit/?id=L05",
  ]) {
    await page.goto(route);
    await expect(page.locator(".work h1")).toBeVisible();
    if (route.startsWith("/edit"))
      await page.getByRole("button", { name: "ادامه", exact: true }).click();
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      for (const size of ["100%", "200%"]) {
        await page.evaluate(
          (s) => (document.documentElement.style.fontSize = s),
          size,
        );
        expect
          .soft(
            await page.evaluate(() => document.documentElement.scrollWidth),
            route + width + size,
          )
          .toBeLessThanOrEqual(width);
        if (width === 390 && size === "100%")
          await page.screenshot({
            path: info.outputPath(route.split("/")[1] + ".png"),
          });
      }
    }
  }
});
test("consumed draft stays readable in other tab without resurrection", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("/login/?intent=edit&id=L05");
    await chooseDemo(tab, "A02");
    if (tab === page)
      await tab.getByRole("button", { name: "ادامه", exact: true }).click();
    await expect(tab.locator("#title")).toHaveValue("شیرینی گردویی");
    await expect(
      tab.getByText("پیش‌نویس ذخیره شد", { exact: true }),
    ).toBeVisible();
  }
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await page.getByRole("button", { name: "اعمال ویرایش" }).click();
  await expect(page).toHaveURL(/listing\/\?id=L05$/);
  await expect(other.locator("#title")).toHaveValue("شیرینی گردویی");
  await expect(other.getByText(/پیش‌نویس دیگر وجود ندارد/)).toBeVisible();
  await page.goto("/mine/");
  await expect(page.getByRole("link", { name: "ادامه پیش‌نویس" })).toHaveCount(
    0,
  );
});
test("failed intent and failed publication keep the same edit, retry once after reload", async ({
  page,
}) => {
  await page.goto("/login/?intent=edit&id=L05");
  await chooseDemo(page, "A02");
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await page.locator("#title").fill("ویرایش پس از خطا");
  await page.getByRole("button", { name: "ادامه", exact: true }).click();
  await expect(
    page.getByText("پیش‌نویس ذخیره شد", { exact: true }),
  ).toBeVisible();
  for (const store of ["operations", "market"]) {
    await page.evaluate((name) => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === name) {
          IDBObjectStore.prototype.put = put;
          throw new DOMException("quota", "QuotaExceededError");
        }
        return put.apply(this, args);
      };
    }, store);
    await page.getByRole("button", { name: "اعمال ویرایش" }).click();
    await expect(page.getByText(/عکس‌ها را کم‌حجم‌تر/)).toBeVisible();
    await expect(page.locator("article h3")).toHaveText("ویرایش پس از خطا");
    await expect(page.getByText(/اقدام ناتمام/)).toHaveCount(
      store === "operations" ? 0 : 1,
    );
  }
  await page.reload();
  await expect(
    page.getByRole("button", { name: "اعمال ویرایش" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "تلاش دوباره" }).click();
  await page.getByRole("link", { name: "مشاهده آگهی" }).click();
  await expect(page.locator("h1")).toHaveText("ویرایش پس از خطا");
});
test("browser decodes 16MP at 5 MiB, rejects larger inputs individually and persists the converted cover", async ({
  page,
}) => {
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A03");
  await page.locator("#photos").evaluate(async (el) => {
    const canvas = document.createElement("canvas");
    const transfer = new DataTransfer();
    for (const [name, width, bytes] of [
      ["limit.png", 4000, 5242880],
      ["over.png", 4000, 5242881],
      ["pixels.png", 4001, 0],
      ["small.jpg", 80, 0],
    ] as const) {
      canvas.width = width;
      canvas.height = width === 80 ? 60 : 4000;
      const type = name.endsWith("jpg") ? "image/jpeg" : "image/png";
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b!), type),
      );
      transfer.items.add(
        new File([blob, new Uint8Array(Math.max(0, bytes - blob.size))], name, {
          type,
        }),
      );
    }
    canvas.width = canvas.height = 0;
    const input = el as HTMLInputElement;
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(page.getByText(/over.png.*حجم/)).toBeVisible();
  await expect(page.getByText(/pixels.png.*پیکسل/)).toBeVisible();
  await expect(
    page.getByText("پیش‌نویس ذخیره شد", { exact: true }),
  ).toBeVisible();
  await page.reload();
  const images = page.locator(".photoGrid img");
  await expect(images).toHaveCount(2);
  await expect(images.first()).toHaveJSProperty("naturalWidth", 1600);
  await expect(images.last()).toHaveJSProperty("naturalWidth", 80);
  await page.getByRole("button", { name: "کاور کردن عکس ۲" }).press("Enter");
  await expect(
    page.getByText("پیش‌نویس ذخیره شد", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(images.first()).toHaveJSProperty("naturalWidth", 80);
});
test("account switch hides draft and login restores only its authorized owner", async ({
  page,
}) => {
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A03");
  await chooseListingLeaf(page, "toy.knit");
  await expect(
    page.getByText("پیش‌نویس ذخیره شد", { exact: true }),
  ).toBeVisible();
  const url = page.url();
  await page.goto("/login/");
  await chooseDemo(page, "A02");
  await expect(page.getByRole("button", { name: "خروج" })).toBeVisible();
  await page.goto(url);
  await expect(page.getByText(/در دسترس شما نیست/)).toBeVisible();
  await expect(page.locator("#leaf")).toHaveCount(0);
  await page.goto("/account/");
  await page.getByRole("button", { name: "خروج" }).click();
  await expect(page.getByRole("link", { name: "انتخاب حساب" })).toBeVisible();
  await page.goto(url);
  await page.getByRole("link", { name: "انتخاب حساب" }).click();
  await chooseDemo(page, "A03");
  await expect(page).toHaveURL(url);
  await expect(page.locator("#leaf")).toHaveAttribute("data-value", "toy.knit");
});

test("DEMO-01 request, coordination, acceptance, outsider and responsive history", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/listing/?id=L05");
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await chooseDemo(page, "A01");
  await page.getByLabel("مقدار").fill("۲");
  await page.screenshot({
    path: info.outputPath("request.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "مرور درخواست" }).click();
  await expect(page.getByText(/۵۶۰٬۰۰۰/)).toBeVisible();
  await page.getByRole("button", { name: "ثبت درخواست سفارش" }).click();
  await expect(page.getByText("در انتظار بررسی")).toBeVisible();
  const url = page.url();
  await page.getByLabel("متن پیام").fill("پیش‌نویس خصوصی");
  await page.getByText("تغییر حساب").click();
  await chooseDemo(page, "A02");
  await expect(page.getByLabel("متن پیام")).toHaveValue("");
  const ask = page.getByRole("button", { name: "هماهنگی بیشتر" });
  await ask.click();
  await expect(
    page.getByLabel("پیام مرتبط با درخواست", { exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(ask).toBeFocused();
  await ask.click();
  await page
    .getByLabel("پیام مرتبط با درخواست", { exact: true })
    .fill("فردا مناسب است؟");
  await page.getByRole("dialog").getByText("ارسال").click();
  await expect(
    page.getByText("در حال هماهنگی", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "پذیرش درخواست" }).click();
  await page.getByRole("dialog").getByText("تأیید").click();
  await expect(page.getByText("پذیرفته‌شده", { exact: true })).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("فردا مناسب است؟", { exact: true }),
  ).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: info.outputPath("chat-" + width + ".png"),
        fullPage: true,
      });
  }
  await page.getByText("تغییر حساب").click();
  await chooseDemo(page, "A03");
  await expect(page.getByText("هنوز گفت‌وگویی ندارید.")).toBeVisible();
  await page.goto(url);
  await expect(page.getByText("هنوز گفت‌وگویی ندارید.")).toBeVisible();
  await expect(page.getByText(/گردویی|فردا مناسب/)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("DEMO-02 gift and custom discovery, editable message, request, inbox and reply", async ({
  page,
}) => {
  await page.goto(
    "/browse/?category=art&leaf=art.stationery&gift=1&supply=custom",
  );
  await expect(page.locator("article")).toHaveCount(2);
  await page.locator("#card-L21").click();
  await page.getByRole("link", { name: "گفت‌وگو با سازنده" }).click();
  await chooseDemo(page, "A02");
  await page.getByText("زمان تحویل چقدره؟").click();
  await page.getByLabel("متن پیام").fill("جلد آبی دارید؟");
  await page.getByRole("button", { name: "ارسال", exact: true }).click();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await page.getByLabel("مقدار").fill("۲");
  await page.getByLabel(/شخصی‌سازی/).fill("نام روی جلد نسترن");
  await page.getByLabel(/تاریخ مطلوب/).fill("۱۴۰۰/۰۱/۰۱");
  await expect(page.getByText(/تاریخ معتبر/)).toBeVisible();
  await page.getByLabel(/تاریخ مطلوب/).fill("۱۴۱۰/۰۲/۰۳");
  await page.reload();
  await expect(page.getByLabel("مقدار")).toHaveValue("۲");
  await page.getByText("مرور درخواست").click();
  await expect(page.getByText(/حداقل برآورد.*۲۴۰٬۰۰۰/)).toBeVisible();
  await page.getByText("ثبت درخواست سفارش").click();
  await expect(page.locator(".bubble")).toHaveCount(2);
  await page.goto("/requests/?view=sent");
  await page.locator(".threadRow").click();
  await expect(page.locator(".order")).toBeFocused();
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A01");
  await expect(page.locator(".threadRow")).toHaveCount(1);
  await expect(page.locator(".threadRow")).toContainText("۲ خوانده‌نشده");
  await page.locator(".threadRow").click();
  await expect(page.getByText("۱۴۱۰/۰۲/۰۳")).toBeVisible();
  // The expanded request card can place the preceding message offscreen.
  // Scroll to actually read it rather than treating unseen events as read.
  await page.locator(".bubble").first().scrollIntoViewIfNeeded();
  await expect(page.locator(".desktop .counter")).toHaveCount(0);
  await page.getByLabel("متن پیام").fill("بله، آبی داریم.");
  await page.getByRole("button", { name: "ارسال", exact: true }).click();
  await expect(page.locator(".bubble")).toHaveCount(3);
  await page.getByText("تغییر حساب").click();
  await chooseDemo(page, "A02");
  await expect(
    page.locator(".timeline").getByText("بله، آبی داریم."),
  ).toBeVisible();
  await expect(page.getByText("در انتظار بررسی")).toBeVisible();
});

test("DEMO-04 ceramic vase first publication persists 73 listings and 19 makers", async ({
  page,
}) => {
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A03");
  await chooseListingLeaf(page, "decor.ceramic");
  await page.locator("#photos").setInputFiles("public/photos/4-sm.webp");
  const next = page.getByRole("button", { name: "ادامه", exact: true });
  await next.click();
  for (const [id, value] of Object.entries({
    title: "گلدان سفالی",
    description: "گلدان کوچک لعاب‌دار",
    material: "سفال",
    height: "۱۵",
    width: "۱۰",
    amount: "۸۰۰۰۰",
  }))
    await page.locator("#" + id).fill(value);
  await chooseListingCity(page, "قم");
  await page.locator("#post").check();
  await next.click();
  await page.locator("#name").fill("خانه سفال");
  await page.locator("#makerCity").fill("قم");
  await page.getByRole("button", { name: "انتشار آگهی", exact: true }).click();
  await page.getByRole("link", { name: "مشاهده آگهی" }).click();
  await expect(page.locator("h1")).toHaveText("گلدان سفالی");
  await page.reload();
  await expect(page.locator(".detail")).toContainText("خانه سفال");
  expect(
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const req = indexedDB.open("marketplace");
          req.onsuccess = () => {
            const db = req.result,
              r = db.transaction("market").objectStore("market").get(1);
            r.onsuccess = () => {
              resolve([r.result.listings.length, r.result.makers.length]);
              db.close();
            };
          };
        }),
    ),
  ).toEqual([73, 19]);
});
test("two tabs: stale cancellation, paused listing, rejection, deletion and private history", async ({
  page,
  context,
}) => {
  await page.goto("/login/?intent=request&id=L05");
  await chooseDemo(page, "A01");
  await page.getByLabel("مقدار").fill("2");
  await page.getByText("مرور درخواست").click();
  await page.getByText("ثبت درخواست سفارش").click();
  await page.getByRole("button", { name: "لغو درخواست" }).click();
  const seller = await context.newPage();
  await seller.goto("/login/?intent=mine");
  await chooseDemo(seller, "A02");
  const row = seller.locator("#L05");
  await expect(row.getByText("حذف آگهی")).toHaveCount(0);
  await row.getByText("توقف عرضه").click();
  await expect(row.getByText("فعال‌سازی مجدد")).toBeVisible();
  await row.getByText("بررسی درخواست‌های باز").click();
  await seller.locator(".threadRow").click();
  await seller.getByText("هماهنگی بیشتر").click();
  await seller
    .getByLabel("پیام مرتبط با درخواست", { exact: true })
    .fill("زمان دیگری؟");
  await seller.getByRole("dialog").getByText("ارسال").click();
  await expect(page.getByRole("dialog")).toContainText("وضعیت تغییر کرده");
  await page.keyboard.press("Escape");
  await expect(
    page.locator(".timeline").getByText("زمان دیگری؟"),
  ).toBeVisible();
  await seller.getByText("رد درخواست", { exact: true }).click();
  await seller.getByLabel("توضیح رد").fill("پایان عرضه");
  await seller.getByRole("dialog").getByText("تأیید").click();
  await expect(page.locator(".timeline").getByText("پایان عرضه")).toBeVisible();
  await seller.goto("/mine/");
  seller.once("dialog", (d) => d.accept());
  await row.getByText("حذف آگهی").click();
  await expect(page.getByText(/آگهی حذف شده است/)).toBeVisible();
  await page.reload();
  await expect(page.locator(".order")).toContainText("۵۶۰٬۰۰۰");
  await expect(page.locator(".order")).toContainText("ردشده");
  await expect(page.getByText("درخواست جدید")).toHaveCount(0);
  await page.getByLabel("متن پیام").fill("ممنون");
  await page.getByRole("button", { name: "ارسال", exact: true }).click();
  await expect(page.locator(".timeline").getByText("ممنون")).toBeVisible();
});

test("offscreen, hidden and unfocused events remain unread until visible, failed view retries", async ({
  page,
  context,
}) => {
  await page.goto("/login/?intent=chat&id=L05");
  await chooseDemo(page, "A01");
  const send = async (text: string) => {
    await page.getByLabel("متن پیام").fill(text);
    await page.getByRole("button", { name: "ارسال", exact: true }).click();
    await expect(page.getByLabel("متن پیام")).toHaveValue("");
  };
  await send("سلام");
  await expect(page.locator(".bubble")).toHaveCount(1);
  const viewer = await context.newPage();
  await viewer.setViewportSize({ width: 390, height: 650 });
  await viewer.goto("/login/?intent=inbox");
  await chooseDemo(viewer, "A02");
  await expect(viewer.locator(".threadRow")).toContainText("۱ خوانده‌نشده");
  await viewer.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
  });
  await viewer.locator(".threadRow").click();
  await expect(viewer.locator(".bubble")).toHaveCount(1);
  const badge = viewer.locator(".mobile .counter");
  await expect(badge).toHaveText("۱");
  await viewer.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    Object.defineProperty(document, "hasFocus", {
      configurable: true,
      value: () => false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await send("آبی ".repeat(500));
  await expect(badge).toHaveText("۲");
  await viewer.evaluate(() => {
    Object.defineProperty(document, "hasFocus", {
      configurable: true,
      value: () => true,
    });
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === "views") {
        document.body.dataset.failed = "yes";
        throw Error("fail");
      }
      return add.apply(this, args);
    };
    window.dispatchEvent(new Event("focus"));
  });
  await expect(viewer.locator("body")).toHaveAttribute("data-failed", "yes");
  await expect(badge).toHaveText("۲");
  await viewer.reload();
  await viewer.bringToFront();
  await expect(viewer.locator(".bubble")).toHaveCount(2);
  await viewer.evaluate(() => scrollTo(0, 0));
  await expect(badge).toHaveCount(0);
  await send("خارج از دید");
  await expect(badge).toHaveText("۱");
  await viewer.bringToFront();
  await viewer.locator(".bubble").last().scrollIntoViewIfNeeded();
  await expect(badge).toHaveCount(0);
});
test("unknown request result resumes the original card after reload", async ({
  page,
}) => {
  await page.goto("/login/?intent=request&id=L05");
  await chooseDemo(page, "A01");
  await page.getByLabel("مقدار").fill("2");
  await page.getByText("مرور درخواست").click();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      const result = put.apply(this, args);
      if (this.name === "cards") {
        const tx = IDBDatabase.prototype.transaction;
        IDBDatabase.prototype.transaction = function (...args) {
          if (args[1] === "readonly") throw new DOMException("read failure");
          return tx.apply(this, args);
        };
      }
      return result;
    };
  });
  await page.getByText("ثبت درخواست سفارش").click();
  await expect(page.getByText(/نتیجه هنوز مشخص نیست/)).toBeVisible();
  await expect(page.getByText("ثبت درخواست سفارش")).toBeDisabled();
  await page.reload();
  await expect(page.locator(".order")).toHaveCount(1);
  await page.goto("/requests/");
  await expect(page.locator(".threadRow")).toHaveCount(1);
});

test("mobile navigation identifies current inbox, requests and account", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A01");
  const active = page.locator('.mobile [aria-current="page"]');
  await expect(active).toHaveAttribute("href", "/inbox/");
  await expect(active).toHaveCount(1);
  await page.goto("/requests/?view=sent");
  await expect(active).toHaveAttribute("href", "/inbox/");
  await page.goto("/account/profile/");
  await expect(active).toHaveAttribute("href", "/account/");
  await expect(active).toHaveCount(1);
});

test("city picker searches, stages, cancels and applies the supply city", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/browse/?gift=1&sort=asc");
  const trigger = page.getByRole("button", { name: /انتخاب شهر عرضه/ });
  await expect(trigger).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "انتخاب شهر" });
  const search = dialog.getByRole("searchbox", { name: "جست‌وجوی شهر" });
  await expect(search).toBeFocused();
  await search.fill("تهر");
  await expect(
    dialog.getByRole("checkbox", { name: "تهران", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("checkbox", { name: "اصفهان", exact: true }),
  ).toHaveCount(0);
  await search.fill("شهر ناموجود");
  await expect(dialog.getByText("شهری پیدا نشد")).toBeVisible();
  await search.fill("تهر");
  await dialog.getByRole("checkbox", { name: "تهران", exact: true }).check();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(new URL(page.url()).searchParams.has("city")).toBe(false);
  await trigger.click();
  await dialog
    .getByRole("button", { name: "استان تهران", exact: true })
    .click();
  await dialog.getByRole("checkbox", { name: "تهران", exact: true }).check();
  await dialog.getByRole("button", { name: "تأیید شهر" }).click();
  await expect(trigger).toContainText("تهران");
  await expect
    .poll(() => new URL(page.url()).searchParams.get("city"))
    .toBe("تهران");
  expect(new URL(page.url()).searchParams.get("gift")).toBe("1");
  expect(new URL(page.url()).searchParams.get("sort")).toBe("asc");
  await trigger.click();
  await dialog.getByRole("checkbox", { name: "همه ایران" }).check();
  await dialog.getByRole("button", { name: "تأیید شهر" }).click();
  await expect(trigger).toContainText("همه ایران");
  await expect
    .poll(() => new URL(page.url()).searchParams.has("city"))
    .toBe(false);
});

test("mobile local products opens the centered city picker and focus follows the search capsule", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const input = page.getByRole("textbox", { name: "جست‌وجوی محصولات" });
  await input.focus();
  await expect(input).toHaveCSS("outline-style", "none");
  await expect(page.locator(".toolbar .search")).toHaveCSS(
    "outline-style",
    "solid",
  );
  await page.getByRole("link", { name: "محصولات محلی" }).click();
  const dialog = page.getByRole("dialog", { name: "انتخاب شهر" });
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - 160)).toBeLessThan(3);
  expect(box.width).toBeLessThanOrEqual(320);
  expect(box.height).toBeLessThanOrEqual(700);
  await dialog.getByRole("button", { name: "انصراف" }).click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(() => new URL(page.url()).searchParams.has("panel"))
    .toBe(false);
});

test("province picker offers all provinces, scrolls internally and accepts cities without listings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: /انتخاب شهر عرضه/ });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "انتخاب شهر" });
  await expect(dialog.getByRole("button", { name: /^استان / })).toHaveCount(31);
  const list = dialog.locator(".city-options");
  const footer = dialog.locator(".city-footer");
  const last = dialog.getByRole("button", { name: /^استان / }).last();
  const before = (await footer.boundingBox())!;
  await last.scrollIntoViewIfNeeded();
  expect(await list.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  expect(await dialog.evaluate((e) => e.scrollTop)).toBe(0);
  const after = (await footer.boundingBox())!;
  expect(after.y).toBe(before.y);
  const lastBox = (await last.boundingBox())!,
    listBox = (await list.boundingBox())!;
  expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(
    listBox.y + listBox.height + 1,
  );
  await dialog.getByRole("searchbox").fill("سردشت");
  expect(
    await dialog.getByRole("checkbox", { name: /سردشت/ }).count(),
  ).toBeGreaterThanOrEqual(4);
  await dialog.getByRole("searchbox").fill("بیرجند");
  await dialog.getByRole("checkbox", { name: "بیرجند", exact: true }).check();
  await dialog.getByRole("button", { name: "تأیید شهر" }).click();
  await expect(trigger).toContainText("بیرجند");
  await expect
    .poll(() => new URL(page.url()).searchParams.get("city"))
    .toBe("بیرجند");
  await expect(
    page.getByText("برای این جست‌وجو محصولی پیدا نشد"),
  ).toBeVisible();
});

test("product cards preserve image geometry and show one clear fulfillment label", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const card = page
    .locator("article")
    .filter({ has: page.locator("#card-L05") })
    .first();
  await expect(card.locator("img").first()).toHaveCSS("aspect-ratio", "1 / 1");
  await expect(card.locator("img").first()).toHaveCSS("object-fit", "contain");
  const coverLink=card.locator("a").first();
  await coverLink.hover();
  await expect(coverLink).toHaveCSS("outline-style", "none");
  await coverLink.focus();
  await expect(coverLink).toHaveCSS("outline-style", "none");
  await expect(coverLink.locator("h3")).toHaveCSS("text-decoration-line", "none");
  await expect(coverLink.locator("img")).toHaveCSS("outline-style", "solid");
  await expect(card.locator(".card-price")).toContainText("۲۸۰٬۰۰۰");
  await expect(card.locator(".card-price")).not.toContainText("ثابت");
  await expect(card.locator(".terms")).toHaveText("آماده تحویل");
  await expect(card.locator(".card-maker")).toContainText("تهران");
});

test("maker-led home cards pair a real maker with an actual listing and reveal all makers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const section = page.locator(".maker-discovery");
  await expect(section.locator(".maker-spot")).toHaveCount(3);
  await expect(section.locator(".spot-avatar[src]")).toHaveCount(3);
  const all = section.getByRole("link", { name: "همه سازنده‌ها" });
  await all.click();
  await expect(page).toHaveURL(/\/makers\//);
  await expect(page.locator(".maker-spot")).toHaveCount(18);
  const m = page.locator(".maker-spot").filter({hasText:"نخ و نقش"});
  await expect(m.locator(".spot-photo img")).toHaveCount(3);
  await expect(m.locator(".spot-photo img").first()).toHaveAttribute("src", /photos/);
  await expect(m).toContainText("اصفهان");
  await expect(m).toContainText("دوخت و گلدوزی");
  await page.getByRole("link", { name: "دیدن فروشگاه نخ و نقش" }).click();
  await expect(page.getByRole("heading", { name: "نخ و نقش" })).toBeVisible();
  await expect(page.locator(".products article")).toHaveCount(4);
});

test("polish: mobile filters keep actions in view and expose removable chips", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/browse/?gift=1&sort=asc");
  const open = page.getByRole("button", { name: "فیلترها", exact: true });
  await open.click();
  const panel = page.getByRole("dialog", { name: "فیلترها" });
  await expect(panel.getByText("نمایش نتایج")).toBeInViewport({ ratio: 1 });
  await expect(panel).toHaveCSS("animation-name", "none");
  await panel.getByRole("checkbox").last().focus();
  await expect(panel.getByText("بستن", { exact: true })).toBeInViewport({
    ratio: 1,
  });
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.getByRole("button", { name: "حذف فیلتر مناسب هدیه" }).click();
  await expect(page).toHaveURL(/browse\/?\?sort=asc$/);
  await expect(page.locator("article")).toHaveCount(71);
});
test("polish: city list remains usable at double text size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await page.getByRole("button", { name: /انتخاب شهر عرضه/ }).click();
  const list = page.locator(".city-options");
  await expect(list).toBeVisible();
  expect(await list.evaluate((el) => el.clientHeight)).toBeGreaterThanOrEqual(
    96,
  );
  await page.locator(".province-row").last().click();
  await expect(page.locator(".city-province-back")).toBeFocused();
  await expect(page.locator(".city-footer button").last()).toBeInViewport();
});

for (const width of [320, 390, 768]) {
  test(
    "polish: price error targets the visible filter at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.goto("/browse/?category=toy");
      await page.getByRole("button", { name: "فیلترها", exact: true }).click();
      const panel = page.getByRole("dialog", { name: "فیلترها" });
      await panel
        .locator('details[data-filter-group="price"] > summary')
        .click();
      const min = panel.getByLabel("حداقل مبلغ");
      await min.fill("۵۰۰");
      await panel.getByLabel("حداکثر مبلغ").fill("۱۰۰");
      await panel.getByText("نمایش نتایج").click();
      const summary = panel.getByRole("alert").first();
      await expect(summary).toBeFocused();
      await summary.getByRole("link").click();
      await expect.soft(min).toBeFocused();
      await expect(min).toBeInViewport();
      const ids = await page
        .locator(".filters [id]")
        .evaluateAll((nodes) => nodes.map((n) => n.id));
      expect(new Set(ids).size).toBe(ids.length);
      await expect(page).toHaveURL(/category=toy$/);
      await min.fill("۵۰");
      await panel.getByText("نمایش نتایج").click();
      await expect(panel).toHaveCount(0);
      await expect(page).toHaveURL(/min=50&max=100/);
    },
  );
}

test("polish: readable category, local filename and profile upload at 200%", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A03");
  await chooseListingLeaf(page, "art.stationery");
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expect(page.locator("#leaf")).toContainText("دفتر و کارت");
  await expect(page.locator("#leaf-path")).toContainText(
    "هنر و لوازم‌تحریر دست‌ساز / دفتر و کارت",
  );
  const name = "camera-" + "123456789".repeat(7) + ".webp";
  const file = {
    name,
    mimeType: "image/webp",
    buffer: await readFile("public/photos/0-sm.webp"),
  };
  for (const selector of ["#photos", "input[type=file]"]) {
    if (selector !== "#photos") {
      await expect(
        page.getByText("پیش‌نویس ذخیره شد", { exact: true }),
      ).toBeVisible();
      await page.goto("/account/profile/");
      await page.evaluate(
        () => (document.documentElement.style.fontSize = "200%"),
      );
    }
    await page.locator(selector).first().setInputFiles(file);
    const caption = page.getByText(name, { exact: true });
    await expect(caption).toBeVisible();
    expect(
      await caption.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBeTruthy();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});
test("polish: bilingual order note follows its first word in review", async ({
  page,
}) => {
  await page.goto("/listing/?id=L05");
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await chooseDemo(page, "A01");
  await page.getByLabel("مقدار").fill("۲");
  const note = page.getByLabel(/یادداشت/);
  await note.fill("ABC 123 تهران");
  await expect(note).toHaveCSS("direction", "ltr");
  await page.getByRole("button", { name: "مرور درخواست" }).click();
  await expect(
    page.locator("bdi").filter({ hasText: "ABC 123 تهران" }),
  ).toHaveCSS("direction", "ltr");
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test("polish gallery " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    async function capture(name: string, selector: string) {
      await expect(page.locator(selector).first()).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name,
      ).toBeLessThanOrEqual(width);
      await page.screenshot({
        path: info.outputPath(name + ".png"),
        animations: "disabled",
      });
    }
    await page.goto("/");
    await capture("home", ".hero");
    await page
      .locator(".maker-discovery")
      .evaluate((el) => el.scrollIntoView());
    await capture("makers", ".maker-spot");
    await page.goto("/browse/?gift=1");
    await capture("catalog", ".chip");
    const product = page.locator(".products article").first();
    await expect(product.locator("h3")).toHaveCSS("font-size", "16px");
    await expect(product.locator("h3")).toHaveCSS("line-height", "26px");
    await expect(product.locator(".card-price strong")).toHaveCSS(
      "font-size",
      width >= 1200 ? "20px" : "18px",
    );
    if (width < 1024) {
      await page.locator(".filter-bar .narrow").click();
      await capture("filters", ".filter-dialog");
    }
    const trigger = page.locator(".filter-city-field button:visible");
    await trigger.click();
    await capture("city", ".city-dialog");
    await expect(page.locator(".city-option .market-toggle-track").first()).toHaveCSS(
      "width",
      width <= 420 ? "36px" : "42px",
    );
    if (width === 320) {
      await page.setViewportSize({ width, height: 640 });
      await page.evaluate(
        () => (document.documentElement.style.fontSize = "200%"),
      );
      const city = page.locator(".city-dialog");
      await city.locator(".province-row").last().click();
      const last = city.getByRole("checkbox").last();
      await last.focus();
      await page.keyboard.press("Space");
      await expect(last).toBeChecked();
      await capture("large-city", ".city-options");
      await expect(city.locator(".city-option").last()).toBeInViewport({
        ratio: 1,
      });
      await expect(last).toBeInViewport();
      expect(
        await city
          .locator(".city-option span")
          .last()
          .evaluate((el) => el.clientWidth),
      ).toBeGreaterThan(120);
      await expect(city.locator(".city-footer")).toBeInViewport({ ratio: 1 });
      expect(
        await city.evaluate((el) => el.scrollHeight - el.clientHeight),
      ).toBeLessThanOrEqual(1);
      await city.getByText("تأیید شهر").click();
      await expect(trigger).toBeFocused();
      await page.setViewportSize({ width, height: 900 });
    }
    await page.goto("/listing/?id=L05");
    await capture("detail", ".detail");
    await page.getByRole("link", { name: "درخواست سفارش" }).click();
    await capture("login", ".auth-form-card");
    await chooseDemo(page, "A01");
    await page.getByLabel("مقدار").fill("۲");
    await capture("request", ".orderForm");
    await page.getByRole("button", { name: "مرور درخواست" }).click();
    await page.getByRole("button", { name: "ثبت درخواست سفارش" }).click();
    await capture("chat", ".bubble.full");
    for (const [route, selector] of [
      ["inbox", ".threadRow"],
      ["requests", ".threadRow"],
      ["account", ".account-identity"],
      ["account/profile", ".images"],
      ["mine", ".work"],
      ["publish", "#leaf"],
      ["saved", ".empty-state"],
      ["maker/?id=M01", ".maker-profile"],
    ]) {
      await page.goto("/" + route + (route.includes("?") ? "" : "/"));
      await capture(
        route === "account/profile" ? "profile" : route.split("/")[0],
        selector,
      );
    }
  });
}

test("polish: forward and second back preserve the filtered listing; direct entry has a fallback", async ({
  page,
}) => {
  await page.goto("/listing/?id=L21");
  await page.getByRole("button", { name: /بازگشت/ }).click();
  await expect(page).toHaveURL(/\/browse\/$/);
  await page.goto("/browse/?gift=1&personal=1");
  const card = page.locator("#card-L21");
  await card.click();
  for (let i = 0; i < 2; i++) {
    if (i) await page.goForward();
    await expect(page.locator(".detail")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/gift=1&personal=1$/);
    await expect(card).toBeFocused();
    await expect(page.locator(".chip")).toHaveCount(2);
  }
});

test("responsive QA: nested city cancel, resizing and price focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto("/browse/?gift=1");
  const open = page.locator(".filter-bar .narrow");
  await open.click();
  const panel = page.locator(".filter-dialog");
  const cityTrigger = panel.locator(".filter-city-field button");
  await cityTrigger.click();
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  const city = page.locator(".city-dialog");
  const list = city.locator(".city-options");
  const pos = await panel
    .locator(".filter-fields")
    .evaluate((el) => el.scrollTop);
  await city.locator(".province-row").last().click();
  await city.getByRole("checkbox").last().check();
  await expect(city.locator(".city-footer")).toBeInViewport({ ratio: 1 });
  expect(await list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(cityTrigger).toBeFocused();
  await expect(cityTrigger).toHaveText("همه ایران");
  expect(
    await panel.locator(".filter-fields").evaluate((el) => el.scrollTop),
  ).toBe(pos);
  await page.evaluate(() => (document.documentElement.style.fontSize = "100%"));
  await panel.locator('details[data-filter-group="price"] > summary').click();
  const max = panel.getByLabel("حداکثر مبلغ");
  await max.fill("abc");
  for (const width of [768, 1023, 1024, 1025, 768]) {
    await page.setViewportSize({ width, height: 740 });
    await panel.getByText("نمایش نتایج").click();
    await panel.getByRole("alert").first().getByRole("link").click();
    await expect(max).toBeFocused();
    await expect(max).toBeInViewport();
  }
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});
test("responsive QA: long bilingual conversation and keyboard save under forced colors", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/listing/?id=L21");
  const save = page.locator(".detail .save");
  await save.focus();
  await page.keyboard.press("Space");
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/listing/);
  await page.getByRole("link", { name: "گفت‌وگو با سازنده" }).click();
  await chooseDemo(page, "A02");
  const message = "ABC" + "123456".repeat(30) + " تهران";
  await page.getByLabel("متن پیام").fill(message);
  await page.getByRole("button", { name: "ارسال", exact: true }).click();
  await expect(page.locator(".bubble")).toContainText(message);
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A01");
  await page.locator(".threadRow").click();
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(page.locator(".bubble")).toContainText(message);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("account hub responsive identity and personal actions", async ({
  page,
}) => {
  await page.goto("/account/");
  await expect(page.locator(".account-hub")).toBeVisible();
  await page.getByRole("link", { name: "انتخاب حساب", exact: true }).click();
  await chooseDemo(page, "A01");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await expect(page.locator(".account-hero")).toContainText("نازنین");
    await expect(
      page.getByRole("link", { name: "ویرایش پروفایل", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "آگهی‌ها و پیش‌نویس‌ها", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
  await page.getByRole("button", { name: "خروج", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "انتخاب حساب", exact: true }),
  ).toBeVisible();
});
test("inbox responsive conversation preview and clear composer", async ({
  page,
}) => {
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A02");
  await expect(page.locator(".inbox-empty")).toBeVisible();
  await page.goto("/inbox/?listing=L21");
  await page.getByLabel("متن پیام").fill("سلام، موجود است؟");
  await page.getByRole("button", { name: "ارسال", exact: true }).click();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.goto("/inbox/");
  await expect(page.locator(".threadRow .thread-preview")).toContainText(
    "سلام، موجود است؟",
  );
  await page.locator(".threadRow").click();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await expect(page.locator(".conversation-context")).toBeVisible();
    await expect(page.getByLabel("متن پیام")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
});

test("multi-city filters combine two cities, keep search and other filters, and dismiss edits", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const ids = async () =>
    page
      .locator(".products article > a[id]")
      .evaluateAll((es) => es.map((e) => e.id).sort());
  await page.goto("/browse/?city=تهران&gift=1&sort=asc");
  await expect(page.locator(".catalog-head")).toBeVisible();
  const tehran = await ids();
  await page.goto("/browse/?city=اصفهان&gift=1&sort=asc");
  await expect(page.locator(".catalog-head")).toBeVisible();
  const isfahan = await ids();
  await page.goto("/browse/?gift=1&sort=asc");
  const trigger = page.getByRole("button", { name: /انتخاب شهر عرضه/ });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "انتخاب شهر" });
  const search = dialog.getByRole("searchbox");
  await search.fill("تهران");
  await dialog.getByRole("checkbox", { name: "تهران", exact: true }).check();
  await search.fill("اصفهان");
  await dialog.getByRole("checkbox", { name: "اصفهان", exact: true }).check();
  await expect(
    dialog.getByRole("button", { name: "حذف تهران", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "حذف اصفهان", exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "تأیید شهر" }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.getAll("city"))
    .toEqual(["اصفهان", "تهران"]);
  expect(new URL(page.url()).searchParams.get("gift")).toBe("1");
  expect(new URL(page.url()).searchParams.get("sort")).toBe("asc");
  await expect.poll(ids).toEqual([...new Set([...tehran, ...isfahan])].sort());
  await expect(trigger).toContainText("۲ شهر");
  await trigger.click();
  await dialog.getByRole("button", { name: "حذف تهران", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(trigger).toContainText("۲ شهر");
  await trigger.click();
  await dialog.getByRole("button", { name: "حذف تهران", exact: true }).click();
  await dialog.getByRole("button", { name: "تأیید شهر" }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.getAll("city"))
    .toEqual(["اصفهان"]);
  await trigger.click();
  await dialog.getByRole("searchbox").fill("تهران");
  await dialog.getByRole("checkbox", { name: "تهران", exact: true }).check();
  await dialog.getByRole("button", { name: "تأیید شهر" }).click();
  await page.getByRole("textbox", { name: "جست‌وجوی محصولات" }).fill("کیف");
  await page.getByRole("button", { name: "جست‌وجو", exact: true }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("q"))
    .toBe("کیف");
  expect(new URL(page.url()).searchParams.getAll("city")).toEqual([
    "اصفهان",
    "تهران",
  ]);
  await trigger.click();
  await dialog
    .getByRole("button", { name: "پاک‌کردن همه", exact: true })
    .click();
  await dialog.getByRole("button", { name: "تأیید شهر" }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.has("city"))
    .toBe(false);
  expect(new URL(page.url()).searchParams.get("q")).toBe("کیف");
});

test("saved: find, filter, clear, remove and 320px", async ({ page }) => {
  for (const id of ["L05", "L21", "L36"]) {
    await page.goto("/listing/?id=" + id);
    await page.locator(".detail .save").click();
    await expect(page.locator(".detail .save")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await page.goto("/saved/");
  await expect(page.locator(".saved-hub .products article")).toHaveCount(3);
  const search = page.getByRole("searchbox", {
    name: "جست‌وجو در ذخیره‌شده‌ها",
  });
  await search.fill("دفتر");
  await expect(page.locator("#card-L21")).toBeVisible();
  await expect(page.locator("#card-L05")).toHaveCount(0);
  await search.fill("نام محصول وجود ندارد 987");
  await expect(
    page.getByText("آگهی مطابق این فیلترها پیدا نشد."),
  ).toBeVisible();
  await page.getByRole("button", { name: "نمایش همه ذخیره‌شده‌ها" }).click();
  const status = page.getByRole("group", { name: "وضعیت آگهی" });
  await status.getByRole("button", { name: /موقتاً ناموجود/ }).click();
  await expect(page.locator("#card-L36")).toBeVisible();
  await expect(page.locator(".saved-hub .products article")).toHaveCount(1);
  await status.getByRole("button", { name: /^همه/ }).click();
  const cat = page.getByRole("group", { name: "دسته‌بندی ذخیره‌شده‌ها" });
  await cat.getByRole("button",{name:/انتخاب دسته‌بندی:/}).click();
  await cat.getByRole("option",{name:"کیک، شیرینی و نان"}).click();
  await expect(page.locator("#card-L05")).toBeVisible();
  await expect(page.locator("#card-L21")).toHaveCount(0);
  await page.getByRole("button", { name: "پاک‌کردن فیلترها" }).click();
  await page.setViewportSize({ width: 320, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(
    await page
      .locator(".saved-hub")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBeTruthy();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
  await page
    .locator(".saved-hub .products article", { has: page.locator("#card-L36") })
    .getByRole("button", { name: "حذف از ذخیره‌ها" })
    .click();
  await expect(page.locator("#card-L36")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".saved-hub .products article")).toHaveCount(2);
});

test("dashboard tasks are account-specific and link to the correct request", async ({
  page,
}) => {
  await page.goto("/listing/?id=L05");
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await chooseDemo(page, "A01");
  await page.getByLabel("مقدار").fill("۲");
  await page.getByRole("button", { name: "مرور درخواست" }).click();
  await page.getByRole("button", { name: "ثبت درخواست سفارش" }).click();
  await expect(page.locator(".order")).toBeVisible();
  await page.goto("/account/");
  const metrics = page.locator(".dashboard-metric");
  await expect(metrics.filter({ hasText: "درخواست ارسالی باز" })).toContainText(
    "۱",
  );
  await expect(
    metrics.filter({ hasText: "درخواست دریافتی باز" }),
  ).toContainText("۰");
  await expect(page.locator(".dashboard-order")).toHaveCount(1);
  await page.goto("/login/?intent=account");
  await chooseDemo(page, "A02");
  await expect(
    metrics.filter({ hasText: "درخواست دریافتی باز" }),
  ).toContainText("۱");
  await expect(metrics.filter({ hasText: "درخواست ارسالی باز" })).toContainText(
    "۰",
  );
  await expect(
    page
      .locator(".dashboard-task")
      .filter({ hasText: "درخواست‌های دریافتی باز" }),
  ).toBeVisible();
  await expect(page.locator(".dashboard-order")).toHaveCount(1);
  await page.setViewportSize({ width: 320, height: 820 });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.locator(".dashboard-order").click();
  await expect(page.locator(".order")).toBeFocused();
  await page.goto("/login/?intent=account");
  await chooseDemo(page, "A03");
  await expect(page.locator(".dashboard-order")).toHaveCount(0);
  await expect(
    metrics.filter({ hasText: "درخواست دریافتی باز" }),
  ).toContainText("۰");
  await expect(metrics.filter({ hasText: "درخواست ارسالی باز" })).toContainText(
    "۰",
  );
});

test("inbox search filters and role-aware quick replies", async ({ page }) => {
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A02");
  await expect(page).toHaveURL(/inbox\/$/);
  for (const [id, message] of [
    ["L21", "جلد آبی سفارشی"],
    ["L09", "زمان آماده سازی"],
  ]) {
    await page.goto("/inbox/?listing=" + id);
    await page.getByLabel("متن پیام").fill(message);
    await page.getByRole("button", { name: "ارسال", exact: true }).click();
    await expect(page.locator(".bubble")).toHaveCount(1);
  }
  await page.goto("/inbox/");
  await expect(page.locator(".threadRow")).toHaveCount(2);
  const search = page.getByRole("searchbox", { name: "جست‌وجوی گفتگوها" });
  await search.fill("جلد آبی");
  await expect(page.locator(".threadRow")).toHaveCount(1);
  await expect(page.locator(".threadRow")).toContainText("جلد آبی سفارشی");
  await search.fill("نمونه پیدا نشد ۹۸۷");
  await expect(page.locator(".inbox-filter-empty")).toBeVisible();
  await page.getByRole("button", { name: "نمایش همهٔ گفتگوها" }).click();
  await expect(page.locator(".threadRow")).toHaveCount(2);
  await page.goto("/inbox/?filter=unread");
  await expect(page.locator(".threadRow")).toHaveCount(0);
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A01");
  await expect(page).toHaveURL(/inbox\/$/);
  await page.goto("/inbox/?filter=unread");
  await expect(page.locator(".threadRow")).toHaveCount(1);
  await page.locator(".threadRow").click();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.getByRole("button", { name: "سلام و خوشامدگویی" }).click();
  await expect(page.getByLabel("متن پیام")).toHaveValue(/سلام/);
  await expect(page.locator(".bubble")).toHaveCount(1);
});

test("shared scroll surfaces and modern choice controls stay on theme", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/browse/");
  const select = page.locator("#catalog-sort");
  await expect(select).toBeVisible();
  await page
    .locator('.filters details[data-filter-group="features"] > summary')
    .first()
    .click();
  const choice = page
    .locator(
      '.filters details[data-filter-group="features"] input[type="checkbox"]',
    )
    .first();
  await expect(choice).toBeVisible();
  expect(await choice.evaluate((e) => getComputedStyle(e).appearance)).toBe(
    "none",
  );
  expect(await choice.evaluate((e) => getComputedStyle(e).borderRadius)).toBe(
    "999px",
  );
  const toggleTrack=choice.locator("xpath=following-sibling::span[1]");
  await expect(toggleTrack).toHaveClass("market-toggle-track");
  const thumb=()=>toggleTrack.evaluate(e=>getComputedStyle(e,"::after").transform);
  const off=await thumb();
  await choice.check();
  await expect(choice).toBeChecked();
  await expect.poll(thumb).not.toBe(off);
  await choice.uncheck();
  await expect(choice).not.toBeChecked();
  await select.click();
  const panel = page.getByRole("listbox", { name: "ترتیب محصولات" });
  await expect(panel).toBeVisible();
  const triggerBounds = (await select.boundingBox())!;
  const panelBounds = (await panel.boundingBox())!;
  expect(Math.abs(triggerBounds.x - panelBounds.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(triggerBounds.width - panelBounds.width)).toBeLessThanOrEqual(1);
  expect(panelBounds.y - triggerBounds.y - triggerBounds.height).toBeGreaterThanOrEqual(0);
  expect(panelBounds.y - triggerBounds.y - triggerBounds.height).toBeLessThanOrEqual(8);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(select).toBeFocused();
  const globalTrack = await page
    .locator("body")
    .evaluate(
      (e) => getComputedStyle(e, "::-webkit-scrollbar-track").backgroundColor,
    );
  expect(globalTrack).toBe("rgba(0, 0, 0, 0)");
});

test("active personal navigation has the same pill on account saved and inbox", async ({
  page,
}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login/?intent=account");
  await chooseDemo(page, "A01");
  const nav = page.locator(".toolbar a[aria-current=page]");
  await expect(nav).toHaveCount(1);
  const style = () =>
    nav.evaluate((e) => ({
      bg: getComputedStyle(e).backgroundColor,
      radius: getComputedStyle(e).borderRadius,
    }));
  await expect(nav).toHaveCSS("background-color","rgb(241, 222, 209)");
  const account = await style();
  expect(account.bg).not.toBe("rgba(0, 0, 0, 0)");
  expect(
    await page
      .locator(".dashboard-metric")
      .first()
      .evaluate((e) => getComputedStyle(e).textAlign),
  ).toBe("center");
  for (const path of ["/saved/", "/inbox/"]) {
    await page.goto(path);
    await expect(nav).toHaveCount(1);
    await expect.poll(style).toEqual(account);
  }
});

test("one account separates buying and selling messages without hiding other work", async ({
  page,
}) => {
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A02");
  await expect(page).toHaveURL(/inbox\/$/);
  for (const id of ["L21", "L09"]) {
    await page.goto("/inbox/?listing=" + id);
    await page.getByLabel("متن پیام").fill("پیام مشتری");
    await page.getByRole("button", { name: "ارسال", exact: true }).click();
    await expect(page.locator(".bubble")).toHaveCount(1);
  }
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A01");
  await expect(page).toHaveURL(/inbox\/$/);
  await page.goto("/inbox/?listing=L05");
  await page.getByLabel("متن پیام").fill("پیام خریدار");
  await page.getByRole("button", { name: "ارسال", exact: true }).click();
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.goto("/inbox/");
  await expect(page.locator(".threadRow")).toHaveCount(2);
  const roles = page.getByRole("group", { name: "نقش در گفتگو" });
  await roles.getByRole("button", { name: /^خرید/ }).click();
  await expect(page.locator(".threadRow")).toHaveCount(1);
  await expect(page.locator(".threadRow")).toContainText("پیام خریدار");
  await roles.getByRole("button", { name: /^فروش/ }).click();
  await expect(page.locator(".threadRow")).toHaveCount(1);
  await expect(page.locator(".threadRow")).toContainText("پیام مشتری");
  await roles.getByRole("button", { name: /^همه/ }).click();
  await expect(page.locator(".threadRow")).toHaveCount(2);
  await page.goto("/account/");
  const buy = page.getByRole("region", { name: "خریدهای من" });
  const sell = page.getByRole("region", { name: "مدیریت فروش" });
  await expect(
    buy.getByRole("link", { name: "گفت‌وگوهای خرید" }),
  ).toBeVisible();
  await expect(
    sell.getByRole("link", { name: "گفت‌وگوهای فروش" }),
  ).toBeVisible();
  await sell.getByRole("link", { name: "گفت‌وگوهای فروش" }).click();
  await expect(roles.getByRole("button", { name: /^فروش/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".threadRow")).toHaveCount(1);
  await page.setViewportSize({ width: 320, height: 820 });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("product card separates the maker from supply city without changing the image", async ({
  page,
}) => {
  await page.goto("/browse/");
  const card = page.locator(".products article").first();
  const city = card.locator(".maker-city");
  await expect(city).toBeVisible();
  await expect(city).toHaveCSS("border-inline-start-width", "1px");
  await expect(city).toHaveCSS("border-inline-start-style", "solid");
  await page.setViewportSize({ width: 320, height: 820 });
  await expect(city).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("maker profile keeps the return button separate from the profile card", async ({
  page,
}) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/maker/?id=M01");
    const back = page.locator(".maker-navigation > button.link");
    const profile = page.locator(".maker-profile");
    await expect(profile).toBeVisible();
    await expect(back).toBeVisible();
    const b = await back.boundingBox();
    const p = await profile.boundingBox();
    expect(p!.y - (b!.y + b!.height)).toBeGreaterThanOrEqual(12);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("filter groups are collapsible and price range and type are one group", async ({
  page,
}) => {
  await page.goto("/browse/");
  const filters = page.locator(".sidebar .filters");
  const price = filters.locator('details[data-filter-group="price"]');
  const features = filters.locator('details[data-filter-group="features"]');
  await expect(price).toHaveCount(1);
  await expect(price).not.toHaveAttribute("open", "");
  await expect(features).not.toHaveAttribute("open", "");
  await price.locator("summary").click();
  await expect(price.getByLabel("حداقل مبلغ")).toBeVisible();
  await price.getByLabel("حداقل مبلغ").fill("۱۰۰۰");
  await price.getByLabel("شروع از مبلغ مشخص", { exact: true }).check();
  await price.locator("summary").click();
  await expect(price.getByLabel("حداقل مبلغ")).not.toBeVisible();
  await price.locator("summary").click();
  await expect(price.getByLabel("حداقل مبلغ")).toHaveValue("۱٬۰۰۰");
  await expect(
    price.getByLabel("شروع از مبلغ مشخص", { exact: true }),
  ).toBeChecked();
  await features.locator("summary").click();
  await features.getByLabel("مناسب هدیه").check();
  await features.locator("summary").click();
  await filters.getByRole("button", { name: "نمایش نتایج" }).click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("price"))
    .toBe("from");
  expect(new URL(page.url()).searchParams.get("min")).toBe("1000");
  expect(new URL(page.url()).searchParams.get("gift")).toBe("1");
  await page.setViewportSize({ width: 390, height: 820 });
  await page.getByRole("button", { name: "فیلترها", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "فیلترها" });
  await expect(
    dialog.locator('details[data-filter-group="price"]'),
  ).toHaveAttribute("open", "");
  await expect(
    dialog.getByLabel("شروع از مبلغ مشخص", { exact: true }),
  ).toBeChecked();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("all categories leads to a dedicated directory and every subcategory is reachable", async ({
  page,
}) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: /همه دسته‌ها/ });
  await expect(link).toHaveAttribute("href", "/categories/");
  await link.click();
  await expect(page).toHaveURL(/categories\/$/);
  const directory = page.locator(".category-directory");
  await expect(directory.locator(".category-directory-card")).toHaveCount(9);
  await expect(directory.locator(".category-child-link")).toHaveCount(47);
  for (const width of [320, 1440]) {
    await page.setViewportSize({width,height:820});
    const nav = directory.locator(".category-directory-nav");
    const first = (await nav.nth(0).boundingBox())!;
    const second = (await nav.nth(1).boundingBox())!;
    expect(Math.abs(first.width-second.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(first.height-second.height)).toBeLessThanOrEqual(1);
  }

  await directory
    .getByRole("link", { name: "دفتر و کارت", exact: true })
    .click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("leaf"))
    .toBe("art.stationery");
  expect(new URL(page.url()).searchParams.get("category")).toBe("art");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "دفتر و کارت",
  );
  await page.goto("/categories/");
  await page.setViewportSize({ width: 320, height: 820 });
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("category carousel moves smoothly without visible controls, with keyboard access", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const rail = page.locator(".categories");
  await rail.scrollIntoViewIfNeeded();
  await expect(rail).toHaveCSS("scrollbar-width", "none");
  const pause = page.getByRole("button", { name: "توقف حرکت دسته‌ها" });
  expect((await pause.boundingBox())!.width).toBeLessThanOrEqual(1);
  const pos = () =>
    rail.evaluate((e) => {
      const track = e.querySelector<HTMLElement>(".category-track");
      const transform = track ? getComputedStyle(track).transform : "none";
      return (
        Math.abs(e.scrollLeft) +
        (transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m41)
      );
    });
  const initial = await pos();
  await expect.poll(pos, { timeout: 9000 }).toBeGreaterThan(initial + 10);
  await pause.focus();
  await pause.press("Space");
  await expect(
    page.getByRole("button", { name: "شروع حرکت دسته‌ها" }),
  ).toBeFocused();
  const stopped = await pos();
  await page.waitForTimeout(4200);
  expect(await pos()).toBe(stopped);
  await rail.focus();
  await rail.press("ArrowLeft");
  await expect.poll(pos).toBeGreaterThan(stopped);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await rail.scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("button", { name: "توقف حرکت دسته‌ها" }),
  ).toHaveCount(0);
  await rail.focus();
  await rail.press("ArrowLeft");
  await expect.poll(pos).toBeGreaterThan(0);
});

test("hero rotates its accent copy without moving actions and keeps buttons equal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const phrase = page.locator(".hero-phrase[data-active=true]");
  await expect(phrase).toBeVisible();
  // Exclude the pre-existing initial entrance animation, not the timed rotation.
  await page.locator(".hero-copy").evaluate(async (el) => {
    await document.fonts.ready;
    await Promise.all(
      el
        .getAnimations()
        .filter((a) => Number.isFinite(a.effect?.getTiming().iterations))
        .map((a) => a.finished.catch(() => {})),
    );
  });
  const first = await phrase.getAttribute("data-phrase");
  const pos = () => page.locator(".hero-copy .actions").boundingBox();
  const initial = await pos();
  const buttons = await page
    .locator(".hero-copy .actions > a,.hero-copy .actions > button")
    .evaluateAll((es) =>
      es.map((e) => ({
        width: e.getBoundingClientRect().width,
        height: e.getBoundingClientRect().height,
      })),
    );
  expect(buttons).toHaveLength(2);
  expect(Math.abs(buttons[0].width - buttons[1].width)).toBeLessThanOrEqual(1);
  expect(Math.abs(buttons[0].height - buttons[1].height)).toBeLessThanOrEqual(
    1,
  );
  await expect
    .poll(() => phrase.getAttribute("data-phrase"), { timeout: 11000 })
    .not.toBe(first);
  expect(Math.abs((await pos())!.y - initial!.y)).toBeLessThanOrEqual(1);
  const pause = page.getByRole("button", { name: "توقف تغییر متن" });
  expect((await pause.boundingBox())!.width).toBeLessThanOrEqual(1);
  await pause.focus();
  await pause.press("Space");
  await expect(
    page.getByRole("button", { name: "شروع تغییر متن" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 320, height: 820 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(
    page.getByRole("button", { name: "توقف تغییر متن" }),
  ).toHaveCount(0);
});

test("searchable category dropdown filters Persian options and preserves staged selection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/browse/");
  const picker = page.locator(".sidebar .search-select").first();
  const trigger = picker.getByRole("button", { name: /انتخاب دسته/ });
  await trigger.click();
  const search = picker.getByRole("combobox", { name: "جست‌وجوی دسته" });
  await expect(search).toBeFocused();
  await search.fill("كيک");
  const options = picker.getByRole("listbox");
  await expect(options.getByRole("option")).toHaveCount(1);
  await expect(options.getByRole("option")).toContainText("کیک");
  await search.press("Enter");
  await expect(trigger).toContainText("کیک");
  await trigger.click();
  await search.fill("ناموجود ۱۲۳");
  await expect(picker.getByText("گزینه‌ای پیدا نشد")).toBeVisible();
  await search.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText("کیک");
  await page
    .locator(".sidebar")
    .getByRole("button", { name: "نمایش نتایج" })
    .click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("category"))
    .toBe("cake");
  await page.setViewportSize({ width: 320, height: 820 });
  await page.getByRole("button", { name: "فیلترها", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "فیلترها" });
  await panel.getByRole("button", { name: /انتخاب دسته/ }).click();
  await panel.getByRole("combobox", { name: "جست‌وجوی دسته" }).fill("گیاه");
  await expect(panel.getByRole("option", { name: /گل، گیاه/ })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await panel.getByRole("combobox", { name: "جست‌وجوی دسته" }).press("Escape");
  await expect(panel).toBeVisible();
});

test("category orbit has no reversal or seam and exposes only real category links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const rail = page.locator(".category-rail");
  await rail.scrollIntoViewIfNeeded();
  await expect(rail.locator(".category-track")).toBeVisible();
  await expect(rail).toHaveCSS("mask-image", /linear-gradient/);
  await expect(rail.getByRole("link")).toHaveCount(9);
  await expect
    .poll(() =>
      rail
        .locator(".category-track")
        .evaluate((el) => el.getAnimations().length),
    )
    .toBe(1);
  const result = await rail.evaluate(async (el) => {
    const track = el.querySelector<HTMLElement>(".category-track")!;
    const animation = track.getAnimations()[0]!;
    animation.pause();
    const duration = Number(animation.effect!.getTiming().duration);
    const a = track.children[0] as HTMLElement;
    const b = track.children[9] as HTMLElement;
    function x(t: number, node: HTMLElement) {
      animation.currentTime = t;
      return node.getBoundingClientRect().x;
    }
    const early = x(100, a),
      later = x(500, a);
    const before = x(duration - 10, b),
      after = x(duration + 10, a);
    animation.play();
    return { early, later, before, after, duration };
  });
  expect(result.later).toBeGreaterThan(result.early);
  expect(Math.abs(result.before - result.after)).toBeLessThan(2);
  await expect(page.locator(".hero h1")).not.toContainText(/[،.]/);
});

test("catalog controls form one aligned toolbar and keep the result count clear", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/browse/");
  const categories = page.getByRole("link", {
    name: "همه دسته‌ها",
    exact: true,
  });
  const toggle = page.getByRole("button", { name: "بستن فیلترها" });
  const a = await categories.boundingBox();
  const b = await toggle.boundingBox();
  expect(Math.abs(a!.y - b!.y)).toBeLessThanOrEqual(2);
  await expect(page.locator(".catalog-head").getByRole("status")).toContainText(
    "۷۱ محصول",
  );
  const sidebar = page.locator(".sidebar");
  const font = (s: string) =>
    sidebar
      .locator(s)
      .first()
      .evaluate((e) => getComputedStyle(e).fontSize);
  expect(await font(".search-select-label")).toBe(
    await font(".filter-group summary"),
  );
  expect(await font(".filter-city-field > span")).toBe(
    await font(".filter-group summary"),
  );
  await page.setViewportSize({ width: 320, height: 820 });
  await expect(
    page.getByRole("button", { name: "فیلترها", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("popular sort counts real active detail visits and survives reload", async ({
  page,
}) => {
  await page.goto("/listing/?id=L21");
  await expect(page.locator(".detail")).toBeVisible();
  await page.goto("/listing/?id=L21");
  await expect(page.locator(".detail")).toBeVisible();
  await page.goto("/listing/?id=L05");
  await expect(page.locator(".detail")).toBeVisible();
  await page.goto("/browse/");
  const sort = page.locator("#catalog-sort");
  await sort.click();
  await page.getByRole("listbox", { name: "ترتیب محصولات" }).locator('[role="option"][data-value="popular"]').click();
  await expect(
    page.locator(".products article").first().locator("a[id]"),
  ).toHaveAttribute("id", "card-L21");
  await expect(sort).toHaveAttribute("aria-description", /آمار همین مرورگر/);
  await expect(page.locator(".catalog-rank-note")).toHaveCount(0);
  await page.reload();
  await expect(
    page.locator(".products article").first().locator("a[id]"),
  ).toHaveAttribute("id", "card-L21");
});
test("confirmed-order sort reflects acceptance without disclosing anyone's request", async ({
  page,
}) => {
  const url = "/listing/?id=L21";
  await page.goto(url);
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await chooseDemo(page, "A02");
  await page.getByLabel("مقدار").fill("۱");
  await page.getByRole("button", { name: "مرور درخواست" }).click();
  await page.getByRole("button", { name: "ثبت درخواست سفارش" }).click();
  await expect(page.getByText("در انتظار بررسی")).toBeVisible();
  await page.getByText("تغییر حساب").click();
  await chooseDemo(page, "A01");
  await page.getByRole("button", { name: "پذیرش درخواست" }).click();
  await page.getByRole("dialog").getByText("تأیید").click();
  await expect(page.getByText("پذیرفته‌شده", { exact: true })).toBeVisible();
  await page.goto("/login/?intent=account");
  await chooseDemo(page, "A03");
  await expect(page).toHaveURL(/account/);
  await page.goto("/browse/?sort=ordered");
  await expect(
    page.locator(".products article").first().locator("a[id]"),
  ).toHaveAttribute("id", "card-L21");
  await expect(page.locator("#catalog-sort")).toHaveAttribute("aria-description", /فروش واقعی/);
  await expect(page.locator(".catalog-rank-note")).toHaveCount(0);
});

test("hero mosaic changes one actual category at a time while retaining clickable links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const mosaic = page.locator(".mosaic");
  const cards = mosaic.getByRole("link");
  await expect(cards).toHaveCount(3);
  const urls = () =>
    cards.evaluateAll((es) => es.map((e) => e.getAttribute("href")));
  const before = await urls();
  await expect.poll(urls, { timeout: 11000 }).not.toEqual(before);
  const after = await urls();
  expect(after.filter((v, i) => v !== before[i])).toHaveLength(1);
  const changed = after.findIndex((v, i) => v !== before[i]);
  await expect(
    cards.nth(changed).locator('img:not([aria-hidden="true"])'),
  ).toBeVisible();
  await cards.nth(changed).hover();
  const stable = await urls();
  await page.waitForTimeout(7500);
  expect(await urls()).toEqual(stable);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(cards).toHaveCount(3);
  expect(await urls()).toEqual(before);
});

test("both hero lines fade full phrases independently without layout shifts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const accent = page.locator('.hero-phrase[data-active="true"]');
  const lead = page.locator('.hero-phrase[data-line="lead"]');
  await expect(lead).toBeVisible();
  const first = await accent.getAttribute("data-phrase");
  const firstLead = await lead.getAttribute("data-phrase");
  await expect(accent).toHaveText(first!);
  await expect(lead).toHaveText(firstLead!);
  await expect(accent).toHaveAttribute("data-phase", "out", { timeout: 8000 });
  await expect
    .poll(() => accent.evaluate((e) => +getComputedStyle(e).opacity))
    .toBeLessThan(0.9);
  await expect(accent).toHaveText(first!);
  await expect(lead).toHaveText(firstLead!);
  await expect(accent).not.toHaveAttribute("data-phrase", first!, {
    timeout: 3000,
  });
  await expect(lead).not.toHaveAttribute("data-phrase", firstLead!, {
    timeout: 10000,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(accent).toHaveText(first!);
  await expect(lead).toHaveText(firstLead!);
  await expect(accent).toHaveCSS("opacity", "1");
});

test("mosaic image dissolve is gradual and old label stays until new image arrives", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const card = page.locator(".mosaic a").first();
  const before = await card.getAttribute("href");
  const incoming = card.locator(".mosaic-layer.incoming");
  await expect(incoming).toBeVisible({ timeout: 12000 });
  const previous = card.locator(".mosaic-layer.current");
  const caption = card.locator(".mosaic-caption-label");
  const oldText = await caption.textContent();
  await expect(previous).toHaveCSS("opacity", "1");
  await expect(card).toHaveAttribute("href", before!);
  await expect
    .poll(() => incoming.evaluate((e) => Number(getComputedStyle(e).opacity)), {
      timeout: 2000,
    })
    .toBeGreaterThan(0.1);
  const opacity = await incoming.evaluate((e) =>
    Number(getComputedStyle(e).opacity),
  );
  expect(opacity).toBeLessThan(0.95);
  await expect
    .poll(() => caption.evaluate((e) => +getComputedStyle(e).opacity), {
      timeout: 2000,
    })
    .toBeLessThan(0.75);
  await expect(caption).toHaveText(oldText!);
  await expect(card).not.toHaveAttribute("href", before!, { timeout: 5000 });
  await expect(caption).not.toHaveText(oldText!);
  await expect
    .poll(() => caption.evaluate((e) => +getComputedStyle(e).opacity), {
      timeout: 2500,
    })
    .toBeCloseTo(1, 2);
  await expect(card.locator(".mosaic-layer.current")).toHaveCSS("opacity", "1");
});

test("section links are readable action chips rather than bare underlined text", async ({
  page,
}) => {
  await page.goto("/");
  const all = page.getByRole("link", { name: /همه دسته‌ها/ });
  await expect(all).toHaveCSS("text-decoration-line", "none");
  await expect(all).toHaveCSS("border-radius", "15px");
  await expect(all).toHaveCSS("border-top-width","0px");
  const base=await all.evaluate(e=>getComputedStyle(e).backgroundColor);
  await all.hover();
  await expect.poll(()=>all.evaluate(e=>getComputedStyle(e).backgroundColor)).not.toBe(base);
  await expect.poll(()=>all.locator("svg").evaluate(e=>getComputedStyle(e).transform)).not.toBe("none");
  await expect(page.locator(".market-header .city").first()).toHaveCSS("border-radius", "15px");
  const box = await all.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await all.click();
  await expect(page).toHaveURL(/categories\/$/);
});

test("hero aligns opposite edges and secondary section actions share one style", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const lead = page.locator('.hero-phrase[data-line="lead"]');
    const accent = page.locator('.hero-phrase[data-line="accent"]');
    const title = await page.locator(".hero-heading-motion h1").boundingBox();
    const right = await lead.boundingBox();
    const left = await accent.boundingBox();
    expect(
      Math.abs(title!.x + title!.width - right!.x - right!.width),
    ).toBeLessThanOrEqual(1);
    expect(Math.abs(title!.x - left!.x)).toBeLessThanOrEqual(1);
    const style = (selector: string) =>
      page.locator(selector).evaluate((el) => {
        const css = getComputedStyle(el);
        return [
          css.minHeight,
          css.borderRadius,
          css.backgroundColor,
          css.color,
          css.borderColor,
          css.fontSize,
          css.fontWeight,
          css.padding,
          getComputedStyle(el.querySelector("svg")!).width,
        ];
      });
    const category = await style(".category-rail-header .section-link");
    expect(await style(".maker-expand")).toEqual(category);
    expect(await style('a[href="/browse/?panel=1"]')).toEqual(category);
    await page.goto("/browse/");
    const filter = page.locator(".catalog-tools .filter-bar button:visible");
    await expect(filter).toHaveCount(1);
    await expect(filter).toHaveClass(/section-link/);
    await expect(page.locator(".catalog-categories-link")).toHaveCSS(
      "background-color",
      category[2],
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("home has a centered catalog CTA, clear seller invitation and complete public footer", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const cta = page.getByRole("link", { name: "دیدن همه محصولات" });
    await expect(cta).toHaveAttribute("href", "/browse/");
    const row = await page.locator(".more-products-action").boundingBox();
    const box = await cta.boundingBox();
    expect(
      Math.abs(row!.x + row!.width / 2 - box!.x - box!.width / 2),
    ).toBeLessThanOrEqual(1);
    expect(box!.height).toBeGreaterThanOrEqual(54);
    await expect(
      page.locator(".home-seller-cta").getByRole("link", { name: "ثبت آگهی" }),
    ).toHaveAttribute("href", /login\/\?intent=publish/);
    const footer = page.locator("footer.market-footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(
      footer.getByRole("link", { name: "دسته‌بندی محصولات" }),
    ).toHaveAttribute("href", "/categories/");
    await expect(
      footer.getByRole("link", { name: "مرور بازار" }),
    ).toHaveAttribute("href", "/browse/");
    await expect(
      footer.getByRole("link", { name: "ایجاد آگهی" }),
    ).toHaveAttribute("href", "/publish/");
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    const bottom = await page.locator(".market-footer-bottom").boundingBox();
    if (width < 1024) {
      const nav = await page.locator(".mobile").boundingBox();
      expect(bottom!.y + bottom!.height).toBeLessThanOrEqual(nav!.y + 1);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await cta.click();
    await expect(page).toHaveURL(/browse\/$/);
    await expect(page.locator("footer.market-footer")).toBeVisible();
    await page.goto("/account/");
    await expect(page.locator("footer.market-footer")).toHaveCount(0);
  }
});

test("maker storefronts distinguish identity, actual product count and gallery at narrow and wide sizes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.goto("/makers/");
    const card = page.locator(".maker-spot").filter({ hasText: "نخ و نقش" });
    await expect(card.locator(".spot-identity h3")).toHaveText("نخ و نقش");
    await expect(card.locator(".spot-city")).toHaveText("اصفهان");
    await expect(card.locator(".spot-count")).toHaveText("۴ محصول");
    await expect(card.locator(".spot-product-label")).toHaveCount(0);
    await expect(card.locator(".spot-photo")).toHaveCount(3);
    await expect(card.locator(".spot-product-title")).toHaveCount(0);
    await expect(card.locator(".spot-price")).toHaveCount(0);
    expect(
      await card
        .locator(".spot-info")
        .evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThanOrEqual(1);
    if (width <= 480) {
      const photo = await card.locator(".spot-gallery").boundingBox();
      const info = await card.locator(".spot-info").boundingBox();
      expect(photo!.y).toBeGreaterThan(info!.y + info!.height);
    }
    await card.getByRole("link", { name: "دیدن فروشگاه نخ و نقش" }).click();
    await expect(page.locator(".maker-profile-meta")).toContainText(
      "۴ محصول فعال",
    );
    await expect(page.locator(".products article")).toHaveCount(4);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("filter labels, values and disclosure headings use identical computed typography and geometry", async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/browse/");
    if (width < 1024)
      await page.getByRole("button", { name: "فیلترها", exact: true }).click();
    const panel = page.locator(".filters:visible");
    await expect(panel).toHaveCount(1);
    const records = await panel.evaluate((f) =>
      [
        ...f.querySelectorAll(
          ".search-select-label,.search-select-trigger,.search-select-trigger > span,.filter-city-field > span,.filter-city-field button,.filter-group > summary,.filter-group > summary > span",
        ),
      ]
        .filter((e) => e.getBoundingClientRect().width > 0)
        .map((e) => {
          const c = getComputedStyle(e);
          return [
            c.fontFamily,
            c.fontSize,
            c.fontWeight,
            c.lineHeight,
            c.color,
          ];
        }),
    );
    expect(records.length).toBeGreaterThanOrEqual(10);
    expect(new Set(records.map((r) => JSON.stringify(r))).size).toBe(1);
    const height = await panel
      .locator(".search-select-trigger")
      .first()
      .boundingBox();
    for (const el of await panel
      .locator(".filter-city-field button,.filter-group")
      .all()) {
      const box = await el.boundingBox();
      expect(Math.abs(box!.height - height!.height)).toBeLessThanOrEqual(1);
    }
    await panel.locator(".filter-group").first().locator("summary").click();
    await expect(panel.locator(".filter-group").first()).toHaveAttribute(
      "open",
      "",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

test("support FAQ and local tickets are reachable, persistent and account isolated", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/");
  await page
    .locator("footer")
    .getByRole("link", { name: "راهنما و پشتیبانی" })
    .click();
  await expect(
    page.getByRole("heading", { name: "راهنما و پشتیبانی" }),
  ).toBeVisible();
  await page.locator(".support-faq-list summary").first().click();
  await expect(
    page.locator(".support-faq-list details").first(),
  ).toHaveAttribute("open", "");
  await page.getByRole("link", { name: "ورود به حساب" }).click();
  await chooseDemo(page, "A01");
  await expect(page).toHaveURL(/account\/$/);
  await expect(page.getByRole("button", {name:"خروج"})).toBeVisible();
  await page.goto("/support/");
  await page.getByRole("button",{name:/انتخاب موضوع:/}).click();
  await page.getByRole("option",{name:"مشکل فنی"}).click();
  await page.getByLabel("عنوان", { exact: true }).fill("ایراد ذخیره محصول");
  await page
    .getByLabel("توضیح مشکل", { exact: true })
    .fill("در هنگام ثبت آگهی مشکلی مشاهده شد.");
  await page.getByRole("button", { name: "ذخیره درخواست" }).click();
  await expect(page.locator(".support-status")).toContainText(
    "درخواست در همین مرورگر ذخیره شد",
  );
  await page.reload();
  await expect(page.locator(".support-ticket")).toHaveCount(1);
  await expect(
    page.getByText("ایراد ذخیره محصول", { exact: true }),
  ).toBeVisible();
  await page.goto("/login/");
  await chooseDemo(page, "A02");
  await expect(page).toHaveURL(/account\/$/);
  await expect(page.getByRole("button", {name:"خروج"})).toBeVisible();
  await page.goto("/support/");
  await expect(page.getByRole("button", { name: /انتخاب موضوع:/ })).toBeVisible();
  await expect(page.locator(".support-ticket")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("public pages remove redundant demo branding and hero shows six phrases per line", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("header")).not.toContainText(/نسخه[ٔ‌ ]*نمایشی/);
  await expect(page.locator("footer")).not.toContainText(/نسخه[ٔ‌ ]*نمایشی/);
  await expect(
    page.locator(".hero-phrase-stack.lead .hero-phrase-measure"),
  ).toHaveCount(6);
  await expect(
    page.locator(".hero-phrase-stack.accent .hero-phrase-measure"),
  ).toHaveCount(6);
  await expect(page.locator(".mosaic-layer.incoming").first()).toBeAttached({
    timeout: 5000,
  });
  const description = page.locator(".hero-copy > p");
  await expect(description).toHaveCSS("text-align", "center");
  const card = await page.locator(".hero-copy").boundingBox();
  const actions = await page.locator(".hero-copy .actions").boundingBox();
  expect(
    Math.abs(card!.x + card!.width / 2 - actions!.x - actions!.width / 2),
  ).toBeLessThanOrEqual(1);
});

async function chooseListingLeaf(page: import("@playwright/test").Page, value: string) { await page.locator("#leaf").click(); await page.locator('.listing-editor [role="option"][data-value="'+value+'"]').click(); }

async function chooseListingCity(page: import("@playwright/test").Page, value: string) {
  await page.locator("#city").click();
  const d = page.getByRole("dialog", { name: "انتخاب شهر" });
  await d.getByRole("searchbox").fill(value);
  await d.getByRole("radio", { name: value, exact: true }).check();
  await d.getByRole("button", { name: "تأیید شهر", exact: true }).click();
  await expect(page.locator("#city")).toHaveAttribute("data-value", value);
}

test("expanded maker photos, new catalog images and brand mark are rendered", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".toolbar .brand img")).toHaveAttribute("src","/brand-mark.svg");
  await expect.poll(()=>page.locator(".toolbar .brand img").evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("link",{name:"همه سازنده‌ها"}).click();
  await expect(page.locator(".makers-directory .maker-spot")).toHaveCount(18);
  await expect(page.locator('.makers-directory img[src="/photos/maker-M10.webp"]').first()).toBeVisible();
  await page.getByRole("searchbox",{name:"جست‌وجوی سازنده‌ها"}).fill("نام غیرقابل تطبیق ۸۹۷");
  await expect(page.getByText("سازنده‌ای پیدا نشد")).toBeVisible();
  await page.goto("/listing/?id=L37");
  const image=page.locator('img[src="/photos/9.webp"]').first();
  await expect(image).toBeVisible();
  await expect.poll(()=>image.evaluate((e:HTMLImageElement)=>e.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('img[src="/photos/maker-M10.webp"]').first()).toBeVisible();
});
test("sample conversations and requests are visible only to their two example accounts", async ({page}) => {
  for (const id of ["A10","A11"]) {
    await page.goto("/login/?intent=inbox");
    await chooseDemo(page, id);
    await expect(page).toHaveURL(/inbox\/$/);
    await expect(page.locator(".threadRow")).toHaveCount(4);
    await expect(page.locator(".inbox-open-badge")).toHaveCount(2);
    await page.locator(".threadRow").first().click();
    await expect(page.locator(".bubble").first()).toBeVisible();
    for(const role of ["sent","received"]){
      await page.goto("/requests/?view="+role);
      const rows=page.locator(".threadRow");
      await expect(rows).toHaveCount(1);
      await expect(rows).toContainText("در انتظار بررسی");
      await rows.click();
      await expect(page.locator(".order")).toBeVisible();
    }
  }
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page, "A01");
  await expect(page).toHaveURL(/inbox\/$/);
  await expect(page.locator(".threadRow")).toHaveCount(0);
  for(const role of ["sent","received"]){
    await page.goto("/requests/?view="+role);
    await expect(page.locator(".threadRow")).toHaveCount(0);
  }
});

test("mobile header hides saved link, hero description and keeps saved access", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await expect(page.locator(".toolbar .header-saved-link")).toBeHidden();
  await expect(page.locator(".hero-copy>p")).toBeHidden();
  await expect(page.locator(".market-footer .footer-mobile-saved")).toBeVisible();
  await page.setViewportSize({width:1440,height:900});
  await expect(page.locator(".toolbar .header-saved-link")).toBeVisible();
  await expect(page.locator(".hero-copy>p")).toBeVisible();
});
test("maker directory search has only one visible focus ring", async ({page}) => {
  await page.goto("/makers/");
  const input = page.locator(".makers-directory-header").getByRole("searchbox",{name:"جست‌وجوی سازنده‌ها"});
  await input.focus();
  await expect(input).toHaveCSS("box-shadow","none");
  await expect(input).toHaveCSS("outline-style","none");
  await expect(page.locator(".makers-directory-search")).toHaveCSS("outline-style","solid");
});


test("home support card is reachable on narrow and wide screens", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    const support = page.locator(".home-support-cta");
    const sellerBox = (await page.locator(".home-seller-cta").boundingBox())!;
    const supportBox = (await support.boundingBox())!;
    expect(Math.abs(sellerBox.height-supportBox.height)).toBeLessThanOrEqual(1);
    const seller=page.locator(".home-seller-cta");
    const sellerAction=seller.locator(".btn");
    const supportAction=support.locator(".section-link");
    await expect(seller).toHaveCSS("border-top-width","0px");
    await expect(support).toHaveCSS("border-top-width","0px");
    await expect(seller.locator(".home-seller-icon")).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
    await expect(support.locator(".home-support-icon")).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
    await expect(sellerAction).toHaveCSS("min-height","48px");
    await expect(supportAction).toHaveCSS("min-height","48px");
    const sa=(await sellerAction.boundingBox())!,sb=(await supportAction.boundingBox())!;
    expect(Math.abs(sa.width-sb.width)).toBeLessThanOrEqual(1);
    if(width>=768){
      expect(Math.abs(sellerBox.y-supportBox.y)).toBeLessThanOrEqual(1);
      expect(sellerBox.width/supportBox.width).toBeCloseTo(1.5,1);
      expect(supportBox.x+supportBox.width).toBeLessThan(sellerBox.x);
    }else{
      expect(Math.abs(sellerBox.width-supportBox.width)).toBeLessThanOrEqual(1);
      expect(supportBox.y).toBeGreaterThan(sellerBox.y+sellerBox.height);
    }

    await expect(support.getByRole("heading", {name:"نیاز به راهنمایی داری؟"})).toBeVisible();
    await support.getByRole("link",{name:"راهنما و پشتیبانی"}).click();
    await expect(page).toHaveURL(/support\//);
  }
});

test("numeric amount and order fields display Persian digits for Latin or Arabic input", async ({page}) => {
  await page.goto("/login/");
  await chooseDemo(page, "A02");
  await expect(page).toHaveURL(/account\//);
  await page.goto("/edit/?id=L05");
  await page.getByRole("button",{name:"ادامه",exact:true}).click();
  const amount = page.locator("#amount");
  await expect(amount).toHaveValue("۲۸۰٬۰۰۰");
  await amount.fill("250000");
  await expect(amount).toHaveValue("۲۵۰٬۰۰۰");
  await amount.fill("٢٦٠٠٠٠");
  await expect(amount).toHaveValue("۲۶۰٬۰۰۰");
  await page.goto("/request/?listing=L21");
  const qty=page.locator("#quantity"), date=page.locator("#date");
  await qty.fill("2");
  await expect(qty).toHaveValue("۲");
  await date.fill("1406/01/15");
  await expect(date).toHaveValue("۱۴۰۶/۰۱/۱۵");
});


test("catalog toolbar keeps desktop controls on one row and mobile controls edge aligned", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  for (const width of [1795,1440,1024,900,390,360,320]) {
    await page.setViewportSize({width,height:880});
    await page.goto("/browse/");
    const filter = page.locator(".catalog-tools .filter-bar button:visible");
    const category = page.locator(".catalog-categories-link");
    const sort = page.locator("#catalog-sort");
    await expect(filter).toHaveCount(1);
    await expect(sort).toBeVisible();
    const check = async () => {
      const [f,c,o] = [await filter.boundingBox(),await category.boundingBox(),await sort.boundingBox()];
      expect(f).not.toBeNull(); expect(c).not.toBeNull(); expect(o).not.toBeNull();
      expect(Math.abs(f!.y-c!.y)).toBeLessThanOrEqual(1);
      expect(f!.x).toBeGreaterThan(c!.x);
      if(width>=1024){
        expect(Math.abs(f!.y-o!.y)).toBeLessThanOrEqual(1);
        expect(c!.x).toBeGreaterThan(o!.x);
        expect(Math.abs(f!.height-o!.height)).toBeLessThanOrEqual(1);
        expect(Math.abs(c!.height-o!.height)).toBeLessThanOrEqual(1);
      } else {
        expect(Math.abs(f!.width-c!.width)).toBeLessThanOrEqual(1);
        expect(Math.abs(o!.x-c!.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(o!.x+o!.width-f!.x-f!.width)).toBeLessThanOrEqual(1);
        expect(o!.y).toBeGreaterThanOrEqual(Math.max(f!.y+f!.height,c!.y+c!.height));
      }
    };
    await check();
    if(width===320){
      await page.evaluate(()=>document.documentElement.style.fontSize="200%");
      await check();
    }
  }
});


test("searchable picker pointer hover preserves manual scroll and keyboard navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A01");
  await page.locator("#leaf").click();
  const list = page.locator(".search-select-options");
  await expect(list).toBeVisible();
  const partial = await list.evaluate((el) => {
    const first = el.querySelector<HTMLElement>("[role=option]")!;
    el.scrollTop = Math.floor(first.offsetHeight / 2);
    const rect = el.getBoundingClientRect();
    return { top: el.scrollTop, x: rect.right - 40, y: rect.top + 4 };
  });
  expect(partial.top).toBeGreaterThan(0);
  await page.mouse.move(partial.x, partial.y);
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(partial.top);
  const search = page.locator(".search-select-search input");
  await search.press("ArrowDown");
  for (let i = 0; i < 12; i++) await search.press("ArrowDown");
  await expect.poll(() => list.evaluate((el) => {
    const active = el.querySelector<HTMLElement>("[data-active=true]");
    if (!active) return false;
    const a = active.getBoundingClientRect(), b = el.getBoundingClientRect();
    return a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  })).toBe(true);
});

test("six fixed photo slots and validated clickable wizard stages", async ({ page }) => {
  await page.setViewportSize({width: 1440, height: 900});
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A03");
  const stages=page.locator(".editor-step-link");
  await expect(page.locator(".photo-slot-empty")).toHaveCount(6);
  await expect(stages.nth(2)).toBeDisabled();
  await page.keyboard.press("Tab");
  await stages.nth(1).focus();
  await expect(stages.nth(1)).toHaveCSS("outline-style","none");
  await expect(stages.nth(1).locator(".editor-step-number")).toHaveCSS("outline-style","solid");

  await stages.nth(1).click();
  await expect(page.locator(".editor-progress")).toHaveAttribute("data-step","1");
  await chooseListingLeaf(page, "textile.bag");
  await page.locator("#photos").setInputFiles(["public/photos/0-sm.webp","public/photos/1-sm.webp"]);
  await expect(page.locator(".photo-slot-filled")).toHaveCount(2);
  await expect(page.locator(".photo-slot-empty")).toHaveCount(4);
  const items=page.locator(".photo-slot-filled");
  const second=await items.nth(1).getAttribute("data-photo-key");
  await items.nth(0).dragTo(items.nth(1));
  await expect(items.first()).toHaveAttribute("data-photo-key",second!);
  await stages.nth(1).click();
  await expect(page.locator(".editor-progress")).toHaveAttribute("data-step","2");
  const titleBox=(await page.locator("#title").boundingBox())!;
  const descBox=(await page.locator(".editor-main-info-grid textarea").boundingBox())!;
  expect(descBox.y).toBeGreaterThan(titleBox.y+titleBox.height);
  expect(Math.abs(descBox.width-titleBox.width)).toBeLessThanOrEqual(1);
  const cityBox=(await page.locator(".listing-city-trigger").boundingBox())!;
  const personalBox=(await page.locator("#personal").boundingBox())!;
  expect(Math.abs(cityBox.width-personalBox.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(cityBox.y-personalBox.y)).toBeLessThanOrEqual(1);

  await page.locator("#title").fill("نمونه کیف");
  await stages.first().click();
  await expect(page.locator(".editor-progress")).toHaveAttribute("data-step","1");
  await expect(page.locator(".photo-slot")).toHaveCount(6);
  await expect(items.first()).toHaveAttribute("data-photo-key",second!);
});


test("listing category and subcategory navigate independently", async ({page}) => {
  await page.goto("/listing/?id=L05");
  const nav=page.locator(".detail-category-nav");
  await expect(nav.getByRole("link")).toHaveCount(2);
  const links=nav.getByRole("link");
  const parent=await links.first().getAttribute("href");
  const child=await links.last().getAttribute("href");
  expect(parent).toMatch(/category=/);
  expect(parent).not.toMatch(/leaf=/);
  expect(child).toMatch(/category=.*&leaf=/);
  await links.first().click();
  await expect(page).toHaveURL(/browse\/\?category=/);
  expect(new URL(page.url()).searchParams.has("leaf")).toBe(false);
  await page.goto("/listing/?id=L05");
  await links.last().click();
  await expect(page).toHaveURL(/leaf=/);
});

test("category orbit resumes after pointer and wheel interaction", async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const rail=page.locator(".category-rail");
  await rail.scrollIntoViewIfNeeded();
  const track=rail.locator(".category-track");
  await expect.poll(()=>track.evaluate(el=>el.getAnimations().length)).toBe(1);
  await rail.hover();
  await page.mouse.wheel(20,0);
  await page.mouse.move(10,10);
  await expect.poll(()=>track.evaluate(el=>el.getAnimations().length),{timeout:5000}).toBe(1);
  await expect(page.getByRole("button",{name:"توقف حرکت دسته‌ها"})).toHaveCount(1);
});

test("delayed navigation feedback appears only after delay and clears on the next route", async ({page}) => {
  await page.goto("/");
  await expect(page.locator(".market-route-progress")).toHaveCount(0);
  // Drive the same navigation-start event used by internal links and router actions.
  await page.evaluate(()=>window.dispatchEvent(new Event("market:navigation-start")));
  await expect(page.locator(".market-route-progress")).toBeVisible();
  const overlay=page.locator(".market-route-progress");
  await expect(overlay).toHaveCSS("backdrop-filter","blur(9px)");
  const card=overlay.locator(".market-initial-card");
  await expect(card).toBeVisible();
  await expect.poll(async()=>card.evaluate(e=>{
    const b=e.getBoundingClientRect();
    return Math.max(Math.abs(b.x+b.width/2-innerWidth/2),Math.abs(b.y+b.height/2-innerHeight/2));
  })).toBeLessThanOrEqual(1);

  await page.locator('a[href="/browse/"]').first().click();
  await expect(page).toHaveURL(/browse\//);
  await expect(page.locator(".market-route-progress")).toHaveCount(0);
});


test("directory searches match categories and makers and align with their first card",async({page})=>{
  for (const width of [320,768,1440]) {
    await page.setViewportSize({width,height:900});
    for(const [route,cardSelector,label] of [
      ["/categories/",".category-directory-card","جست‌وجوی دسته‌بندی‌ها"],
      ["/makers/",".maker-spot","جست‌وجوی سازنده‌ها"],
    ]){
      await page.goto(route);
      const search=page.getByRole("searchbox",{name:label});
      await expect(search).toBeVisible();
      const box=(await page.locator(".directory-search").boundingBox())!;
      const card=(await page.locator(cardSelector).first().boundingBox())!;
      const directoryHeader=page.locator(route==="/categories/"?".category-directory-header":".makers-directory-header");
      await expect(directoryHeader).toHaveCSS("position","static");
      const frame=(await directoryHeader.boundingBox())!;
      const grid=(await page.locator(route==="/categories/"?".category-directory-grid":".maker-spot-grid.expanded").boundingBox())!;
      expect(Math.abs(frame.x-grid.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(frame.width-grid.width)).toBeLessThanOrEqual(1);
      if(width>=768){const edge=route==="/categories/"?(await page.locator(".category-card-photo").first().boundingBox())!:card;expect(Math.abs(box.x-edge.x)).toBeLessThanOrEqual(1);}
      else {expect(box.x).toBeGreaterThanOrEqual(card.x);expect(box.x+box.width).toBeLessThanOrEqual(card.x+card.width);}

      const actions=page.locator(".directory-actions > a");
      expect(Math.abs((await actions.nth(0).boundingBox())!.y-(await actions.nth(1).boundingBox())!.y)).toBeLessThanOrEqual(1);
      await search.fill(route==="/categories/"?"دفتر و کارت":"نخ و نقش");
      await expect(page.locator(cardSelector)).toHaveCount(1);
      if(route==="/categories/")await expect(page.locator(".category-child-link")).toHaveCount(1);
      await search.fill("نام نامعتبر خارج از فهرست");
      await expect(page.locator(cardSelector)).toHaveCount(0);
      await page.locator(".directory-search").getByRole("button",{name:"پاک کردن جست‌وجو"}).click();
      await expect(page.locator(cardSelector).first()).toBeVisible();
    }
  }
});


test("sample product covers and all maker portraits are distinct and readable",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/browse/");
  const covers=page.locator(".products article > a:first-child > img");
  await expect(covers).toHaveCount(71);
  const urls=await covers.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("src")));
  expect(new Set(urls).size).toBe(71);
  const loaded=await covers.evaluateAll(async nodes=>Promise.all(nodes.map(async n=>{const img=n as HTMLImageElement;img.loading="eager";await img.decode();return img.naturalWidth>0;})));
  expect(loaded.every(Boolean)).toBe(true);
  await page.goto("/makers/");
  const portraits=page.locator(".makers-directory .spot-avatar img, .makers-directory img.spot-avatar");
  await expect(portraits).toHaveCount(18);
  expect(new Set(await portraits.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("src")))).size).toBe(18);
  await expect.poll(()=>portraits.evaluateAll(nodes=>nodes.every(n=>(n as HTMLImageElement).naturalWidth>0))).toBe(true);
  await page.goto("/listing/?id=L42");
  await expect(page.locator(".detail-main-photo img")).toHaveAttribute("src","/photos/28.webp");
});

test("request receipt and photo capacity preserve clear responsive hierarchy",async({page})=>{
  await page.goto("/login/?intent=account");
  await chooseDemo(page, "A10");
  await expect(page).toHaveURL(/\/account\/$/);
  await page.goto("/requests/?view=sent");
  await page.locator(".requests-row").first().click();
  const card=page.locator(".request-order-card").first();
  for (const width of [320,390,1440]){
    await page.setViewportSize({width,height:900});
    await expect(card.locator(".request-summary-facts > div")).toHaveCount(4);
    await expect(card.locator(".request-summary-total")).toBeVisible();
    await expect(card.locator(".request-summary-product strong")).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.goto("/publish/");
  const counter=page.locator(".photo-selection-count");
  await expect(counter).toBeVisible();
  await expect(counter.locator(".photo-count-segments i")).toHaveCount(6);
  const delta=await counter.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.querySelector(".photo-count-segments")!.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2);});
  expect(delta).toBeLessThanOrEqual(1);
});

test("editorial hero and unified desktop search keep header navigation usable", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".hero-copy")).toHaveCSS("border-top-width", "0px");
  await expect(page.locator(".market-header .toolbar form")).toHaveCSS("border-top-width", "1px");
  await expect(page.locator(".toolbar .city")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.getByRole("link", {name: "ذخیره‌ها", exact:true})).toBeVisible();
  for(const width of [1440, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({width, height: 900});
    const toolbar=page.locator(".market-header .toolbar");
    await expect(toolbar).toBeVisible();
    expect(await toolbar.evaluate(el=>el.scrollWidth <= el.clientWidth+2)).toBe(true);
    const search=page.getByRole("textbox", {name:"جست‌وجوی محصولات"});
    await expect(search).toBeVisible();
    const box=await search.boundingBox();
    expect(box!.width).toBeGreaterThan(65);
  }
  await page.getByRole("textbox", {name:"جست‌وجوی محصولات"}).fill("سفال");
  await page.getByRole("textbox", {name:"جست‌وجوی محصولات"}).press("Enter");
  await expect.poll(()=>new URL(page.url()).searchParams.get("q")).toBe("سفال");
});
test("listing wizard is compact and exposes actionable validation", async ({ page }) => {
  await page.setViewportSize({width: 1440,height:900});
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A01");
  const editor=page.locator(".listing-editor");
  await expect(editor).toBeVisible();
  expect((await editor.boundingBox())!.width).toBeLessThanOrEqual(800);
  await expect(editor.locator(".photo-slot")).toHaveCount(6);
  await editor.getByRole("button",{name:"ادامه"}).click();
  const summary=editor.locator(".editor-error-summary");
  await expect(summary).toBeVisible();
  await expect(summary.locator(".editor-error-count")).toHaveText(/۲/);
  await summary.locator("a[href='#leaf']").click();
  await expect(editor.locator("#leaf")).toBeFocused();
  for(const width of [768,390,320]) {
    await page.setViewportSize({width,height:820});
    expect(await editor.evaluate(el=>el.scrollWidth<=el.clientWidth+2)).toBe(true);
  }
});
test("hero banner has a reversible hover response and respects reduced motion", async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const card=page.locator(".mosaic a").first();
  const visual=card.locator(".mosaic-visual");
  await expect(visual).toHaveCSS("transform","none");
  await card.hover();
  await expect.poll(async()=>await visual.evaluate(el=>getComputedStyle(el).transform)).not.toBe("none");
  await page.mouse.move(1,1);
  await expect(visual).toHaveCSS("transform","none");
  await page.emulateMedia({reducedMotion:"reduce"});
  await card.hover();
  await expect(visual).toHaveCSS("transform","none");
  await expect(card).toHaveAttribute("href",/\/browse\/\?category=/);
});
test("desktop header focuses the unified rounded search shell without nested outlines",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const input=page.getByRole("textbox",{name:"جست‌وجوی محصولات"});
  const shell=page.locator(".toolbar form");
  await input.focus();
  await expect(shell).toHaveCSS("outline-style","solid");
  await expect(shell).toHaveCSS("outline-color","rgb(135, 64, 45)");
  await expect(input).toHaveCSS("outline-style","none");
  await expect(shell.locator(".search")).toHaveCSS("outline-style","none");
  await page.setViewportSize({width:390,height:844});
  await input.focus();
  await expect(shell).toHaveCSS("outline-style","none");
  await expect(shell.locator(".search")).toHaveCSS("outline-style","solid");
});
test("province return is the actual pointer target after scrolling cities",async({page})=>{
  for(const width of [1440,390]) {
    await page.setViewportSize({width,height:800});
    await page.goto("/");
    await page.getByRole("button",{name:/انتخاب شهر عرضه/}).click();
    const dialog=page.getByRole("dialog",{name:"انتخاب شهر"});
    await dialog.getByRole("button",{name:"استان خراسان جنوبی",exact:true}).click();
    const list=dialog.locator(".city-options");
    await list.evaluate(el=>{el.scrollTop=180;});
    const back=dialog.locator(".city-province-back");
    await expect(back).toBeVisible();
    const box=(await back.boundingBox())!;
    const x=box.x+box.width*.65,y=box.y+box.height*.5;
    expect(await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest(".city-province-back"),{x,y})).toBe(true);
    await page.mouse.click(x,y);
    await expect(dialog.getByRole("button",{name:/^استان /})).toHaveCount(31);
    await expect(dialog.getByRole("button",{name:"استان خراسان جنوبی",exact:true})).toBeFocused();
    await expect(dialog.locator(".city-selected-chips button")).toHaveCount(0);
    await dialog.getByRole("button",{name:"انصراف"}).click();
  }
});
test("category gallery uses equal image and title geometry with clear hover feedback",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/");
  const rail=page.locator(".category-rail");
  await rail.scrollIntoViewIfNeeded();
  const cards=rail.locator("a:not([aria-hidden=true])");
  await expect(cards).toHaveCount(9);
  const visuals=cards.locator(".category-visual");
  await expect(visuals).toHaveCount(9);
  const dimensions=await visuals.evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect();return [b.width,b.height]}));
  expect(dimensions.every(([w,h])=>w>=160&&Math.abs(w/h-4/3)<.04)).toBe(true);
  const labels=await cards.locator(".category-title").evaluateAll(els=>els.map(e=>e.getBoundingClientRect().height));
  expect(Math.max(...labels)-Math.min(...labels)).toBeLessThanOrEqual(1);
  await rail.hover();
  await expect.poll(()=>rail.locator(".category-track").evaluate(el=>el.getAnimations().length)).toBe(0);
  await cards.nth(2).hover();
  await expect(cards.nth(2).locator(".category-arrow")).toHaveCount(0);
  await expect.poll(()=>cards.nth(2).locator(".category-visual").evaluate(el=>getComputedStyle(el).transform)).not.toBe("none");
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:390,height:844});
  await expect(rail).toHaveCSS("scrollbar-width","none");
  expect(await rail.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
});
test("header destinations have identical active and hover tokens",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  const tokens=async()=>page.locator('.market-header .toolbar a[aria-current="page"]').evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.color,s.fontWeight,s.borderRadius]});
  await page.goto("/saved/");
  const saved=await tokens();
  await page.goto("/categories/");
  expect(await tokens()).toEqual(saved);
  const categories=page.locator('.header-categories-link');
  await categories.hover();
  expect(await tokens()).toEqual(saved);
  await page.goto("/account/");
  expect(await tokens()).toEqual(saved);
});
test("editorial product cards share borderless photo-led design across destinations",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const route of ["/","/browse/","/browse/?category=food","/maker/?id=M01"]) {
    await page.goto(route);
    const card=page.locator('.products article').first();
    await expect(card).toBeVisible();
    await expect(card).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
    await expect(card).toHaveCSS("box-shadow","none");
    await expect(card.locator(':scope > a:first-child > img')).toHaveCSS("aspect-ratio","1 / 1");
    await expect(card.locator(':scope > a:first-child > img')).toHaveCSS("object-fit","contain");
    await expect(card.locator('.save')).toHaveCSS("backdrop-filter","blur(12px)");
  }
  const card=page.locator('.products article').first();
  await card.locator('.save').click();
  await expect(card.locator('.save')).toHaveAccessibleName('حذف از ذخیره‌ها');
  await page.goto('/saved/');
  await expect(page.locator('.products article').first()).toHaveCSS('box-shadow','none');
  for(const width of [390,320]) {
    await page.setViewportSize({width,height:900});
    await page.goto('/browse/');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const first=page.locator('.products article').first();
    expect(await first.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
});
test("product cards respond softly without title underlining or shifting layout",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const route of ["/","/browse/","/browse/?category=food","/maker/?id=M01"]){
    await page.goto(route);
    const card=page.locator(".products .market-product-card:not(.preview-product-card)").first();
    const photo=card.locator(":scope > a:first-child > img");
    const title=card.locator("h3");
    await card.scrollIntoViewIfNeeded();
    await page.mouse.move(1,1);
    await expect(photo).toHaveCSS("transform","none");
    const box=await card.boundingBox();
    await title.hover();
    await expect.poll(()=>photo.evaluate(el=>getComputedStyle(el).transform)).not.toBe("none");
    await expect(title).toHaveCSS("text-decoration-line","none");
    await expect(card).toHaveCSS("box-shadow","none");
    await expect(photo).toHaveCSS("object-fit","contain");
    const hovered=await card.boundingBox();
    expect(Math.abs(hovered!.y-box!.y)).toBeLessThan(1);
    await card.locator(".card-maker").hover();
    await expect(card.locator(".maker-name")).toHaveCSS("text-decoration-line","underline");
    await expect(title).toHaveCSS("text-decoration-line","none");
    await page.mouse.move(1,1);
    await expect(photo).toHaveCSS("transform","none");
    await page.emulateMedia({reducedMotion:"reduce"});
    await title.hover();
    await expect(photo).toHaveCSS("transform","none");
    await expect(title).toHaveCSS("text-decoration-line","none");
    await page.emulateMedia({reducedMotion:"no-preference"});
  }
});

test("maker showcase is editorial and consistent across home and directory",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const route of ["/","/makers/"]){
    await page.goto(route);
    const card=page.locator(".maker-spot").first();
    await expect(card).toHaveCSS("border-top-width","0px");
    const gallery=card.locator(".spot-gallery");
    const photo=card.locator(".spot-photo").first(),img=photo.locator("img");
    const info=card.locator(".spot-info");
    await card.scrollIntoViewIfNeeded();
    await page.mouse.move(1,1);
    const [p,i,c]=await Promise.all([gallery.boundingBox(),info.boundingBox(),card.boundingBox()]);
    expect(p!.y).toBeGreaterThan(i!.y+i!.height);
    expect(p!.width/c!.width).toBeGreaterThan(.85);
    await expect(card.locator(".spot-photo")).toHaveCount(3);
    const hrefs=await gallery.locator("a").evaluateAll(els=>els.map(e=>e.getAttribute("href")));
    expect(new Set(hrefs).size).toBe(3);
    expect(hrefs.every(h=>h?.startsWith("/listing/?id="))).toBe(true);
    await expect(card.locator(".spot-product-label")).toHaveCount(0);
    await expect(card.locator(".spot-product,.spot-price")).toHaveCount(0);
    await expect(card.locator(".spot-bio")).toHaveCSS("-webkit-line-clamp","2");
    await expect(card.locator(".spot-link")).toHaveCSS("min-height","44px");
    await expect(card.locator(".spot-link")).toContainText("دیدن فروشگاه");
    const cta=card.locator(".spot-link");
    await expect(cta).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
    await expect(cta).toHaveCSS("border-top-width","0px");
    await expect(cta).toHaveCSS("justify-content","center");
    const [cb,fb]=await Promise.all([cta.boundingBox(),card.locator(".spot-footer").boundingBox()]);
    expect(cb!.width).toBeLessThan(fb!.width*.7);
    expect(Math.abs(cb!.x+cb!.width/2-fb!.x-fb!.width/2)).toBeLessThan(2);
    await expect(cta.locator("svg")).toHaveCSS("border-radius","50%");
    await expect(cta.locator("svg")).toHaveCSS("background-color","rgb(135, 64, 45)");
    await cta.hover();
    await expect.poll(()=>cta.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
    await page.mouse.move(1,1);
    await expect(cta).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
    await photo.hover();
    await expect.poll(()=>img.evaluate(el=>getComputedStyle(el).transform)).not.toBe("none");
    await page.mouse.move(1,1);
    await expect(img).toHaveCSS("transform","none");
    await page.emulateMedia({reducedMotion:"reduce"});
    await photo.hover();
    await expect(img).toHaveCSS("transform","none");
    await page.emulateMedia({reducedMotion:"no-preference"});
  }
  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:844});
    await page.goto("/makers/");
    const card=page.locator(".maker-spot").first();
    expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("home section actions align beside mobile titles without optional subtitles",async({page})=>{
  for(const width of [320,390,767,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto("/");
    const fresh=page.locator(".row").filter({has:page.getByRole("heading",{name:"تازه‌های بازار"})});
    const maker=page.locator(".maker-section-head");
    const category=page.locator(".category-rail-header");
    for(const header of [fresh,maker,category]){
      const title=header.locator("h2");
      const action=header.locator("a.section-link");
      await expect(title).toBeVisible();
      await expect(action).toBeVisible();
      if(width<768){
        const t=(await title.boundingBox())!,a=(await action.boundingBox())!;
        expect(a.x+a.width).toBeLessThanOrEqual(t.x+1);
        expect(Math.abs((a.y+a.height/2)-(t.y+t.height/2))).toBeLessThanOrEqual(3);
        expect(a.height).toBeGreaterThanOrEqual(44);
      }
    }
    if(width<768){
      await expect(fresh.locator("small")).toBeHidden();
      await expect(maker.locator("p")).toBeHidden();
    }else{
      await expect(fresh.locator("small")).toBeVisible();
      await expect(maker.locator("p")).toBeVisible();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("menu options have a distinct reversible hover cue without changing selection",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/browse/");
  await page.locator("#catalog-sort").click();
  const panel=page.locator(".catalog-sort-panel");
  const option=panel.locator('[aria-selected="false"]').first();
  const selected=panel.locator('[aria-selected="true"]');
  const color=async(loc:any)=>loc.evaluate((el:Element)=>getComputedStyle(el).backgroundColor);
  const before=await color(option),selectedColor=await color(selected);
  await option.hover();
  await expect.poll(()=>color(option)).not.toBe(before);
  await expect.poll(()=>color(option)).not.toBe(selectedColor);
  await expect(option).toHaveAttribute("aria-selected","false");
  await page.mouse.move(1,1);
  await expect.poll(()=>color(option)).toBe(before);
  await selected.hover();
  await expect.poll(()=>color(selected)).toBe(selectedColor);
  await expect(selected).toHaveAttribute("aria-selected","true");
  await page.keyboard.press("Escape");
  await page.goto("/login/?intent=publish");
  await chooseDemo(page, "A01");
  await page.locator("#leaf").click();
  const search=page.locator(".search-select-options").first();
  const candidate=search.locator('[aria-selected="false"]').nth(1);
  const idle=await color(candidate);
  await candidate.hover();
  await expect.poll(()=>color(candidate)).not.toBe(idle);
  await expect(candidate).toHaveAttribute("aria-selected","false");
  await page.mouse.move(1,1);
  await expect.poll(()=>color(candidate)).toBe(idle);
});

test("public footer uses compact borderless navigation and clear responsive grouping",async({page})=>{
  for(const width of [320,390,768,1440,1920]){
    await page.setViewportSize({width,height:900});
    await page.goto("/");
    const footer=page.locator(".market-footer");
    const brand=footer.locator(".market-footer-brand");
    const nav=footer.locator("nav");
    await footer.scrollIntoViewIfNeeded();
    await expect(nav).toHaveCount(2);
    expect(await nav.first().locator("a").evaluateAll(els=>els.map(e=>e.getAttribute("href")))).toEqual(["/browse/","/categories/","/browse/?panel=city","/saved/","/support/"]);
    expect(await nav.last().locator("a").evaluateAll(els=>els.map(e=>e.getAttribute("href")))).toEqual(["/publish/","/mine/","/account/"]);
    for(const group of await nav.all()){
      await expect(group).toHaveCSS("border-top-width","0px");
      await expect(group).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
      await expect(group.locator("h2")).toBeVisible();
      const link=group.locator("a").first();
      await expect(link).toHaveCSS("text-decoration-line","none");
      await expect(link).toHaveCSS("min-height","44px");
    }
    const main=footer.locator(".market-footer-main"),b=(await brand.boundingBox())!,n=(await nav.first().boundingBox())!,n2=(await nav.last().boundingBox())!;
    if(width>=768){
      expect(Math.abs(b.y-n.y)).toBeLessThanOrEqual(2);
      expect(Math.abs(n.y-n2.y)).toBeLessThanOrEqual(2);
      expect((await main.boundingBox())!.height).toBeLessThanOrEqual(250);
      const wrap=(await footer.locator(".market-footer-wrap").boundingBox())!;
      expect(wrap.width).toBeLessThanOrEqual(1180);
      expect(Math.abs(wrap.x+wrap.width/2-width/2)).toBeLessThanOrEqual(2);
    }else{
      expect(n.y).toBeGreaterThanOrEqual(b.y+b.height);
      expect(Math.abs(n.y-n2.y)).toBeLessThanOrEqual(2);
      await expect(footer.locator(".footer-mobile-saved")).toBeVisible();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  const link=page.locator(".market-footer nav a").first();
  await page.mouse.move(1,1);
  await expect(link).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
  await link.hover();
  await expect.poll(()=>link.evaluate(e=>getComputedStyle(e).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  await expect(link).toHaveCSS("text-decoration-line","none");
});

// UI consistency regression: actual controls, no hidden native select duplicates.
test("editorial polish: support uses the shared keyboard-operable choice", async ({page}) => {
  await page.setViewportSize({width:390,height:840});
  await page.goto("/login/");
  await chooseDemo(page, "A01");
  await expect(page).toHaveURL(/account\/$/);
  await expect(page.getByRole("button",{name:"خروج"})).toBeVisible();
  await page.goto("/support/");
  const choice=page.getByRole("button",{name:/انتخاب موضوع:/});
  await expect(choice).toBeVisible({timeout:1800});
  await choice.click();
  await page.getByRole("combobox",{name:"جست‌وجوی موضوع"}).fill("فنی");
  const option=page.getByRole("option",{name:"مشکل فنی"});
  await expect(option).toBeVisible(); await option.click();
  await expect(choice).toContainText("مشکل فنی");
  await expect(choice).toBeFocused();
  await expect(page.locator(".support-compose select")).toHaveCount(0);
});
test("editorial polish: private choice controls and missing routes look consistent", async ({page})=>{
  await page.setViewportSize({width:390,height:840});
  await page.goto("/listing/?id=does-not-exist");
  await expect(page.locator(".route-empty")).toBeVisible({timeout:1800});
  await expect(page.getByRole("link",{name:"همه محصولات"})).toBeVisible();
  await page.goto("/login/");
  await chooseDemo(page, "A01");
  await expect(page).toHaveURL(/account\/$/);
  await expect(page.getByRole("button",{name:"خروج"})).toBeVisible();
  await page.goto("/request/?listing=L05");
  await expect(page.locator(".orderForm")).toBeVisible();
  await expect(page.locator(".orderForm select")).toHaveCount(0);
  await expect(page.locator("#delivery")).toBeVisible();
  await page.goto("/maker/?id=does-not-exist");
  await expect(page.locator(".route-empty")).toBeVisible();
});
test("editorial polish: all public directories and request cards use quiet surfaces", async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/categories/");
  const card=page.locator(".category-directory-card").first();
  await expect(card).toHaveCSS("border-top-width","0px",{timeout:1800});
  await expect(card.locator(".category-directory-card-head img")).toBeVisible();
  await page.goto("/login/"); await chooseDemo(page, "A10");
  await expect(page).toHaveURL(/account\/$/);
  await expect(page.getByRole("button",{name:"خروج"})).toBeVisible();
  await page.goto("/requests/?view=sent");
  const row=page.locator(".requests-row").first();
  await expect(row).toBeVisible();
  await expect(row.locator(".requests-row-meta span").first()).toHaveCSS("flex-grow","0");
  await expect(row.locator(".requests-row-meta span").nth(1)).toHaveCSS("flex-grow","0");
});
test("editorial polish: editor choice changes dependent fields without a native menu",async({page})=>{
  await page.setViewportSize({width:320,height:840});
  await page.goto("/login/");await chooseDemo(page, "A02");
  await expect(page).toHaveURL(/account\/$/);
  await expect(page.getByRole("button",{name:"خروج"})).toBeVisible();
  await page.goto("/edit/?id=L05");
  await page.getByRole("button",{name:"ادامه",exact:true}).click();
  const control=page.locator("#kind");
  await expect(control).toHaveAttribute("data-value","fixed");
  await control.click();
  const search=page.locator(".search-select-search input:visible");
  await search.fill("توافقی");
  await search.press("Enter");
  await expect(control).toHaveAttribute("data-value","negotiable");
  await expect(control).toBeFocused();
  await expect(page.locator("#amount")).toHaveCount(0);
  await expect(page.locator(".work select")).toHaveCount(0);
  await control.click();await page.getByRole("option",{name:"ثابت",exact:true}).click();
  await expect(page.locator("#amount")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("saved directory panel geometry", async ({page})=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const id of ["L05","L21","L36"]){
    await page.goto("/listing/?id="+id);
    await page.locator(".detail .save").click();
    await expect(page.locator(".detail .save")).toHaveAttribute("aria-pressed","true");
  }
  await page.goto("/saved/");
  await expect(page.locator(".saved-hub .products article")).toHaveCount(3);
  const panel=page.locator(".saved-directory-header");
  const grid=page.locator(".saved-hub .products");
  await expect(panel.locator(".saved-controls")).toBeVisible();
  await expect(panel.locator(".saved-results-head [role=status]")).toHaveCount(1);
  await expect(panel).toHaveCSS("position","static");
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await expect(panel).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const [a,b]=await Promise.all([panel.boundingBox(),grid.boundingBox()]);
    expect(a).not.toBeNull();expect(b).not.toBeNull();
    expect(Math.abs(a!.x-b!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(a!.width-b!.width)).toBeLessThanOrEqual(1);
    const layout=await panel.locator(".saved-controls").evaluate(el=>{
      const rect=el.getBoundingClientRect();
      const search=el.querySelector(".saved-search")!.getBoundingClientRect();
      const category=el.querySelector("#saved-category")!.getBoundingClientRect();
      return {width:rect.width,search:search.width,category:category.width};
    });
    if(width<768){
      expect(Math.abs(layout.width-layout.search)).toBeLessThanOrEqual(1);
      expect(Math.abs(layout.width-layout.category)).toBeLessThanOrEqual(1);
    } else {
      expect(layout.search).toBeGreaterThanOrEqual(layout.width*.22);
      expect(layout.category).toBeGreaterThanOrEqual(layout.width*.2);
    }
  }
  expect(errors).toEqual([]);
});
test("saved floating category menu does not move products", async ({ page }) => {
  for (const id of ["L05", "L21", "L36"]) {
    await page.goto("/listing/?id=" + id);
    await page.locator(".detail .save").click();
    await expect(page.locator(".detail .save")).toHaveAttribute("aria-pressed", "true");
  }
  await page.goto("/saved/");
  const panel = page.locator(".saved-directory-header");
  const products = page.locator(".saved-hub .products");
  const trigger = page.locator("#saved-category");
  const menu = panel.locator(".search-select-floating");
  await expect(products.locator("article")).toHaveCount(3);
  await expect(panel.locator(".saved-filter-options button")).toHaveCount(3);
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({width, height: 844});
    await trigger.scrollIntoViewIfNeeded();
    const before = await Promise.all([panel.boundingBox(), products.boundingBox()]);
    await trigger.click();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("combobox")).toBeFocused();
    const after = await Promise.all([panel.boundingBox(), products.boundingBox()]);
    expect(after).toEqual(before);
    const box = await menu.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(844);
    const anchor = await trigger.boundingBox();
    expect(Math.abs(box!.x - anchor!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(box!.width - anchor!.width)).toBeLessThanOrEqual(1);
    expect(Math.min(Math.abs(box!.y - anchor!.y - anchor!.height - 6), Math.abs(anchor!.y - box!.y - box!.height - 6))).toBeLessThanOrEqual(1);
    expect(await menu.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const front = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return Boolean(front && el.contains(front));
    })).toBe(true);
    await expect(menu.getByRole("option").first()).toBeVisible();
    await menu.getByRole("combobox").press("Escape");
    await expect(trigger).toBeFocused();
    await expect(menu).toHaveCount(0);
    await trigger.click();
    await panel.locator("#saved-title").click();
    await expect(menu).toHaveCount(0);
  }
  await trigger.click();
  await menu.getByRole("combobox").press("ArrowDown");
  await menu.getByRole("combobox").press("Enter");
  await expect(trigger).toBeFocused();
  await expect(trigger).not.toHaveAttribute("data-value", "");
});

test("editorial category images and clear subcategory links", async ({ page }) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/categories/");
  const cards=page.locator(".category-directory-card");
  await expect(cards).toHaveCount(9);
  const first=cards.first();
  const image=first.locator(".category-directory-card-head img");
  const rect=(await image.boundingBox())!;
  const card=(await first.boundingBox())!;
  expect(rect.width).toBeGreaterThan(card.width*.85);
  expect(rect.height).toBeGreaterThan(130);
  await expect(first.locator(".category-child-link svg")).toHaveCount(0);
  await expect(first.locator(".category-child-link")).toHaveCount(6);
  await expect(first.locator(".category-directory-card-head")).toHaveAttribute("href","/browse/?category=food");
  await expect(first.locator(".category-child-link").first()).toHaveAttribute("href","/browse/?category=food&leaf=food.meal");
});
test("mobile category disclosure keeps search matches available", async ({ page }) => {
  for(const width of [320,390]){
    await page.setViewportSize({width,height:840});
    await page.goto("/categories/");
    const first=page.locator(".category-directory-card").first();
    const toggle=first.getByRole("button",{name:/زیردسته/});
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded","false");
    await expect(first.locator(".category-child-link").first()).toBeHidden();
    await toggle.focus();
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded","true");
    await expect(first.locator(".category-child-link").first()).toBeVisible();
    await toggle.press("Space");
    await expect(first.locator(".category-child-link").first()).toBeHidden();
    const search=page.getByRole("searchbox",{name:"جست‌وجوی دسته‌بندی‌ها"});
    await search.fill("دفتر و کارت");
    await expect(page.locator(".category-directory-card")).toHaveCount(1);
    await expect(page.getByRole("link",{name:"دفتر و کارت",exact:true})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole("link",{name:"دفتر و کارت",exact:true}).click();
    await expect(page).toHaveURL(/category=art&leaf=art.stationery/);
  }
});

test("saved and makers share the same borderless directory panel", async ({page}) => {
  for (const id of ["L05","L21","L36"]) {
    await page.goto("/listing/?id="+id);
    await page.locator(".detail .save").click();
    await expect(page.locator(".detail .save")).toHaveAttribute("aria-pressed","true");
  }
  for (const width of [1440,390]) {
    await page.setViewportSize({width,height:900});
    const metrics = async (selector:string) => page.locator(selector).evaluate(el => {
      const s=getComputedStyle(el);
      const title=getComputedStyle(el.querySelector("h1")!);
      const b=el.getBoundingClientRect();
      return {
        border:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth],
        shadow:s.boxShadow, radius:s.borderRadius, background:s.backgroundImage,
        padding:s.padding, gap:s.gap, x:b.x, width:b.width,
        titleSize:title.fontSize,titleLine:title.lineHeight,
      };
    });
    await page.goto("/makers/");
    await expect(page.locator(".maker-spot-grid article").first()).toBeVisible();
    const reference=await metrics(".makers-directory-header");
    expect(reference.border).toEqual(["0px","0px","0px","0px"]);
    expect(reference.shadow).toBe("none");
    await page.goto("/saved/");
    await expect(page.locator(".saved-hub .products article")).toHaveCount(3);
    const saved=await metrics(".saved-directory-header");
    expect(saved).toEqual(reference);
    await expect(page.locator(".saved-directory-header")).toHaveCSS("backdrop-filter","none");
  }
});


test("directory category controls match maker action geometry and card media", async ({page})=>{
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    const measure = async (route:string) => {
      await page.goto(route);
      await expect(page.locator(".directory-actions > a")).toHaveCount(2);
      return page.locator(".directory-actions > a").evaluateAll(els=>els.map(el=>{
        const b=el.getBoundingClientRect(), s=getComputedStyle(el);
        return {width:b.width,height:b.height,padding:s.padding,borderRadius:s.borderRadius};
      }));
    };
    const makers = await measure("/makers/");
    const categories = await measure("/categories/");
    expect(categories).toHaveLength(2);
    for(let i=0;i<2;i++){
      expect(Math.abs(categories[i].width-makers[i].width)).toBeLessThanOrEqual(.5);
      expect(Math.abs(categories[i].height-makers[i].height)).toBeLessThanOrEqual(.5);
      expect(categories[i].padding).toBe(makers[i].padding);
      expect(categories[i].borderRadius).toBe(makers[i].borderRadius);
    }
    const search=(await page.locator(".directory-search").boundingBox())!;
    const card=page.locator(".category-directory-card").first();
    const inner=width>=768
      ? (await card.locator(".category-card-photo").boundingBox())!
      : await card.evaluate(el=>{
          const b=el.getBoundingClientRect(),s=getComputedStyle(el);
          const left=parseFloat(s.paddingLeft)+parseFloat(s.borderLeftWidth);
          const right=parseFloat(s.paddingRight)+parseFloat(s.borderRightWidth);
          return {x:b.x+left,width:b.width-left-right};
        });
    expect(Math.abs(search.x-inner.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(search.x+search.width-inner.x-inner.width)).toBeLessThanOrEqual(1);
  }
});

test("requests heading aligns chat action and panel without overflow", async ({page}) => {
  await page.goto("/login/");
  await chooseDemo(page,"A10");
  await expect(page).toHaveURL(/account\/$/);
  await page.goto("/requests/?view=sent");
  await expect(page.locator(".requests-row")).toHaveCount(1);
  const head=page.locator(".requests-heading");
  const title=head.locator(":scope > div");
  const chat=head.locator(".requests-chat-link");
  const tabs=page.locator(".requests-role-tabs");
  await expect(chat).toHaveClass(/section-link/);
  await expect(chat).toHaveAttribute("href","/inbox/");
  for(const width of [1440,768,390,320]) {
    await page.setViewportSize({width,height:900});
    const [a,b,c]=await Promise.all([title.boundingBox(),chat.boundingBox(),tabs.boundingBox()]);
    expect(Math.abs(a!.x+a!.width-c!.x-c!.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(b!.x-c!.x)).toBeLessThanOrEqual(1);
    if(width>560) expect(Math.abs(a!.y+a!.height/2-b!.y-b!.height/2)).toBeLessThanOrEqual(1);
    else expect(b!.y).toBeGreaterThanOrEqual(a!.y+a!.height);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(chat).toHaveCSS("min-height","44px");
  }
  await chat.click();
  await expect(page).toHaveURL(/inbox\/$/);
});
test("compact request cards preserve identity, status, price and responsive actions", async ({page}) => {
  await page.goto("/login/");
  await chooseDemo(page,"A10");
  await expect(page).toHaveURL(/account\/$/);
  for (const role of ["sent","received"]) {
    await page.goto("/requests/?view="+role);
    const row=page.locator(".requests-row");
    await expect(row).toHaveCount(1);
    await expect(row.locator(".requests-thumbnail img")).toBeVisible();
    await expect.poll(()=>row.locator(".requests-thumbnail img").evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
    await expect(row.locator(".requests-person-avatar")).toBeVisible();
    await expect(row.locator(".requests-row-meta > span")).toHaveCount(2);
    await expect(row.locator(".requests-row-status .state")).toHaveCSS("border-top-width","0px");
    await expect(row.locator(".requests-card-total")).toBeVisible();
    await expect(row.locator(".requests-card-cta")).toBeVisible();
    await expect(row.locator("time")).toHaveAttribute("datetime",/\d{4}-\d{2}-\d{2}/);
    await expect(row.locator("time")).toHaveText(/[\u06F0-\u06F9]/);
    for(const width of [1440,768,390,320]){
      await page.setViewportSize({width,height:900});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await row.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
      const [card,image,copy,status,cta]=await Promise.all([row.boundingBox(),row.locator(".requests-thumbnail").boundingBox(),row.locator(".requests-row-copy").boundingBox(),row.locator(".requests-row-status").boundingBox(),row.locator(".requests-card-cta").boundingBox()]);
      expect(card!.width).toBeLessThanOrEqual(760);
      expect(image!.width).toBe(width>560?96:72);
      expect(cta!.width).toBeGreaterThanOrEqual(120);
      if(width>560) expect(status!.x+status!.width).toBeLessThanOrEqual(copy!.x);
      else expect(status!.y).toBeGreaterThanOrEqual(Math.max(copy!.y+copy!.height,image!.y+image!.height));
    }
    await row.click();
    await expect(page.locator(".order")).toBeVisible();
  }
  await page.goto("/login/");
  await chooseDemo(page,"A01");
  await expect(page).toHaveURL(/account\/$/);
  for(const role of ["sent","received"]){
    await page.goto("/requests/?view="+role);
    await expect(page.locator(".requests-empty")).toBeVisible();
    await expect(page.locator(".requests-row")).toHaveCount(0);
    for(const width of [1440,768,390,320]){
      await page.setViewportSize({width,height:900});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

test("conversation header groups real participant, account controls and product action",async({page})=>{
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page,"A10");
  await expect(page).toHaveURL(/inbox\/$/);
  const thread=page.locator(".inbox-threads .threadRow").first();
  await expect(thread).toBeVisible();
  const person=(await thread.locator(".thread-top strong").textContent())!.trim();
  await thread.click();
  await expect(page).toHaveURL(/inbox\/\?thread=/);
  const toolbar=page.locator(".conversation-toolbar");
  const context=page.locator(".conversation-context");
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await expect(toolbar.locator(".conversation-participant strong")).toHaveText(person);
    await expect(toolbar.locator(".conversation-participant")).toContainText(/گفت‌وگوی (خرید|فروش)/);
    await expect(toolbar.locator(".conversation-toolbar-actions").getByRole("button",{name:"بازگشت"})).toBeVisible();
    const change=toolbar.locator(".conversation-toolbar-actions").getByRole("link",{name:/تغییر حساب/});
    await expect(change).toBeVisible();
    await expect(change).toHaveAttribute("href",/\/login\/\?intent=inbox&thread=/);
    if(width<=480){
      const back=(await toolbar.getByRole("button",{name:"بازگشت"}).boundingBox())!;
      const switchBox=(await change.boundingBox())!;
      expect(Math.abs(back.width-switchBox.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.height-switchBox.height)).toBeLessThanOrEqual(1);
    }
    await expect(context).toHaveCSS("border-top-width","0px");
    await expect(context.locator(".conversation-product-link")).toHaveAttribute("href",/\/listing\/\?id=/);
    await expect(context.locator(".conversation-order")).toBeVisible();
    const cb=(await context.boundingBox())!, pb=(await context.locator(".conversation-product").boundingBox())!;
    const cta=(await context.locator(".conversation-order").boundingBox())!;
    expect(cta.height).toBeGreaterThanOrEqual(44);
    expect(pb.x).toBeGreaterThanOrEqual(cb.x);
    expect(cta.x).toBeGreaterThanOrEqual(cb.x);
    expect(cta.x+cta.width).toBeLessThanOrEqual(cb.x+cb.width+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if(width===1440){
      const rail=page.locator(".inbox-rail-head");
      const orders=rail.getByRole("link",{name:"درخواست‌های من"});
      await expect(orders).toHaveAttribute("href","/requests/");
      const railColors=await rail.evaluate(el=>({surface:getComputedStyle(el).backgroundColor,action:getComputedStyle(el.querySelector(".inbox-orders")!).backgroundColor}));
      expect(railColors.action).not.toBe(railColors.surface);
      expect(cb.width).toBeLessThan((await page.locator(".room").boundingBox())!.width);
    }
  }
  const action=context.locator(".conversation-order");
  const href=(await action.getAttribute("href"))!;
  const threadURL=page.url();
  const target=new URL(href,page.url());
  await action.click();
  await expect(page).toHaveURL(target.toString());
  await page.setViewportSize({width:1440,height:900});
  await page.goto(threadURL);
  await page.locator(".inbox-rail-head").getByRole("link",{name:"درخواست‌های من"}).click();
  await expect(page).toHaveURL(/requests\/$/);
});


test("owner listing actions and personalization remain compact and semantic", async ({ page }) => {
  await page.goto("/login/?intent=request&id=L05");
  await chooseDemo(page, "A02");
  await expect(page.locator("#L05")).toBeVisible();
  await page.goto("/listing/?id=L05");
  const actions = page.locator(".detail-owner-actions");
  const ownerAction = actions.locator("button");
  const personalization = page.locator(".detail .product-personalization");
  await expect(ownerAction).toBeVisible();
  await expect(personalization).toHaveAttribute("data-available", "false");
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const action = (await ownerAction.boundingBox())!;
    const actionRow = (await actions.boundingBox())!;
    expect(action.height).toBeGreaterThanOrEqual(44);
    expect(action.width).toBeLessThan(actionRow.width * 0.7);
    expect(Math.abs(action.x + action.width - actionRow.x - actionRow.width)).toBeLessThanOrEqual(1);
    const factBox = (await personalization.boundingBox())!;
    const about = (await page.locator(".detail .product-description-about").boundingBox())!;
    expect(factBox.width).toBeLessThan(about.width);
    await expect(personalization).toHaveCSS("border-top-width", "0px");
    const label = (await personalization.locator("strong").boundingBox())!;
    const state = (await personalization.locator(".product-personalization-state").boundingBox())!;
    expect(Math.abs(label.x - state.x - state.width)).toBeLessThanOrEqual(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await ownerAction.click();
  await expect(page).toHaveURL(/\/mine\/#L05$/);
  await page.goto("/listing/?id=L21");
  await expect(page.locator(".detail-actions > .btn")).toHaveCount(2);
  await expect(page.locator(".detail-owner-actions")).toHaveCount(0);
  await expect(page.locator(".detail .product-personalization")).toHaveAttribute("data-available", "true");
  await expect(page.locator(".detail .product-personalization > p")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
test("shared category menu options stay compact, aligned and keyboard accessible", async ({page}) => {
  for (const width of [320,390,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto("/browse/");
    if(width<1024) await page.locator(".filter-bar button.section-link.narrow").click();
    const filters=page.locator(".filters:visible");
    const trigger=filters.locator(".search-select-trigger").first();
    await trigger.click();
    const list=filters.locator(".search-select-options");
    const search=filters.locator(".search-select-search input");
    await expect(list).toBeVisible();
    await expect(search).toBeFocused();
    const options=list.getByRole("option");
    await expect(options).toHaveCount(10);
    const rows=await options.evaluateAll(elements=>elements.map(el=>{
      const r=el.getBoundingClientRect(), title=el.querySelector(".search-select-option-title")!.getBoundingClientRect();
      const style=getComputedStyle(el);
      return {x:r.x,y:r.y,width:r.width,height:r.height,titleRight:title.right,minHeight:style.minHeight,overflow:el.scrollWidth>el.clientWidth+1};
    }));
    expect(rows.every(r=>r.minHeight==="44px"&&!r.overflow&&r.height<85)).toBeTruthy();
    expect(new Set(rows.map(r=>r.x)).size).toBe(1);
    expect(new Set(rows.map(r=>r.width)).size).toBe(1);
    expect(rows.every((r,i)=>i===0||r.y>=rows[i-1].y+rows[i-1].height)).toBeTruthy();
    await expect(list).toHaveCSS("scrollbar-width","thin");
    await expect(options.first()).toHaveAttribute("aria-selected","true");
    await expect(options.first()).toHaveCSS("border-top-color","rgba(0, 0, 0, 0)");
    for(let i=0;i<9;i++) await search.press("ArrowDown");
    expect(await list.evaluate(el=>{
      const active=el.querySelector("[data-active=true]")!.getBoundingClientRect();
      const box=el.getBoundingClientRect();
      return active.top>=box.top-1&&active.bottom<=box.bottom+1;
    })).toBe(true);
    await search.press("Escape");
    await expect(trigger).toBeFocused();
  }
});


test("shared account notice is viewport anchored, centered and dismissed",async({page})=>{
  for(const [i,width] of [1440,768,390,320].entries()){
    await page.setViewportSize({width,height:820});
    await page.goto("/login/?intent="+(i%2?"inbox":"account"));
    await chooseDemo(page,i%2?"A11":"A10");
    await expect(page).toHaveURL(i%2?/inbox\/$/:/account\/$/);
    const notice=page.locator(".notice");
    await expect(notice).toContainText("حساب انتخاب شد");
    await expect(notice).toBeVisible();
    await expect(notice).toHaveCSS("position","fixed");
    await expect(notice).toHaveCSS("pointer-events","none");
    await expect(notice).toHaveAttribute("role","status");

    const geo=await page.evaluate(()=>{
      const n=document.querySelector(".notice")!.getBoundingClientRect();
      const h=document.querySelector("header.market-header")?.getBoundingClientRect();
      const heading=(document.querySelector(".room > .conversation-toolbar, main .account-heading, main .inbox-heading, main .requests-heading, main .saved-heading")??document.querySelector("main h1"))?.getBoundingClientRect();
      const safeHeading=heading&&heading.height>0&&heading.top>=0&&heading.bottom<innerHeight*.45?heading.bottom:0;
      return {x:n.x,w:n.width,top:n.top,header:h?.height?Math.max(0,h.bottom):safeHeading,scroll:document.documentElement.scrollWidth};
    });
    expect(Math.abs(geo.x+geo.w/2-width/2)).toBeLessThanOrEqual(1);
    expect(geo.top).toBeGreaterThanOrEqual(geo.header+8);
    expect(geo.top).toBeLessThanOrEqual(geo.header+24);
    expect(geo.scroll).toBeLessThanOrEqual(width);
    await expect(notice).toHaveAttribute("aria-atomic","true");
    await expect(notice).toBeEmpty({timeout:5000});
  }
});


test("request and support selectors open without moving neighboring form controls", async ({page}) => {
  await page.goto("/login/");
  await chooseDemo(page,"A01");
  await expect(page).toHaveURL(/account\/$/);
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    for(const spec of [
      {route:"/request/?listing=L05",scope:".request-workspace",trigger:".request-field-group .search-select-trigger",neighbor:"#quantity"},
      {route:"/support/",scope:".support-compose",trigger:"#support-topic",neighbor:"#support-subject"}
    ]){
      await page.goto(spec.route);
      const form=page.locator(spec.scope);
      await expect(form).toBeVisible();
      const triggers=form.locator(spec.trigger);
      for(const trigger of await triggers.all()){
        await trigger.scrollIntoViewIfNeeded();
        const before=await Promise.all([form.boundingBox(),page.locator(spec.neighbor).boundingBox()]);
        await trigger.click();
        const menu=form.locator(".search-select-floating");
        await expect(menu.getByRole("combobox")).toBeFocused();
        const after=await Promise.all([form.boundingBox(),page.locator(spec.neighbor).boundingBox()]);
        expect(after).toEqual(before);
        const [anchor,box]=await Promise.all([trigger.boundingBox(),menu.boundingBox()]);
        expect(Math.abs(box!.x-anchor!.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(box!.width-anchor!.width)).toBeLessThanOrEqual(1);
        expect(box!.y).toBeGreaterThanOrEqual(0);
        expect(box!.y+box!.height).toBeLessThanOrEqual(900);
        const front=await menu.evaluate(el=>{
          const box=el.getBoundingClientRect();
          const top=document.elementFromPoint(box.x+box.width/2,box.y+Math.min(box.height/2,30));
          return Boolean(top&&el.contains(top));
        });
        expect(front).toBe(true);
        await menu.getByRole("combobox").press("Escape");
        await expect(trigger).toBeFocused();
        await expect(menu).toHaveCount(0);
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

async function assertEditorFloatingMenu(page: import("@playwright/test").Page, id: string) {
  const trigger = page.locator("#" + id);
  await trigger.evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
  const geometry = () => page.locator(".listing-editor .editor-group, .listing-editor .field > input, .listing-editor .search-select-trigger, .listing-editor .listing-city-trigger").evaluateAll(els =>
    els.map(el=>{const b=el.getBoundingClientRect();return [b.x+scrollX,b.y+scrollY,b.width,b.height];}));
  const before=await geometry();
  await trigger.click();
  const menu=page.locator(".listing-editor .search-select-floating:visible");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS("position","fixed");
  await expect(menu.getByRole("combobox")).toBeFocused();
  const after=await geometry();
  expect(after).toHaveLength(before.length);
  for(let row=0;row<before.length;row++)for(let col=0;col<4;col++)expect(Math.abs(before[row][col]-after[row][col])).toBeLessThanOrEqual(1);
  const a=(await trigger.boundingBox())!,b=(await menu.boundingBox())!;
  expect(Math.abs(a.x-b.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(a.width-b.width)).toBeLessThanOrEqual(1);
  expect(Math.min(Math.abs(b.y-a.y-a.height-6),Math.abs(a.y-b.y-b.height-6))).toBeLessThanOrEqual(1);
  expect(b.y).toBeGreaterThanOrEqual(0);
  expect(b.y+b.height).toBeLessThanOrEqual((page.viewportSize()!).height+1);
  const selected=menu.getByRole("option").first();
  await expect(selected).toBeVisible();
  const options=await menu.getByRole("option").all();
  if(options.length<=3){
    expect(b.height).toBeLessThanOrEqual(240);
    for(const o of options)expect((await o.boundingBox())!.height).toBeLessThanOrEqual(54);
  }
  expect(await menu.evaluate(el=>{
    const b=el.getBoundingClientRect(), top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    return Boolean(top&&el.contains(top));
  })).toBe(true);
  await menu.getByRole("combobox").press("Escape");
  await expect(trigger).toBeFocused();
  await expect(menu).toHaveCount(0);
}

async function assertEditorFieldAlignment(page: import("@playwright/test").Page) {
  for(const ids of [["supply","kind","amount"],["unit","prepUnit","prep"],["city","personal"]]){
    const boxes=[];
    for(const id of ids){const el=page.locator("#"+id);if(await el.count())boxes.push((await el.boundingBox())!);}
    for(let idx=1;idx<boxes.length;idx++){
      const [previous,current]=[boxes[idx-1],boxes[idx]];
      if(Math.abs(previous.x-current.x)>4 && Math.abs(previous.y-current.y)<100){
        expect(Math.abs(previous.y-current.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(previous.height-current.height)).toBeLessThanOrEqual(1);
      }
    }
  }
}

test("editor aligned fields and all searchable choices open without moving siblings", async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/login/?intent=publish");
  await chooseDemo(page,"A01");
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await assertEditorFloatingMenu(page,"leaf");
  }
  await chooseListingLeaf(page,"textile.bag");
  await page.locator("#photos").setInputFiles("public/photos/1-sm.webp");
  await expect(page.locator(".photo-slot-filled")).toHaveCount(1);
  await page.locator(".editor-step-link").nth(1).click();
  await expect(page.locator(".editor-progress")).toHaveAttribute("data-step","2");
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await assertEditorFieldAlignment(page);
    for(const id of await page.locator(".listing-editor .search-select-trigger").evaluateAll(els=>els.map(e=>e.id)))await assertEditorFloatingMenu(page,id);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("edit listing uses same aligned floating editor fields",async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/login/");
  await chooseDemo(page,"A02");
  await page.goto("/edit/?id=L05");
  await page.locator(".editor-step-link").nth(1).click();
  await expect(page.locator(".editor-progress")).toHaveAttribute("data-step","2");
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});
    await assertEditorFieldAlignment(page);
    for(const id of ["supply","kind","unit","prepUnit","personal"])await assertEditorFloatingMenu(page,id);
  }
  await page.locator("#personal").click();
  await page.locator(".search-select-floating [data-value=yes]").click();
  await expect(page.locator("#personalization")).toBeVisible();
  await expect(page.locator("#personal")).toHaveAttribute("data-value","yes");
});

test("wrapped picker labels and subtitles remain inside active and selected rows", async ({page})=>{
  const verify = async (list: import("@playwright/test").Locator) => {
    const rows=await list.getByRole("option").evaluateAll(options=>options.map(el=>{
      const row=el.getBoundingClientRect();
      const title=el.querySelector(".search-select-option-title")!;
      const text=title.getBoundingClientRect();
      const children=[...title.querySelectorAll("small"),...el.querySelectorAll("svg")].map(node=>node.getBoundingClientRect());
      const walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
      const glyphs:DOMRect[]=[];
      let node;
      while(node=walker.nextNode()){
        const range=document.createRange();
        range.selectNodeContents(node);
        glyphs.push(...Array.from(range.getClientRects()));
      }
      const contains=(r:DOMRect)=>r.top>=row.top-1&&r.bottom<=row.bottom+1&&r.left>=row.left-1&&r.right<=row.right+1;
      return {top:row.top,bottom:row.bottom,height:row.height,
        detailed:!!title.querySelector("small"),
        fits:contains(text)&&children.every(contains)&&glyphs.every(contains),
        rowOverflow:el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1};
    }));
    expect(rows.every(r=>r.fits&&!r.rowOverflow)).toBeTruthy();
    expect(rows.every((r,i)=>i===0||r.top>=rows[i-1].bottom-1)).toBeTruthy();
    return rows;
  };
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await page.goto("/browse/");
    if(width<1024) await page.locator(".filter-bar button.section-link.narrow").click();
    const search=page.locator(".filters:visible .search-select-trigger").first();
    await search.click();
    const list=page.locator(".filters:visible .search-select-options");
    const rows=await verify(list);
    if(width===320) expect(rows.some(r=>r.height>44)).toBeTruthy();
    await list.getByRole("option").nth(3).hover();
    await verify(list);
    await page.locator(".filters:visible .search-select-search input").press("Escape");
  }
  await page.goto("/login/?intent=publish");
  await chooseDemo(page,"A01");
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await page.goto("/publish/");
    const trigger=page.locator("#leaf");
    await trigger.click();
    const list=page.locator(".search-select-options");
    const detailed=await verify(list);
    expect(detailed.some(r=>r.detailed&&r.height>44)).toBeTruthy();
    const choice=list.getByRole("option").nth(1);
    await choice.hover();
    await verify(list);
    await choice.click();
    await trigger.click();
    await expect(list.locator('[aria-selected="true"] small')).toHaveCount(1);
    await list.locator('[aria-selected="true"]').hover();
    await verify(list);
    await page.locator(".search-select-search input").press("Escape");
  }
});

test("compact inbox list retains role, search, unread and chat navigation",async({page})=>{
  await page.goto("/login/?intent=inbox");
  await chooseDemo(page,"A10");
  await expect(page).toHaveURL(/inbox\/$/);
  const hub=page.locator(".inbox-modern");
  await expect(hub.locator(".inbox-account-avatar")).toBeVisible();
  await expect(hub.locator(".threadRow")).toHaveCount(4);
  const roles=hub.getByRole("group",{name:"نقش در گفتگو"});
  await expect(roles.locator("button b")).toHaveCount(0);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    const controls=(await hub.locator(".inbox-controls").boundingBox())!;
    const row=(await hub.locator(".threadRow").first().boundingBox())!;
    expect(controls.height).toBeLessThan(180);
    if(width>=768)expect(row.height).toBeLessThan(115);
    await expect(hub.getByRole("searchbox",{name:"جست‌وجوی گفتگوها"})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await roles.getByRole("button",{name:"خرید",exact:true}).click();
  await expect(hub.locator(".threadRow")).toHaveCount(2);
  await roles.getByRole("button",{name:"فروش",exact:true}).click();
  await expect(hub.locator(".threadRow")).toHaveCount(2);
  await roles.getByRole("button",{name:"همه",exact:true}).click();
  const filters=hub.getByRole("group",{name:"فیلتر گفتگوها"});
  await filters.getByRole("button",{name:/خوانده‌نشده/}).click();
  await expect(hub.locator(".threadRow:not(.unread)")).toHaveCount(0);
  await filters.getByRole("button",{name:/همه وضعیت/}).click();
  const search=hub.getByRole("searchbox",{name:"جست‌وجوی گفتگوها"});
  await search.fill("کوکی پکان و دارچین");
  await expect(hub.locator(".threadRow")).toHaveCount(1);
  await hub.locator(".threadRow").click();
  await expect(page.locator(".conversation-participant strong")).toHaveText("ترانه");
});


test("internal picker search never includes required markers or clipped trailing punctuation", async ({page})=>{
  await page.goto("/login/");
  await chooseDemo(page,"A02");
  await page.goto("/edit/?id=L05");
  const check=async (id:string)=>{
    const trigger=page.locator("#"+id);
    const root=trigger.locator("..");
    const label=(await root.locator(".search-select-label").textContent())!.trim();
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const box=root.locator(".search-select-search");
    const input=box.getByRole("combobox");
    await expect(input).toBeFocused();
    const placeholder=(await input.getAttribute("placeholder"))!;
    const accessible=(await input.getAttribute("aria-label"))!;
    expect(placeholder).not.toMatch(/[*＊✱✳⁎:：]/u);
    expect(accessible).not.toMatch(/[*＊✱✳⁎:：]/u);
    expect(accessible).toContain(label.replace(/[\s*＊✱✳⁎:：]+$/u,"").trim());
    const width=(await trigger.boundingBox())!.width;
    if(width<210) expect(placeholder).toBe("جست‌وجو");
    else expect(placeholder).toBe(accessible);
    expect(await box.evaluate(el=>{
      const bounds=el.getBoundingClientRect();
      const input=el.querySelector("input")!.getBoundingClientRect();
      const icon=el.querySelector("svg")!.getBoundingClientRect();
      return [input,icon].every(r=>r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1);
    })).toBe(true);
    await input.press("Escape");
    await expect(trigger).toBeFocused();
  };
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await check("leaf");
  }
  await page.locator(".editor-step-link").nth(1).click();
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    for(const id of ["kind","unit","supply","prepUnit"])await check(id);
  }
});

test("account section actions use responsive shared pills and visibly react without layout shifts", async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto("/login/?intent=account");
  await chooseDemo(page,"A10");
  await expect(page).toHaveURL(/account\/$/);
  const controls=page.locator(".account-group-title > a");
  await expect(controls).toHaveCount(2);
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    for (const link of await controls.all()) {
      await expect(link).toHaveClass(/section-link/);
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
  for (const link of await controls.all()) {
    await link.scrollIntoViewIfNeeded();
    await page.mouse.move(0,0);
    const appearance=()=>link.evaluate(el=>({bg:getComputedStyle(el).backgroundColor,icon:getComputedStyle(el.querySelector('svg')!).transform,decoration:getComputedStyle(el).textDecorationLine,rect:el.getBoundingClientRect().toJSON()}));
    const before=await appearance();
    await link.hover();
    await expect.poll(async()=> (await appearance()).bg).not.toBe(before.bg);
    await expect.poll(async()=> (await appearance()).icon).not.toBe(before.icon);
    const after=await appearance();
    expect(after.decoration).toBe('none');
    expect(after.rect.width).toBe(before.rect.width);
    expect(after.rect.height).toBe(before.rect.height);
  }
  await controls.first().click();
  await expect(page).toHaveURL(/requests\//);
  await page.goto('/account/');
  await page.locator('.account-group-title > a[href="/publish/"]').click();
  await expect(page).toHaveURL(/publish\//);
});




test("reciprocal inbox and request actions share exact interaction tokens",async({page})=>{
  await page.goto("/login/");
  await chooseDemo(page,"A10");
  await expect(page).toHaveURL(/account\/$/);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    const read=async(route:string,selector:string)=>{
      await page.goto(route);
      const link=page.locator(selector).first();
      await expect(link).toBeVisible();
      await page.mouse.move(0,0);
      const style=()=>link.evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.color,s.borderTopWidth,s.borderRadius,s.fontSize,s.fontWeight,s.transitionProperty,s.transitionDuration,s.textDecorationLine,s.boxShadow]});
      const normal=await style();
      await link.hover(); await page.waitForTimeout(270);
      const hover=await style();
      expect(hover[0]).not.toBe(normal[0]);
      await page.mouse.move(0,0);
      await page.waitForTimeout(270);
      await page.keyboard.press("Tab");
      await link.focus();
      await expect(link).toBeFocused();
      const focus=await link.evaluate(el=>{const s=getComputedStyle(el);return [s.outlineColor,s.outlineWidth,s.outlineOffset]});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      return {normal,hover,focus};
    };
    const request=await read("/requests/",".requests-chat-link");
    const inbox=await read("/inbox/",".inbox-heading-actions .inbox-orders");
    expect(inbox).toEqual(request);
    if(width===1440){
      await page.locator(".inbox-threads .threadRow").first().click();
      await expect(page).toHaveURL(/inbox\/\?thread=/);
      const threadUrl=new URL(page.url());
      const rail=await read(threadUrl.pathname+threadUrl.search,".inbox-rail-head .inbox-orders");
      expect(rail).toEqual(request);
      await page.goto("/inbox/");
    }
  }
  await page.locator(".inbox-heading-actions .inbox-orders").click();
  await expect(page).toHaveURL(/requests\/$/);
  await page.locator(".requests-chat-link").click();
  await expect(page).toHaveURL(/inbox\/$/);
});



test("product card seller and listing remain distinct clickable and keyboard targets",async({page})=>{
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto("/browse/");
    const card=page.locator(".products .market-product-card").first();
    const product=card.locator(":scope > a:first-child");
    const maker=card.locator("a.card-maker");
    const name=maker.locator(".maker-name");
    const title=product.locator("h3");
    const makerHref=(await maker.getAttribute("href"))!;
    const productHref=(await product.getAttribute("href"))!;
    expect(makerHref).toMatch(/^\/maker\/\?id=M/);
    expect(productHref).toMatch(/^\/listing\/\?id=L/);
    await card.scrollIntoViewIfNeeded();
    await page.mouse.move(1,1);
    await expect(name).toHaveCSS("text-decoration-line","none");
    const initial=await maker.boundingBox();
    await name.hover();
    await expect(name).toHaveCSS("text-decoration-line","underline");
    await expect(name).toHaveCSS("text-underline-offset","3px");
    await expect(title).toHaveCSS("text-decoration-line","none");
    expect(await maker.boundingBox()).toEqual(initial);
    await page.mouse.move(1,1);
    await page.keyboard.press("Tab");
    await maker.focus();
    await expect(maker).toBeFocused();
    await expect(name).toHaveCSS("text-decoration-line","underline");
    await expect(maker).toHaveCSS("outline-width","2px");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new URL(makerHref,page.url()).toString());
    await page.goto("/browse/");
    await page.locator(".products .market-product-card").first().locator(":scope > a:first-child").click();
    await expect(page).toHaveURL(new URL(productHref,page.url()).toString());
  }
});
test("listing offer and maker cards share one responsive row without losing their content",async({page})=>{
  // Ready and custom supply, then authenticated owner.
  const verify=async(id:string,owner=false)=>{
    await page.goto("/listing/?id="+id);
    const detail=page.locator(".detail");
    await expect(detail.locator(".detail-offer-panel .price")).toBeVisible();
    await expect(detail.locator(".detail-offer-panel .terms")).toBeVisible();
    await expect(detail.locator(".detail-category-nav a")).toHaveCount(2);
    const maker=detail.locator(".maker-link");
    await expect(maker.locator(".detail-maker-identity strong")).toBeVisible();
    await expect(maker.locator(".detail-maker-identity small")).toBeVisible();
    await expect(maker.locator(".detail-maker-action")).toBeVisible();
    await expect(maker.locator(".detail-maker-action")).toHaveText("دیدن فروشگاه");
    await expect(maker.locator(".detail-maker-action svg")).toHaveCSS("border-radius","50%");
    await expect(maker.locator(".detail-maker-action svg")).toHaveCSS("width","28px");
    const makerHref=(await maker.getAttribute("href"))!;
    expect(makerHref).toMatch(/^\/maker\/\?id=M/);
    if(owner)await expect(detail.getByText("مدیریت آگهی",{exact:true})).toBeVisible();
    else if(id==="L36")await expect(detail.locator(".detail-offer-panel .badge")).toBeVisible();
    else await expect(detail.getByText("گفت‌وگو با سازنده",{exact:true})).toBeVisible();
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:900});
      const [grid,offer,seller]=await Promise.all([detail.locator(".detail-summary-grid").boundingBox(),detail.locator(".detail-offer-panel").boundingBox(),maker.boundingBox()]);
      if(grid!.width>=552){
        expect(Math.abs(offer!.y-seller!.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(offer!.height-seller!.height)).toBeLessThanOrEqual(1);
        expect(Math.abs(offer!.x-seller!.x)).toBeGreaterThan(250);
        const avatar=maker.locator(".detail-maker-group > img, .detail-maker-group > i");
        const profile=maker.locator(".detail-maker-action");
        const identity=maker.locator(".detail-maker-identity");
        expect((await avatar.boundingBox())!.width).toBeGreaterThanOrEqual(60);
        expect(await maker.locator(".detail-maker-identity strong").evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(17);
        const [a,b]=await Promise.all([identity.boundingBox(),profile.boundingBox()]);
        expect(b!.width).toBeLessThan(seller!.width-20);
        expect(Math.abs(b!.x+b!.width/2-seller!.x-seller!.width/2)).toBeLessThanOrEqual(1);
        expect(b!.y).toBeGreaterThanOrEqual(a!.y+a!.height);
      }else{
        expect(Math.abs(offer!.x-seller!.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(offer!.width-seller!.width)).toBeLessThanOrEqual(1);
        expect(seller!.y).toBeGreaterThanOrEqual(offer!.y+offer!.height+11);
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      expect(await maker.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
      expect(await detail.locator(".detail-offer-panel").evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
    }
    await maker.click();
    await expect(page).toHaveURL(new URL(makerHref,page.url()).toString());
  };
  await verify("L05");
  await verify("L21");
  await verify("L36");
  await page.goto("/login/");
  await chooseDemo(page,"A02");
  await expect(page).toHaveURL(/account\/$/);
  await verify("L05",true);
});

test("mine compact metrics and equal action pills preserve status and ownership controls",async({page})=>{
  await page.goto('/login/?intent=mine');
  await chooseDemo(page,'A10');
  await expect(page).toHaveURL(/mine\/$/);
  const tiles=page.locator('.mine-overview > div');
  const rows=page.locator('.mine-entry[id]');
  await expect(tiles).toHaveCount(4);
  await expect(rows).toHaveCount(4);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect((await tiles.first().boundingBox())!.height).toBeLessThan(74);
    const actions=rows.first().locator('.mine-action');
    const a=(await actions.first().boundingBox())!, b=(await actions.nth(1).boundingBox())!;
    expect(Math.abs(a.width-b.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(a.height-b.height)).toBeLessThanOrEqual(1);
    expect(a.height).toBeGreaterThanOrEqual(44);
    expect(await rows.first().locator('.mine-entry-main img').count()).toBe(1);
  }
  const initialActive=await tiles.nth(1).locator('strong').innerText();
  const row=rows.filter({has:page.locator('.mine-danger')}).first();
  const toggle=row.locator('button.mine-action');
  await toggle.click();
  await expect(row.locator('.mine-status')).toHaveClass(/mine-status-paused/);
  await expect(tiles.nth(1).locator('strong')).not.toHaveText(initialActive);
  await toggle.click();
  await expect(row.locator('.mine-status')).toHaveClass(/mine-status-active/);
  await expect(tiles.nth(1).locator('strong')).toHaveText(initialActive);
  page.once('dialog',d=>d.dismiss());
  await row.locator('.mine-danger').click();
  await expect(rows).toHaveCount(4);
  await expect(rows.first().locator('.mine-blocked-link')).toBeVisible();
});
test("draft continuation label stays on one line and remains accessible and clickable",async({page})=>{
  await page.goto("/login/?intent=edit&id=L05");
  await chooseDemo(page,"A02");
  await page.getByRole("button",{name:"ادامه",exact:true}).click();
  await expect(page.getByText("پیش‌نویس ذخیره شد",{exact:true})).toBeVisible();
  await page.goto("/mine/");
  const action=page.getByRole("link",{name:"ادامه پیش‌نویس",exact:true});
  await expect(action).toHaveCount(1);
  const label=action.locator(".mine-draft-label");
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    expect(await label.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getClientRects().length})).toBe(1);
    expect(await action.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
    expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({width:320,height:900});
  await page.evaluate(()=>document.documentElement.style.fontSize="200%");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await action.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
  await action.click();
  await expect(page).toHaveURL(/edit\/\?id=L05$/);
  await expect(page.locator("#title")).toHaveValue("شیرینی گردویی");
});

test("listing seller card uses localized hover and keyboard reaction without changing its surface or geometry",async({page})=>{
  for (const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto("/listing/?id=L05");
    const maker=page.locator(".detail .maker-link");
    const offer=page.locator(".detail-offer-panel");
    await maker.scrollIntoViewIfNeeded();
    await page.mouse.move(1,1);
    const states=()=>maker.evaluate(el=>{const a=getComputedStyle(el),n=getComputedStyle(el.querySelector(".detail-maker-identity strong")!),i=getComputedStyle(el.querySelector(".detail-maker-action svg")!);return {background:a.backgroundColor,shadow:a.boxShadow,name:n.color,icon:i.transform,outline:a.outlineWidth}});
    const normal=await states(),rect=await maker.boundingBox(),offerRect=await offer.boundingBox();
    await maker.hover();
    await expect.poll(async()=>(await states()).name).not.toBe(normal.name);
    await expect.poll(async()=>(await states()).icon).not.toBe(normal.icon);
    const hovered=await states();
    expect(hovered.background).toBe(normal.background);
    expect(hovered.shadow).not.toBe(normal.shadow);
    expect(await maker.boundingBox()).toEqual(rect);
    expect(await offer.boundingBox()).toEqual(offerRect);
    await page.mouse.move(1,1);
    await page.keyboard.press("Tab");await maker.focus();
    await expect(maker).toBeFocused();
    await expect(maker).toHaveCSS("outline-width","2px");
    expect((await states()).background).toBe(normal.background);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/maker\/\?id=M02$/);
  }
});

test("profile compact photo panels preserve visible picker and upload controls",async({page})=>{
  await page.goto('/login/?intent=profile');
  await chooseDemo(page,'A10');
  await expect(page).toHaveURL(/account\/profile\/$/);
  const panels=page.locator('.profile-media');
  await expect(panels).toHaveCount(2);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    for(const panel of await panels.all()){
      expect((await panel.boundingBox())!.height).toBeLessThan(150);
      const picker=panel.locator('.file-choice');
      expect((await picker.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expect(picker).toContainText('انتخاب عکس');
      await expect(picker).toHaveCSS('position','relative');
      await expect(panel.locator('input[type=file]')).toHaveAttribute('accept','image/png,image/jpeg,image/webp');
    }
  }
  const first=panels.first();
  const photo=first.locator('input[type=file]');
  await photo.setInputFiles({name:'camera-profile.webp',mimeType:'image/webp',buffer:await readFile('public/photos/0-sm.webp')});
  await expect(first.locator('.photoGrid img')).toBeVisible();
  await expect(first.locator('.photoGrid .actions button')).toBeVisible();
  await first.locator('.photoGrid .actions button').click();
  await expect(first.locator('.photoGrid img')).toHaveCount(0);
});
test("profile display name shares the account row on desktop without collecting new fields",async({page})=>{
  await page.goto('/login/?intent=profile');await chooseDemo(page,'A10');await expect(page).toHaveURL(/account\/profile\/$/);
  const card=page.locator('.profile-account-card');
  const media=card.locator('.profile-media'),fields=card.locator('.profile-fields');
  await expect(card.locator('input:not([type=file])')).toHaveCount(1);
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    const m=(await media.boundingBox())!, f=(await fields.boundingBox())!;
    if(width>=1024){expect(f.x+f.width).toBeLessThan(m.x);expect(Math.abs((f.y+f.height/2)-(m.y+m.height/2))).toBeLessThanOrEqual(2);}
    else{expect(f.y).toBeGreaterThan(m.y+m.height);expect(Math.abs(f.width-m.width)).toBeLessThanOrEqual(1);}
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
test("account recent request chips follow real semantic status changes without replacing the dashboard",async({page})=>{
  await page.goto('/login/?intent=account');await chooseDemo(page,'A10');await expect(page).toHaveURL(/account\/$/);
  const incoming=()=>page.locator('.dashboard-order').filter({hasText:'دریافتی از'}).first();
  const chip=()=>incoming().locator('.state');
  const signature=()=>chip().evaluate(e=>({background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,dot:getComputedStyle(e,'::before').backgroundColor,content:getComputedStyle(e,'::before').content,border:getComputedStyle(e).borderTopWidth}));
  await expect(page.locator('.dashboard-metric')).toHaveCount(4);
  await expect(chip()).toHaveClass(/pending/);
  const pending=await signature();expect(pending.content).toBe('""');expect(pending.dot).toBe(pending.color);expect(pending.border).toBe('0px');
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});await expect(chip()).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await incoming().click();await page.getByRole('button',{name:'هماهنگی بیشتر'}).click();
  await page.getByLabel('پیام مرتبط با درخواست',{exact:true}).fill('زمان دیگری مناسب است؟');
  await page.getByRole('dialog').getByText('ارسال').click();await expect(page.locator('.request-order-card .state.coordination')).toBeVisible();
  await page.goto('/account/');await expect(chip()).toHaveClass(/coordination/);const coordination=await signature();expect(coordination.background).not.toBe(pending.background);expect(coordination.dot).toBe(coordination.color);
  await incoming().click();await page.getByRole('button',{name:'پذیرش درخواست'}).click();await page.getByRole('dialog').getByText('تأیید').click();await expect(page.locator('.request-order-card .state.accepted')).toBeVisible();
  await page.goto('/account/');await expect(chip()).toHaveClass(/accepted/);const accepted=await signature();expect(accepted.background).not.toBe(coordination.background);expect(accepted.dot).toBe(accepted.color);
  await expect(page.locator('.dashboard-metric')).toHaveCount(4);
});
test("support FAQ uses native keyboard disclosure and restrained responsive rows",async({page})=>{
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto("/support/");
    const details=page.locator(".support-faq-list > details"),summary=details.first().locator("summary"),answer=details.first().locator("p"),link=details.first().locator("a");
    await expect(details).toHaveCount(5);
    await expect(summary).toBeVisible();
    await expect(summary).toHaveCSS("border-top-width","0px");
    expect((await summary.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await summary.scrollIntoViewIfNeeded();await page.mouse.move(1,1);
    const normal=await summary.evaluate(el=>getComputedStyle(el).backgroundColor);
    await summary.hover();await expect.poll(()=>summary.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(normal);
    await page.mouse.move(1,1);await page.keyboard.press("Tab");await summary.focus();
    await expect(summary).toBeFocused();
    await expect(summary).toHaveCSS("outline-width","2px");
    await page.keyboard.press("Enter");
    await expect(details.first()).toHaveAttribute("open","");
    await expect(answer).toBeVisible();await expect(link).toBeVisible();
    await expect.poll(()=>summary.evaluate(el=>getComputedStyle(el,"::after").rotate)).toBe("225deg");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.keyboard.press("Enter");
    await expect(details.first()).not.toHaveAttribute("open","");
    await expect(answer).not.toBeVisible();
    await expect.poll(()=>summary.evaluate(el=>getComputedStyle(el,"::after").rotate)).toBe("45deg");
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(summary).toHaveCSS("transition-duration","0s");
    await page.emulateMedia({reducedMotion:"no-preference"});
  }
  await page.setViewportSize({width:390,height:900});
  await page.goto("/support/");
  const first=page.locator(".support-faq-list > details").first();
  await first.locator("summary").click();
  const target=(await first.locator("a").getAttribute("href"))!;
  await first.locator("a").click();
  await expect(page).toHaveURL(new URL(target,page.url()).toString());
});
