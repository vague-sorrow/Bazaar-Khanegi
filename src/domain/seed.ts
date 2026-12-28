import type { Account, Catalog, Attributes, Listing, Unit } from "./types.ts";
import { expansion } from "./seed-expansion.ts";
export const accounts: Account[] = [
  { id: "A01", displayName: "نازنین", makerId: "M01" },
  { id: "A02", displayName: "مهتاب", makerId: "M02" },
  { id: "A03", displayName: "سامان" },
  { id: "A10", displayName: "آیلین", makerId: "M11" },
  { id: "A11", displayName: "ترانه", makerId: "M15" },
];
const businesses = [
  ["دفتر و نقش", "تهران", "دفترهای دست‌دوز با جلد پارچه‌ای می‌سازم."],
  ["شیرینی‌پزی مهتاب", "تهران", "شیرینی‌های سنتی را در بسته‌های کوچک آماده می‌کنم."],
  ["نخ و نقش", "اصفهان", "دوخت و گلدوزی با پارچه‌های طبیعی."],
  ["دست‌سازه‌های رعنا", "تهران", "زیورآلات سبک برای استفادهٔ روزمره."],
  ["خاک و رنگ", "کاشان", "سفال‌های کوچک را روی چرخ شکل می‌دهم."],
  ["چاشنی خانه", "شیراز", "طعم‌های فصلی با دستورهای خانوادگی."],
  ["کارگاه روشن", "رشت", "شمع‌های دست‌ساز با رایحه‌های ملایم."],
  ["گلخانه آوا", "کرج", "تکثیر و پرورش گیاهان آپارتمانی."],
  ["عروسک‌های نیکی", "مشهد", "عروسک‌های بافتنی با کاموای رنگی."],
];
const dims = { length: 21, width: 15 };
import { categories } from "./categories.ts";
type Row = [string, string, string, number | null, Attributes, Unit?];
const rows: Row[] = [
  [
    "pickle",
    "ترشی مخلوط خانگی",
    "سبزیجات ترد در سرکه انگور، در شیشه دربسته.",
    185,
    {
      ingredients: "گل‌کلم، هویج، سرکه",
      weight: { value: 500, unit: "g" },
      allergens: { status: "none" },
      storage: "در یخچال",
    },
    "pack",
  ],
  [
    "pickle",
    "ترشی بادمجان شکم‌پر",
    "بادمجان ریز با مغز گردو و سبزی معطر.",
    220,
    {
      ingredients: "بادمجان، گردو، سرکه",
      weight: { value: 1, unit: "kg" },
      allergens: { status: "present", names: ["گردو"] },
    },
    "kg",
  ],
  [
    "pickle",
    "شور پاییزی",
    "خیار و گل‌کلم در آب نمک و ترخون.",
    145,
    { ingredients: "خیار، گل‌کلم، ترخون", servings: 4 },
    "pack",
  ],
  [
    "pickle",
    "ترشی کلم قرمز",
    "کلم خلالی در سرکه سیب، همراه غذا.",
    130,
    { ingredients: "کلم، سرکه", weight: { value: 350, unit: "g" }, shelf: 30 },
    "pack",
  ],
  [
    "dry",
    "شیرینی گردویی",
    "شیرینی با مغز گردو و بافت نرم، مناسب پذیرایی کنار چای.",
    280,
    {
      ingredients: "گردو، سفیده تخم‌مرغ، شکر",
      count: 12,
      flavor: ["گردویی"],
      allergens: { status: "present", names: ["گردو", "تخم‌مرغ"] },
    },
    "pack",
  ],
  [
    "cookie",
    "کوکی شکلاتی",
    "کوکی با تکه‌های شکلات تلخ.",
    190,
    { ingredients: "آرد، کره، شکلات", count: 6, flavor: ["شکلاتی"], allergens: { status: "unknown" } },
    "pack",
  ],
  [
    "dry",
    "شیرینی نخودچی",
    "شیرینی قالبی با عطر هل.",
    320,
    {
      ingredients: "آرد نخودچی، هل، شکر",
      weight: { value: 1, unit: "kg" },
      flavor: ["هل", "زعفران"],
      allergens: { status: "none" },
    },
    "kg",
  ],
  [
    "dessert",
    "کیک ۲ نفره",
    "کیک کوچک برای جشن‌های دونفره با نوشته دلخواه.",
    null,
    {
      ingredients: "آرد، شیر، تخم‌مرغ",
      servings: 2,
      flavor: ["وانیل", "شکلاتی"],
      design: "نوشته روی کیک",
    },
  ],
  [
    "bag",
    "کیف پارچه‌ای گلدوزی‌شده",
    "کیف خرید با دسته بلند و طرح گل‌های صحرایی.",
    390,
    { material: "کتان", color: ["کرم", "سبز"] },
  ],
  ["bag", "ساک خرید پارچه‌ای", "ساک سبک تاشو با دوخت تقویت‌شده.", 180, { material: "متقال" }],
  [
    "clothing",
    "مانتوی تابستانی",
    "جلو باز با دو جیب روی لباس.",
    950,
    { material: "کتان", size: ["EU 38", "EU 40"], color: ["آبی", "کرم"] },
  ],
  ["knit", "شال گردن بافتنی", "بافت کشباف نرم و دو رو.", 450, { material: "پشم", size: ["بزرگسال"] }],
  [
    "earring",
    "گوشواره دست‌ساز مینیمال",
    "گوشواره قوسی با ترکیب دو رنگ خاکی.",
    320,
    { material: "خمیر پلیمری", color: ["آجری", "کرم"] },
    "pair",
  ],
  [
    "earring",
    "گوشواره نیم‌دایره",
    "دو قطعه با اتصال حلقه برنجی.",
    260,
    { material: "برنج", color: ["طلایی"] },
    "pair",
  ],
  [
    "ring",
    "انگشتر ساده",
    "حلقه باریک با بافت چکش‌خورده.",
    null,
    { material: "نقره", size: ["EU 52", "EU 54"] },
  ],
  [
    "earring",
    "گوشواره سفالی",
    "لعاب مات و فرم هندسی.",
    290,
    { material: "سفال", color: ["سبز"] },
    "pair",
  ],
  [
    "ceramic",
    "گلدان سفالی آجری",
    "گلدان گرد بدون گیاه با پرداخت دستی.",
    465,
    { material: "سفال", dimensions: { height: 23 }, color: ["آجری"] },
  ],
  [
    "ceramic",
    "گلدان رومیزی کوچک",
    "دهانه باریک برای چند شاخه گل خشک.",
    215,
    { material: "سفال", dimensions: { height: 12 }, color: ["کرم"] },
  ],
  [
    "ceramic",
    "خمره دکوری",
    "خمره دست‌ساز با لعاب فیروزه‌ای.",
    670,
    { material: "سرامیک", dimensions: { height: 32 }, color: ["فیروزه‌ای"] },
  ],
  [
    "ceramic",
    "کوزه سفالی دسته‌دار",
    "فرم سنتی با دسته خمیده.",
    380,
    { material: "سفال", dimensions: { height: 25 } },
  ],
  [
    "stationery",
    "دفتر نام‌دار",
    "دفتر دست‌دوز با جلد پارچه‌ای و نام دلخواه شما روی جلد.",
    120,
    { workType: "دفتر", dimensions: dims, material: "کتان" },
  ],
  [
    "stationery",
    "دفتر یادداشت سبز",
    "هشتاد برگ بدون خط با جلد سبز.",
    150,
    { workType: "دفتر", dimensions: dims },
  ],
  [
    "stationery",
    "دفتر طراحی سیمی",
    "کاغذ ضخیم برای طراحی با مداد.",
    230,
    { workType: "دفتر طراحی", dimensions: { length: 30, width: 21 } },
  ],
  [
    "stationery",
    "دفتر هدیه با جلد گلدوزی",
    "طرح ثابت برگ زیتون، همراه با بسته‌بندی کاغذی.",
    310,
    { workType: "دفتر", dimensions: dims },
  ],
  ...["اسطوخودوس", "وانیل", "بدون رایحه", "دارچین"].map((s, i): Row => [
    "candle",
    ["شمع گل خشک", "شمع وانیلی", "شمع کرم ساده", "شمع پاییزی"][i],
    "شمع استوانه‌ای با فتیله پنبه‌ای، " + s,
    250 + i * 20,
    {
      ingredients: "موم سویا، فتیله پنبه‌ای",
      weight: { value: 150 + i * 10, unit: "g" },
      scent: [s],
      warning: "شمع روشن را بدون مراقبت رها نکنید.",
    },
  ]),
  ...["پتوس", "فیلودندرون", "برگ انجیری", "پتوس ابلق"].map((s, i): Row => [
    "live",
    s + " پرورشی",
    "گیاه ریشه‌دار در بستر سبک، مناسب فضای داخلی.",
    210 + i * 50,
    {
      species: s,
      dimensions: { height: 25 + i * 5 },
      light: i === 1 ? "low" : "indirect",
      maintenance: "پس از خشک شدن سطح خاک آبیاری شود.",
    },
  ]),
  ...["خرگوش", "خرس", "گربه", "روباه"].map((s, i): Row => [
    "knit",
    "عروسک " + s + " بافتنی",
    "عروسک قلاب‌بافی با الیاف نرم و لباس رنگی.",
    345 + i * 30,
    {
      material: i === 1 ? "پشم" : "پنبه",
      dimensions: { height: 21 + i },
      age: [i ? 48 : 36, 120],
      smallParts: !!i,
      ...(i ? { warning: "دارای دکمه کوچک" } : {}),
    },
  ]),
];
const id = (prefix: string, n: number) => prefix + String(n).padStart(2, "0");
export function seed(): Catalog {
  const makers = businesses.map(([name, city, bio], i) => ({ id: id("M", i + 1), name, city, bio }));
  const listings = rows.map(([child, title, description, price, attrs, unit = "piece"], i): Listing => {
    const n = i + 1,
      group = Math.floor(i / 4),
      maker = makers[[5, 1, 2, 3, 4, 0, 6, 7, 8][group]];
    const custom = [8, 11, 15, 19, 21, 23, 24, 33, 35].includes(n);
    const rank = [5, 17, 9, 13, 21, 29, 1, 25, 33].indexOf(n);
    return {
      id: id("L", n),
      title,
      description,
      attrs: structuredClone(attrs),
      unit,
      makerId: maker.id,
      city: maker.city,
      leaf: categories[group].id + "." + child,
      photos: [group],
      version: 1,
      status: n === 36 ? "unavailable" : "active",
      publishedAt: new Date(Date.UTC(2026, 9, 1, 0, rank < 0 ? n : 60 - rank)).toISOString(),
      supply: custom ? "custom" : "ready",
      prep: custom
        ? { value: n === 21 ? 2 : 3, unit: "day" }
        : n === 2
          ? { value: 5, unit: "hour" }
          : null,
      gift: [9, 13, 17, 21, 22, 24, 25, 33].includes(n),
      ...([8, 21, 33].includes(n)
        ? { personalization: ["", "متن روی کیک", "نام روی جلد", "رنگ لباس"][[0, 8, 21, 33].indexOf(n)] }
        : {}),
      price:
        price === null
          ? { kind: "negotiable" }
          : { kind: custom || n === 10 ? "from" : "fixed", amount: price * 1000 },
      delivery:
        n === 5 ? ["local"] : group === 7 ? ["pickup", "local"] : n % 4 === 0 ? ["pickup"] : ["post"],
    };
  });
  const extra = expansion();
  return { makers: makers.concat(extra.makers), listings: listings.concat(extra.listings) };
}
