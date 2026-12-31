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

## تکمیل تصاویر نمونه و نشان برند
۵۴ تصویر اختصاصی جدید برای آگهی‌های نمونه و ۹ پرترهٔ ساختگی برای سازندگان M01 تا M09 تولید و به WebP تبدیل شدند؛ نسخهٔ بندانگشتی جداگانه برای هر محصول وجود دارد. ۱۸ تصویر پایه و ۹ پرترهٔ پیشین حفظ شده‌اند. تصاویر نمونه، اشخاص واقعی یا شواهد فروش واقعی نیستند. نشان هندسی برند در SVG و PNG و آیکون مسیر برنامه به‌روزرسانی شده است.

| فایل | SHA-256 |
|---|---|
| public/photos/18.webp | 256953dc0f5d1c02951ba633b69150c58a5bf0d1db6b0a14393a9c403744abf4 |
| public/photos/18-sm.webp | 07586d3b82836971974cff19c7192cc16b474bf43145b28796462362707e895f |
| public/photos/19.webp | 8726e74382f8b9d7247078527b24173f78d2a88d845b4223e9b6efc752f5ec66 |
| public/photos/19-sm.webp | eac5d08f33d453267f26737ca8398e5d89bb5b2ad7b4516b8d46d24b3e54d982 |
| public/photos/20.webp | 90c807bbb09b2f0d96d567cdacd332121cd51c768dc2f81e71ebaba7a4d751b0 |
| public/photos/20-sm.webp | 892985f40b13d9f5cfa48384899ff98855ecb51d711a38901b2bac45e4d5776e |
| public/photos/21.webp | 6d93c7a43c2ff8ba00ec821c9a7cf1d723b8873133750a6c637de91f90f788c9 |
| public/photos/21-sm.webp | 31967bfdfa9823c85a0f911a99d0c8370a23e2b9964af4f81ea0012a396d9c89 |
| public/photos/22.webp | 3f9a77e63bb371e58ce23fd4b3ef06ecbd208640246696f0300564d562a25a80 |
| public/photos/22-sm.webp | 8996bc64f1ae80f0298faa31428ca63b99fac0218f313ef0c068bd694a98816c |
| public/photos/23.webp | 05cebb5c025ede20f3443ecfbfc96f950f7649082b8aa56783c44d36b67b7599 |
| public/photos/23-sm.webp | e947ce76fb8580951078bd608cafec883f4b37e47512f0cbe830d5616aaf74bb |
| public/photos/24.webp | ea1529731a4a97bae36e44b3dab6b1a113c81348cbf375ab9652ef0057de6080 |
| public/photos/24-sm.webp | cc205940b54ebbb1dd42c5eefbd898535294874e743ef9bda0964d1b75a3f84e |
| public/photos/25.webp | 933112c35fbd3c7b09c793e36426e9ca0229526b3b347ec90681a0d4a5098ca9 |
| public/photos/25-sm.webp | 4b43591cef169db3d48f6cca8a9f05abe86f62f74a41a8c40d70aa4ed1529254 |
| public/photos/26.webp | e76010fa586115616d1966ff0fcca47b9962610fc2f2069199421b8e1c1624f8 |
| public/photos/26-sm.webp | f975a65f5ea1242882099086348a6d51a6664274d2e116bbd0db03239416f752 |
| public/photos/27.webp | cb0c76f36c1b58c9c5c97c9d38bb5a66360cd2f8e4de8ebadf6297eeabe05d68 |
| public/photos/27-sm.webp | 3b8ac8d26bbd90b1699679e1c3c56561c1e765ee2f54ce7052f7ed7100e9b3b2 |
| public/photos/28.webp | fb3bdf317dbab22bbb9735d645022ca2a5202e215a1768f5a24da050a7231fb5 |
| public/photos/28-sm.webp | f1c23f246f597ab57ef8e1b3bbdfcee2331f78a68e60bc522a4353c11b19b696 |
| public/photos/29.webp | 93e4c85a226aa76b309c1a639b6d7c9f22474a385c0fced1073e1fba190fdd0d |
| public/photos/29-sm.webp | 4b8413188ed77c94a77acffe97faae0523f68d4c6fca9d9bea8975157c2e2eff |
| public/photos/30.webp | 37adec6ee41d20e553aedd3fea2d0d1575e9780aefbe1e19c88914af358de1e8 |
| public/photos/30-sm.webp | bbc5c596ad6872a156aa75dab761bec03068848e4d3930065866b2b874c84bda |
| public/photos/31.webp | b847bbb3080491bd88aebbdd64c4a31ca52fdb54725ed903810b271f023b0eb4 |
| public/photos/31-sm.webp | 3923c1ca17a0e1248e51e3d4509e39d97954680565067244509cc5525680ef59 |
| public/photos/32.webp | adbb6f7a295d261c9d2cf7e7975f33a80d2e82923b4ad475c115f7c6d2787ab2 |
| public/photos/32-sm.webp | bec8e57634dc97765298d88a311b676205594fa08016ac53000c36023c7caa1e |
| public/photos/33.webp | 2cce1f203d0d40e06b4ab654d88567f0f4c2b07113bf13ef7033916ac29738d5 |
| public/photos/33-sm.webp | 7766d90e4fea146c4ffee116af5b35aba59b0e31cbcfa64ac8d1d0a2e0a22a9b |
| public/photos/34.webp | 30ffc29b938966f1761c8043b4360dbfd945a9ce7a726de26fea70b63d217d3e |
| public/photos/34-sm.webp | 6216a4c31f65ff778ca657f28ca29121bfaaea04ea7e9fcc19b9070c2775ad4b |
| public/photos/35.webp | 42c0f349ef9d4ff8ee9add2994f7cb94420250b851ed10f03376290277fe1ea2 |
| public/photos/35-sm.webp | 3a2e61c971ae16068caaf3a64d23afac2811eac496f25fc5918b38a8f2cd3200 |
| public/photos/36.webp | 569dbca78b2e1696912517cd9c0511059b930facc4434dc0b520e08dd2dbe079 |
| public/photos/36-sm.webp | d300d817732dbe15639ce3713a1ffafad2dfdb8e4d0e13525f351a829848b630 |
| public/photos/37.webp | fa95fade4c807b5bb1865b23c4777c23dddfed052531fcfc582f13c5404d4b77 |
| public/photos/37-sm.webp | 5ae792c96707d580483e963e5231aeec63e933ade32e5babbac111f91e1f72cf |
| public/photos/38.webp | 73e13ed712841f70985b471c7c1ee0c2c30ac1be033efb4b9f7e9d7c1864b3e3 |
| public/photos/38-sm.webp | f410735bea31b181710b834f17769171262da99a7f0816375cd05814b465b8c9 |
| public/photos/39.webp | 0a92e57fe7e33a99be214cffd883e6a6a0ba89bedcda693ba3fd5bfc27da9595 |
| public/photos/39-sm.webp | a52f213c3e6b201d646fefbbfa911d98711d4efbf52374b90689e8e60f4a244c |
| public/photos/40.webp | 422060b2fb6852ca207643504cdc6f2f4ecef5c558bd03d6d5eff76b035f1327 |
| public/photos/40-sm.webp | a34f3a3593acd7b14a1c54441a6d9ff2e23dd478ff5b44fcc98d61f02064e281 |
| public/photos/41.webp | 7077b16a274f0ed74449c1cd0625e26bad68d910dba634a1cf2f002198718ab7 |
| public/photos/41-sm.webp | 3b6b91e030d8c9001a43cb8419f41fb8388bbb2e5a50a73ae2d160bafe891d91 |
| public/photos/42.webp | bac7a000df3d560fa803a6f4493a7f65c692573c0e362c7f8a676f558ca74334 |
| public/photos/42-sm.webp | 0fae4357a5e9a7d399caeb73404378c33024538df4ffaccd104663c47148a114 |
| public/photos/43.webp | 5da209c2acbfcf065fc43b202e9b3f36ddefc95134303a6f275b294d8f278713 |
| public/photos/43-sm.webp | 6f995f13655cbe171556ce4558eb1d7ba25caeeed2d107c898a2de210cf2668e |
| public/photos/44.webp | 2e8e8f672bf3ab62d9ececb1beb84ba4c35ae0694e7277058ba240973f9ba396 |
| public/photos/44-sm.webp | ca209239ddb513a43787086432943c7ede6871bcb5df10dd02696e262c2cdd96 |
| public/photos/45.webp | 8637db4bf94350ebe77d3c7f1f0e77d4008e7cdc0df550cfe3741580d24ef767 |
| public/photos/45-sm.webp | d230e94731ee707359ba774c411da726c86f677205b78d4d77d13a33e6f80896 |
| public/photos/46.webp | 76bc86c12e10b29c2d2621ca85c31a71a24aa73cb64094c2d0f68ad2d3ac8864 |
| public/photos/46-sm.webp | 64eb44db2343044c41794dd39a7f4eea0f1ddf20e8246930830b261903ddf078 |
| public/photos/47.webp | a562a0d549137950333a4e946bd927b744f3afa89371418364863b65e970369e |
| public/photos/47-sm.webp | b54dd55a657135752bb871ea2852145bb9043900b59279acf6463312b764e1c5 |
| public/photos/48.webp | 09e7169958ad4b1fba67c89a0d163f5002e6efef1b7408398afff4aa5fcc4097 |
| public/photos/48-sm.webp | ed680624eed3af204109bccb92aebc811dc70296056027eff91e9018e3dd4527 |
| public/photos/49.webp | b1190eddc6bfc4abe55aaa53e3bf83028964a44324573b281c1994eb37e58205 |
| public/photos/49-sm.webp | 649a8aecf37cc3c51eb84b823dd5bb8b1e52ff9b2b8844f597241b70ffdf775c |
| public/photos/50.webp | 8f2c5dc3cad188e85b7965a4a67557fbcfd18ff2b3ae74c03f488b755750aa81 |
| public/photos/50-sm.webp | 30ee51e6659a9c1461ecc51c06f3468d2ffee24f232c8126543e48582f6b5e6c |
| public/photos/51.webp | be8e7abba3f2cf4e04c94b88afad8182ab6f45cbc428fffa4e638a869064ea4c |
| public/photos/51-sm.webp | 953ed644730c18ed5584dd902349a7714779f7156b3fcdcab6cbd999f253b82c |
| public/photos/52.webp | 80661b0ebb47a0a9dbb1a753b0f6c6630bf153e76e3e157aeecdef1ed4858315 |
| public/photos/52-sm.webp | 5e1476e9f0c76f5109a1ace1848f7fb86ed9e3aaf6d024d4abb0401c044e1c11 |
| public/photos/53.webp | eb706d571ad27f3c816e01fce1f33bdeb8861e15171884cb119ab991e520c7dc |
| public/photos/53-sm.webp | 9b6e57ce8a7abd3c2c1cb21312a3efd2fa987c65436f380e47ec6234c2eb3fd4 |
| public/photos/54.webp | e9d362c49fe3d65388e07c2544ff06c5407f5865aae7208109980a335a488c27 |
| public/photos/54-sm.webp | 54e6d28400ba4b3b7987aca1bc2be9a861d194c461d24e9fdf40d69ba4f7f074 |
| public/photos/55.webp | f505757ebc6c3ac4a36dbae8de915cb31ba16a74a045a86f0523ef7bb22fe1df |
| public/photos/55-sm.webp | ffe7be2c8670924b3e8591ba588ac79578876004206e273d7ae13dfb1c23bfdf |
| public/photos/56.webp | 00394af4b37acbdff98c7bd7f10378696a8cce63144ff2368f769a3764843a30 |
| public/photos/56-sm.webp | 5bc9da80cdbb346aa36d49c6ed20aa7eeef4736ef51ba5ec40bfa1e61a450690 |
| public/photos/57.webp | cae49265133751767344614de919c180ebd6359a9077a0e5a02bf8026ceab9cd |
| public/photos/57-sm.webp | 3b938cf39e84deb1fe0d6d4e372625fff96d51d11d7cf0dc7c2a81d4e2cfb7a1 |
| public/photos/58.webp | 69e9ec99da447f7452f99dc3023b021005e394f89561a7ff4d1517c70ae271da |
| public/photos/58-sm.webp | cd384141837a61f8684bb9d732890881f05ffa7cf9f63d7617d396b956221d6b |
| public/photos/59.webp | c9e4a4d7f141655d54ec350ddee57fc889b9aa6379efc900e6be4f4eed1e7bf0 |
| public/photos/59-sm.webp | 51507258344e31b2065f9a19db5bcc9707028445147adc26043ada3b195f0799 |
| public/photos/60.webp | 411f09f1fe1dcf9a771c28a6f23f2b441a4d89c00fbe728f0580be7b20a90dc6 |
| public/photos/60-sm.webp | 366aae0a25fc63656b500840e0ba0f537aa54fe7bd229ab2f75542ac415ab48d |
| public/photos/61.webp | 3c9d21a2d0590d2f0170c4e8f3391b4cfa6edb47cf628d172f79e004c3faa879 |
| public/photos/61-sm.webp | 242b7e61cbe8380540d88efca47d830bb7a1d924e32b23a756be959b9f55631d |
| public/photos/62.webp | 7634229df02c7ff969f4d07f9216cf097c0c6473d72d2eef2c811f360f981cad |
| public/photos/62-sm.webp | af9d8877e67eaca7bd8afaf1588aed28510e31765d66241e372bdbe49eb29382 |
| public/photos/63.webp | df507894f584bde4ce21fd4a8ffbfe4adbbe05a545ae09b501cea2a322b81df3 |
| public/photos/63-sm.webp | cbc35d0b0740776151ed2281f5f75da8c1baa8f55c4e9615a6b7c09805db91eb |
| public/photos/64.webp | 370f52246a5591b0ece5a2ad8a6407a238c5176ccd9a404a38707ab8fc7af3de |
| public/photos/64-sm.webp | 106f1bc0d8c49b0b6b42ebb25a1dd7f6b2f17bcaa85c6e00988f381f45996114 |
| public/photos/65.webp | 05224737e6120c60c5187f483869b4e7e8f10e207153c0661c3d39d868a9bdce |
| public/photos/65-sm.webp | b0d97fc05a4322e64180a5e1f116692ebea086c4fe07d901f3a06f693a43e8dc |
| public/photos/66.webp | b334df7133f1a25cff73b6149aaa65563a1a84330ae5af678d294aa336d3fe4c |
| public/photos/66-sm.webp | 71c2c8df1093eec93dc585de9ee338cbba1380fa18edcdeabdf395e0445ae981 |
| public/photos/67.webp | 7b9d1180bbf45dc56a80e0cef15635e31234b3843c2bfcc3f9caf6d8241f8cca |
| public/photos/67-sm.webp | 076b8a1c0c38b58be6f05dff00dad439a38a4a9119f630d5d1c84a4be118bbd6 |
| public/photos/68.webp | ae54a7b2fa97a0750960f25625316afa0cfeb933f2b04ba3a13dbc3a6d7f0416 |
| public/photos/68-sm.webp | 36cc8e75174f7872ef3c6b5fcf21dbcf3e31a699a1dd2e49e1dd18ebed4d38c8 |
| public/photos/69.webp | ba2bbb0b9d65a8c81cc75e8fe6bb56ad41028addd2c54072d248b6e4c60e3a10 |
| public/photos/69-sm.webp | 800a79c16a6c52568a54621d32503027a539e080dc48cbe8f8bd0c85dada9ebd |
| public/photos/70.webp | c0572da4b74f2ca06b89bba674ba99c7643e266c9bd4250a3c093eeb65700bd9 |
| public/photos/70-sm.webp | 9265219324ea97f4e3cbbdac83b7167d976e1b895e0bca29c0ba256f4661997f |
| public/photos/71.webp | 13502af177ba9be17b694c89a99b65bf4ce1fd2225eb58d99146629cb288a0a3 |
| public/photos/71-sm.webp | a5a2ddab3c1e3b19ea657f1fb99b796bc37f5874ef71bc3ccfddad539ca5b282 |
| public/photos/maker-M01.webp | 1658e1551c87e86a36b57422b36b12b3ca2c0e06dbde66856ee4eee2653e796c |
| public/photos/maker-M02.webp | d4feb83f67fdfb506a31898eeca6d299ffe76372a40a27deb285870a19b5269c |
| public/photos/maker-M03.webp | 6d8f57be3af22dfcf4ada835ebf1ed40f955c63b88d610707910de91e036649c |
| public/photos/maker-M04.webp | 3ba841eb68d36e3a4a115db1a60f22eb0b5c8bccff47227c2b3bedb38f8e3e77 |
| public/photos/maker-M05.webp | 49c40a049e2593098171d16f9d3c49f09cca36e0cbb10fa2d794c73992619548 |
| public/photos/maker-M06.webp | f57b0a1d30918b14ef56bc54a213c41f9a5c89c681f58b23aec74f408308258d |
| public/photos/maker-M07.webp | a4bb09baa370f439349afb2ba325719ed1669de2073d2b09c32b8e169ae06b3e |
| public/photos/maker-M08.webp | ba8920d6efd8b79c56b9d3fdce33a0c52a6563724e6fb51ddd51bf6aef82affa |
| public/photos/maker-M09.webp | 9a1d09a7cdc4f07ca0c64ce2f0f14f4301aebe038896f3605346ca36188e5b66 |
| public/brand-mark.svg | dd2117c51be6a0d4fae7d874e673771a281ffc5c7c6a50a4551e8e52eea9628b |
| public/brand-mark.png | df06bcd6a60cb1c3e2ad8222db2872340369f620c9b4a2e3f4774b8b98a1e51f |
| src/app/icon.svg | dd2117c51be6a0d4fae7d874e673771a281ffc5c7c6a50a4551e8e52eea9628b |

## نشان نهایی
طرح انتخاب‌شده، ترکیبی از کیف خرید و فضای منفی خانه است. نشان با مسیرهای برداری طراحی شده و در قالب SVG شفاف، PNG با کیفیت و ICO چنداندازه برای تب مرورگر قرار دارد. نسخهٔ برداری آیکون Next.js با فایل نشان یکسان است. جدول هش فایل‌های نشان به نسخهٔ فعلی اشاره دارد.

| public/favicon.ico | cef32b2104e743fc53ffb13ef25c94683c11331dc74ad6c9347875dd2e8a7ff1 |

- public/photos/account-A03.webp — تصویر مصنوعی اختصاصی حساب نمونه A03 (۷۲×۷۲ پیکسل، 2874 بایت، SHA-256: 800104cffa317fbe8e3312dffa391b7bdd6f2ed5f2acfe901e288135bd6b2caf)؛ بدون استفاده از هویت واقعی.
