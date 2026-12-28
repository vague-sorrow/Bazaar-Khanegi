# توسعهٔ گفتگوها

هدف: پیدا کردن پیام و رسیدگی به درخواست، با کمترین پیچیدگی برای سازندهٔ خانگی. مدل داده، ارسال یا دریافت پیام، حساب‌های نمایشی و قرارداد سفارش تغییر نمی‌کنند.

## الهام و تصمیم
- [راهنمای پیام‌های فروشندهٔ Etsy](https://help.etsy.com/hc/en-us/articles/115015654988-How-to-Send-Messages-to-Buyers): دسته‌بندی پیام‌ها و پاسخ سریع قابل ویرایش. به‌جای برچسب‌گذاری دستی، سه فیلتر مطابق دادهٔ فعلی کافی است: همه، خوانده‌نشده، درخواست‌های باز.
- [راهنمای پیام‌های eBay](https://www.ebay.com/help/selling/selling-tools/schedule-time-away?id=4194): ارتباط با خریدار از پیام و روند درخواست. ارتباط درخواست و گفتگو در محصول خودمان روشن می‌شود، بدون ساخت قابلیت آمار فروش یا پاسخ خودکار.
- جست‌وجو در نام طرف مقابل، عنوان محصول و متن پیام‌های همین حساب؛ فیلترها و شمارندهٔ تعداد گفتگوها (نه تعداد پیام‌ها) واقعی‌اند. جست‌وجوی محلی، بدون ذخیره یا انتقال داده. تغییر حساب فیلتر و جست‌وجو را پاک می‌کند.
- برچسب خوانا برای درخواست باز و نقش کاربر، دسترسی مستقیم سازنده به کارت درخواست؛ پیش‌نویس پاسخ سریع فقط در محل نوشتن قرار می‌گیرد و نیاز به ارسال صریح دارد.

## آزمون رگرسیون
۱. حساب A03 را از مسیر /login/?intent=inbox برگزینید، در /inbox/?listing=L21 پیام «جلد آبی سفارشی» ارسال کنید و به /inbox/ برگردید.
۲. از /inbox/?listing=L05 یک پیام متفاوت ارسال کنید. در صندوق دو گفتگو دیده شوند؛ جست‌وجوی «جلد آبی» فقط گفتگو اول را نشان دهد. متن ناموجود «نمونهٔ پیدا نشد» فهرست خالیِ قابل بازگردانی بدهد.
۳. با حذف جست‌وجو، تعداد گفتگوها به حالت اولیه برگردد. فیلتر خوانده‌نشده برای دو پیام ارسالیِ خود خالی است؛ پس از تغییر حساب به طرف مقابل، گفتگوهای مرتبط به همان حساب نمایش داده شوند و شمارندهٔ خوانده‌نشده فقط گفتگوهایی با پیام خوانده‌نشده را بشمارد.
۴. در سناریوی مستقل با حساب A01 برای محصول L05 درخواست ایجاد کنید؛ فیلتر درخواست‌های باز دقیقاً همان گفتگو را پیدا کند. با تغییر به حساب دریافت‌کننده، «بررسی درخواست» کارت درست را متمرکز کند؛ پس از رد، لغو یا پذیرش، گفتگو از فیلتر درخواست باز خارج شود.
۵. در حساب دریافت‌کننده پاسخ سریع را انتخاب و سپس ویرایش کنید؛ پیش از کلیک ارسال پیام جدیدی نباید اضافه شود. از حساب دیگری و لینک مستقیم گفتگو، متن حساب قبلی نباید دیده شود.
۶. در عرض‌های ۳۲۰، ۳۹۰، ۷۶۸ و ۱۴۴۰، و عرض ۳۲۰ با متن ۲۰۰٪، وضعیت فعال، کنترل‌های جست‌وجو و فیلتر و ارسال خوانا باشند و سرریز افقی نداشته باشند.

## نمونهٔ تست Playwright برای اضافه‌شدن به فایل یکپارچهٔ تست

```ts
test("inbox: local search, unread filter, quick reply and account isolation", async ({ page }) => {
  await page.goto("/login/?intent=inbox");
  await page.getByRole("button", { name: /A03/ }).click();
  await expect(page.locator(".inbox-empty")).toBeVisible();
  for (const [listing, message] of [["L21", "جلد آبی سفارشی"], ["L05", "بسته بزرگ گردو"]]) {
    await page.goto("/inbox/?listing=" + listing);
    await page.getByLabel("متن پیام").fill(message);
    await page.getByRole("button", { name: "ارسال", exact: true }).click();
    await expect(page.locator(".timeline")).toContainText(message);
    await expect(page.getByLabel("متن پیام")).toHaveValue("");
  }
  await page.goto("/inbox/");
  const rows = page.locator(".threadRow");
  await expect(rows).toHaveCount(2);
  const search = page.getByLabel("جست‌وجوی گفتگوها");
  await search.fill("جلد آبي"); // normalized Arabic yeh
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("جلد آبی سفارشی");
  await search.fill("مورد ناموجود");
  await expect(rows).toHaveCount(0);
  await expect(page.getByText("گفتگویی با این جست‌وجو پیدا نشد.")).toBeVisible();
  await page.getByRole("button", { name: "پاک کردن جست‌وجو" }).click();
  await expect(search).toBeFocused();
  await expect(rows).toHaveCount(2);
  await page.getByRole("button", { name: /^خوانده‌نشده/ }).click();
  await expect(rows).toHaveCount(0);
  await page.getByRole("button", { name: "نمایش همهٔ گفتگوها" }).click();
  await expect(rows).toHaveCount(2);
  await page.goto("/login/?intent=inbox");
  await page.getByRole("button", { name: /A01/ }).click();
  await expect(rows).toHaveCount(1);
  await page.goto("/inbox/?filter=unread");
  await expect(page.getByRole("button", { name: /^خوانده‌نشده/ })).toHaveAttribute("aria-pressed", "true");
  await expect(rows).toHaveCount(1);
  await rows.click();
  await page.getByRole("button", { name: "سلام و خوشامدگویی" }).click();
  await expect(page.getByLabel("متن پیام")).toHaveValue(/سلام، ممنون/);
  await expect(page.locator(".bubble")).toHaveCount(1);
  await page.getByLabel("متن پیام").fill("پاسخ قابل‌ویرایش");
  await page.getByRole("button", { name: "ارسال", exact: true }).click();
  await expect(page.locator(".timeline")).toContainText("پاسخ قابل‌ویرایش");
  await page.goto("/login/?intent=inbox");
  await page.getByRole("button", { name: /A02/ }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows).not.toContainText("جلد آبی سفارشی");
});
test("inbox: actionable request and filter follows status", async ({ page }) => {
  await page.goto("/listing/?id=L05");
  await page.getByRole("link", { name: "درخواست سفارش" }).click();
  await page.getByRole("button", { name: /A01/ }).click();
  await page.getByLabel("مقدار").fill("۲");
  await page.getByRole("button", { name: "مرور درخواست" }).click();
  await page.getByRole("button", { name: "ثبت درخواست سفارش" }).click();
  await expect(page.locator(".order")).toBeVisible();
  await page.goto("/inbox/?filter=open");
  await expect(page.getByRole("button", { name: /^درخواست‌های باز/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".threadRow")).toHaveCount(1);
  await expect(page.locator(".inbox-open-badge")).toContainText("درخواست ارسال‌شده");
  await page.goto("/login/?intent=inbox");
  await page.getByRole("button", { name: /A02/ }).click();
  await expect(page.locator(".inbox-open-badge")).toContainText("درخواست برای بررسی");
  await page.locator(".threadRow").click();
  await page.getByRole("link", { name: "بررسی درخواست دریافتی" }).click();
  await expect(page.locator(".order")).toBeFocused();
  await page.getByRole("button", { name: "پذیرش درخواست" }).click();
  await page.getByRole("dialog").getByText("تأیید").click();
  await expect(page.locator(".order")).toContainText("پذیرفته‌شده");
  await page.goto("/inbox/?filter=open");
  await expect(page.locator(".threadRow")).toHaveCount(0);
  await page.getByRole("button", { name: "نمایش همهٔ گفتگوها" }).click();
  await expect(page.locator(".threadRow")).toHaveCount(1);
});
```

## وضعیت بررسی
- TypeScript با `tsc --noEmit --incremental false` موفق بود.
- اجرای اولیهٔ مرورگر روی خروجی قدیمی localhost پیش از رسیدن به فیلد پیام timeout شد؛ نتیجهٔ معتبر RED به حساب نمی‌آید. تست رفتاری و بررسی بصری نسخهٔ نهایی باید پس از build هماهنگ‌شده با تغییرات دیگر انجام شوند.

- اجرای دوبارهٔ RED با انتظار برای ورود: A03 وارد شد، پیام در L21 ثبت شد، یک گفتگو در صندوق نسخهٔ قبلی وجود داشت، شمار ورودی جست‌وجو صفر بود و locator جست‌وجو پس از ۳ ثانیه timeout شد. این بار شکست دقیقاً به دلیل نبود قابلیت جدید بود.

- GREEN: روی نسخهٔ یکپارچه و مرورگر Chrome ایزوله، سناریوی اول کامل پاس شد (دو گفتگوی حقیقی دمو، جست‌وجوی فارسی/عربی، فیلتر خوانده‌نشده، بازگشت از حالت بی‌نتیجه، پاسخ سریع قابل ویرایش، حفظ جداسازی حساب‌ها). عرض‌های ۳۲۰، ۳۹۰، ۷۶۸ و ۱۴۴۰ و متن ۲۰۰٪ در عرض ۳۲۰ بدون سرریز افقی بودند.
- در اجرای اولیهٔ سناریوی دوم خطای بارگذاری یک chunk در سرور محلی رخ داد؛ در اجرای مستقل بعدی با سرور موقت random-port روی خروجی یکپارچه، سناریوی دوم کامل پاس شد (درخواست باز، نقش فرستنده/گیرنده، CTA سازنده و فوکوس کارت موجود، پذیرش و حذف از فیلتر باز، حفظ در فهرست همه؛ چهار عرض بدون سرریز).
- نتیجهٔ کل suite یکپارچهٔ گزارش‌شده: ۵۸ از ۵۹ موفق، تنها نقص قبلی بازگشت سریع مرورگر خارج از این بخش باقی مانده است.
- تصاویر: `Research/inbox-expansion/list-320.png`، `list-320-large.png`، `list-1440.png`، `request-320.png` و `request-1440.png`. در بازبینی تصویری، جهت placeholder جست‌وجوی خالی اصلاح شد؛ هنگام تایپ، جهت متن همچنان خودکار است. این اصلاح یک‌خطی CSS باید در build نهایی یکپارچه شود.
