# منشأ دارایی‌های تصویری و مجوز وابستگی‌ها

- سند [نمونه اولیه](../Design/Prototype/README.md) منشأ products.png را تصویر تولیدشده اختصاصی نمونه، نه عکس کالای واقعی یا فروشگاه خارجی، ثبت کرده است. [بنچمارک طرح‌های بعدی](Marketplace-Design-Benchmark-V3.md) نیز تولیدی بودن تصاویر نمونه و عدم کپی از سایت‌های مرجع را ثبت می‌کند.
- هر ۹ تصویر PNG شماره‌دار Prototype-Combined با فایل هم‌نام Prototype-V3 از نظر SHA-256 یکسان‌اند. در public/photos برای هر شماره نسخه WebP کامل ۴۱۸×۴۱۸ و بندانگشتی ۳۸۰×۳۸۰ موجود است. مقایسه در ابعاد ۶۴×۶۴ با Sharp نصب‌شده میانگین اختلاف قدرمطلق کانال‌های RGB بین ۱٫۴۹ تا ۲٫۸۵ واحد نشان داد، سازگار با تبدیل همین تصاویر. این بررسی، گواهی حقوقی مستقل نیست.
- عکس‌ها نمونه تولیدی‌اند و محصول یا فروشنده واقعی معرفی نمی‌کنند. ۹ تصویر بین آگهی‌های هم‌دسته مشترک است؛ بهتر است پیش از نسخه عمومی برای عنوان‌های متفاوت تصاویر مستقل و همخوان در نظر گرفته شود. هیچ عکس بیرونی از سایت‌های مرجع در این زنجیره شناسایی نشده است.
- وابستگی‌های نصب‌شده: Fontsource Vazirmatn Variable 6.0.1 با OFL-1.1، Lucide React 1.96.0 با ISC، Next و React/React DOM با MIT. متن اعلان‌های Vazirmatn و Lucide در Licenses/ نگهداری می‌شود؛ بسته‌های وابستگی از lockfile نصب می‌شوند. هنگام بازنشر خروجی استاتیک، نسخه اعلان‌های مربوط را نیز همراه آن نگه دارید.

## هش دارایی‌ها

| فایل | SHA-256 |
|---|---|
| public/photos/0-sm.webp | aa3cc61d935d7c8992c552464b86c85c5b85960a9b73a07c8fa388caa2ab0b07 |
| public/photos/0.webp | 945f882a49c607b0b7fc4466e8787d7706b640c23b3b2cd091c0cf91d49460e2 |
| public/photos/1-sm.webp | defae14d39ce55bbf6f1af48690a3edad75313effe8abc13a843d150d5d7f3da |
| public/photos/1.webp | bdd98c9b3ec3cc5950b9cb50508d3875774817381bf85e7ff06983c21fdda79f |
| public/photos/2-sm.webp | 19f2cc279c794dc0548059552f8454cd50f798c82ed62ef73ae43a9e3337ddcc |
| public/photos/2.webp | 13e82df42ba6043ca319a855f83f1ad0bebb7822e73d4cb6e30c30fd502fa269 |
| public/photos/3-sm.webp | 5d89f04e626b40e70f73280eba3ea368e6a5db8ebe7bca26c052d55b67621760 |
| public/photos/3.webp | fa7a095ce03109f090b6d75e41b07a8ab37059bd1c3e25842c4786dc88ae9d71 |
| public/photos/4-sm.webp | b2fdfcd0098d80d8f637888e87cde7ab0da79003f99b246f3c1934f7c85266ac |
| public/photos/4.webp | b7a9192916679121a8e574e441d60e2d8d926339a4bf3cb6df47050a47aa17cb |
| public/photos/5-sm.webp | 97bca2f6ca366e774ee00ca360e1bd4c5a260950f66394ae8ebee17a58fcff3d |
| public/photos/5.webp | ba1ad64d0eb9a4f46c844299ac47f2c33e03353cf1d5f590b780ea180cc55803 |
| public/photos/6-sm.webp | 6f9743a1fed46a39b7d1549cf63c80aad8be86584d84b35aef5506324d858fd0 |
| public/photos/6.webp | ef4f333f353d99cd1ed96e3387b1489dce3b7edac44af4c842565c46db5860b4 |
| public/photos/7-sm.webp | 0eeb197f5aa43c22ff5cf5aa7e52a6eb4f8d30f7f74b5d01f621757cc8641a79 |
| public/photos/7.webp | b720b72a538668c840f840532ed3bbc61f4c01174903c11d242588abc4cbecad |
| public/photos/8-sm.webp | 654900d94eee6860721a0ac0f685b557ed3f7c1c48f159c86d5faa991de2266a |
| public/photos/8.webp | 4cc0691e7980a748628b70badc748b89a6cddcee330bf2a30d942569c9c7b473 |


## تصاویر مجموعه دوم
- ۹ تصویر نمونه محصول جدید، تولیدشده برای دسته‌های محصولات خانگی، در `public/photos/9.webp` تا `17.webp` و نسخه‌های کوچک `*-sm.webp` قرار دارند. هر تصویر نماینده چهار آگهی نمونه مرتبط است؛ عکس واقعی یک فروشنده نیست.
- ۹ تصویر پرتره ساختگی برای سازنده‌های M10 تا M18 در `public/photos/maker-M10.webp` تا `maker-M18.webp` قرار دارد. این تصاویر، هویت حقیقی یا تأیید‌شده را نشان نمی‌دهند و جای عکس بارگذاری‌شده کاربر را نمی‌گیرند.
- داده‌های قدیمی دست‌نخورده‌اند؛ مهاجرت یک‌باره فقط تصاویر نمونهٔ توسعه‌ای بدون ویرایش را جایگزین می‌کند.
