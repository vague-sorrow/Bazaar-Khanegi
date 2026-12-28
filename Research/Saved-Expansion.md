# بازبینی و توسعهٔ ذخیره‌شده‌ها

## منابع و تصمیم‌ها

- [راهنمای علاقه‌مندی‌ها و مجموعه‌های Etsy](https://help.etsy.com/hc/en-us/articles/115015439627-How-to-Keep-Track-of-Items-and-Shops-You-Love?segment=shopping) برای نگه‌داشتن محصولات دلخواه و نمایش مجدد آن‌ها.
- [راهنمای My eBay](https://www.ebay.com/help/selling/selling/ebay-profile-page?id=5185) برای الگوی فهرست پیگیری یکپارچه و دسترسی از حساب.

هدف، فهرست خصوصی ساده و قابل فهم است، نه بازتولید ظاهر یا همهٔ امکانات خارجی. گزینه‌ها از دادهٔ واقعی همین نسخه محاسبه می‌شوند.

## قابلیت‌ها و معیارها

- شمارش واقعی آگهی‌های ذخیره‌شده برای حساب فعال/مهمان، دسترسی آسان به کشف محصولات، و توضیح حریم خصوصی مرورگر؛ هیچ وضعیت خرید یا ذخیره‌شده‌ای در سرور ادعا نمی‌شود.
- جست‌وجوی آنی نام محصول، نام سازنده، شهر و دسته؛ متن فارسی و عربی با نرمال‌سازی موجود، چند واژه با شرط همزمان.
- فیلتر وضعیت مستقل از جست‌وجو: همه، در حال عرضه، موقتاً ناموجود، حذف‌شده؛ شمارنده‌های واقعی کل ذخیره‌ها.
- فیلتر دسته‌بندی فقط از دسته‌های موجود در فهرست (به‌علاوهٔ دسته انتخاب‌شده تا امکان پاک‌کردن آن بماند). اگر یک دسته یا کمتر باشد و کاربر فیلتری اعمال نکرده، از نمایش بی‌دلیل فیلتر جلوگیری می‌شود.
- نتیجه شمار واقعی، تفکیک حالت فهرست واقعاً خالی از حالت بی‌نتیجه جست‌وجو، و یک اقدام برای پاک‌کردن همه فیلترها. فیلترها با تغییر حساب ریست می‌شوند و ذخیره‌سازی جدیدی ندارند.
- کارت‌های موجود از کامپوننت Products استفاده می‌کنند؛ قلب حذف/اضافه همان Save است. آگهی حذف‌شده فقط پیام عمومی و دکمه حذف از فهرست دارد؛ هیچ نام، عکس یا قیمت حذف‌شده‌ای افشا نمی‌شود. تغییر حساب/مهمان و ادغام ذخیره‌ها در منطق قبلی باقی مانده‌اند.
- موبایل، RTL، متن قابل بزرگ‌نمایی، فوکوس مشخص، برچسب خوانا، کنترل انتخابی با aria-pressed و رنگ آجری. اندازه و نسبت عکس محصول دستکاری نشده‌اند.

## آزمون مرورگر پیشنهادی (به فایل آزمون سراسری اضافه شود)

```ts
test("saved: find, filter, clear, remove and 320px", async ({ page }) => {
  for (const id of ["L05", "L21", "L36"]) {
    await page.goto("/listing/?id=" + id);
    await page.locator(".detail .save").click();
    await expect(page.locator(".detail .save")).toHaveAttribute("aria-pressed", "true");
  }
  await page.goto("/saved/");
  await expect(page.locator(".saved-hub .products article")).toHaveCount(3);
  const search = page.getByRole("searchbox", { name: "جست‌وجو در ذخیره‌شده‌ها" });
  await search.fill("دفتر");
  await expect(page.locator("#card-L21")).toBeVisible();
  await expect(page.locator("#card-L05")).toHaveCount(0);
  await search.fill("نام محصول وجود ندارد 987");
  await expect(page.getByText("آگهی مطابق این فیلترها پیدا نشد.")).toBeVisible();
  await page.getByRole("button", { name: "نمایش همه ذخیره‌شده‌ها" }).click();
  const status = page.getByRole("group", { name: "وضعیت آگهی" });
  await status.getByRole("button", { name: /موقتاً ناموجود/ }).click();
  await expect(page.locator("#card-L36")).toBeVisible();
  await expect(page.locator(".saved-hub .products article")).toHaveCount(1);
  await status.getByRole("button", { name: /^همه/ }).click();
  const cat = page.getByRole("group", { name: "دسته‌بندی ذخیره‌شده‌ها" });
  await cat.getByRole("combobox", { name: "دسته‌بندی ذخیره‌شده‌ها" }).selectOption({label:"کیک، شیرینی و نان"});
  await expect(page.locator("#card-L05")).toBeVisible();
  await expect(page.locator("#card-L21")).toHaveCount(0);
  await page.getByRole("button", { name: "پاک‌کردن فیلترها" }).click();
  await page.setViewportSize({ width: 320, height: 900 });
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  expect(await page.locator(".saved-hub").evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy();
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await page.locator(".saved-hub .products article", { has: page.locator("#card-L36") }).getByRole("button", { name: "حذف از ذخیره‌ها" }).click();
  await expect(page.locator("#card-L36")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".saved-hub .products article")).toHaveCount(2);
});
```

آزمون‌های قبلی جداسازی حساب، ادغام مهمان، حذف آگهی و حذف قلب همچنان باید بدون تغییر معیار پذیرش اجرا شوند. اجرای نهایی به ساخت یکپارچهٔ همه اصلاحات وابسته است.
در مرور بصری نسخهٔ یکپارچه روی موبایل، انتخاب دسته به منوی جمع‌وجور هماهنگ با تم کنترل‌ها منتقل شد تا محصولات زودتر دیده شوند؛ معیار فیلتر بدون تغییر پابرجاست.
