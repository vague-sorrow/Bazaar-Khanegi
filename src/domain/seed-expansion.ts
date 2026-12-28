import type { Attributes, Catalog, Listing, Unit } from "./types.ts";

const businesses = [
  [
    "چند شیشه ترشی",
    "قزوین",
    "جمعه‌ها با خواهرم سبزیجات بازار را خرد می‌کنیم. ترشی هر فصل را در شیشه‌های کوچک جا می‌اندازیم.",
  ],
  [
    "تنور آیلین",
    "تبریز",
    "شیرینی‌های مغزدار را در سینی‌های کوچک می‌پزم. بسته‌ها را صبح روز تحویل آماده می‌کنم.",
  ],
  [
    "کوک انار",
    "یزد",
    "روی متقال و کتان گل‌های باغچه را با دست می‌دوزم. برای کیف‌ها آستر نخی می‌گذارم.",
  ],
  [
    "هلال مسی",
    "کرمان",
    "طرح گوشواره‌هایم از قوس‌های بازار قدیم می‌آید. رنگ خاک رس را کنار قطعات برنجی دوست دارم.",
  ],
  [
    "چرخ آبان",
    "همدان",
    "در کارگاه کوچک خانه با گل رس قرمز کار می‌کنم. رد انگشت و چرخ را روی بدنه نگه می‌دارم.",
  ],
  [
    "کاغذ و برگ",
    "ساری",
    "با برگ‌های خشک و کاغذهای رنگ‌شده در خانه برای دفتر و کتاب جلد می‌سازم.",
  ],
  [
    "فانوس موم",
    "زنجان",
    "شمع‌ها را در قالب استوانه‌ای می‌ریزم و با نقش‌های گیاهی تمام می‌کنم. رایحه‌های ملایم را جداگانه آماده می‌کنم.",
  ],
  [
    "پشت پنجره",
    "بابل",
    "قلمه‌های پتوس را کنار پنجره شرقی ریشه‌دار می‌کنم. گلدان‌ها را فقط در شهر خودم تحویل می‌دهم.",
  ],
  [
    "بافت لانه",
    "سنندج",
    "عصرها با قلاب و نخ پنبه خرگوش می‌بافم. برای هر عروسک یک لباس کوچک جدا می‌دوزم.",
  ],
];
type Product = [
  title: string,
  description: string,
  price: number,
  attrs: Attributes,
];
type Collection = {
  leaf: string;
  unit: Unit;
  delivery: Listing["delivery"];
  days?: number;
  personal?: string;
  items: Product[];
};
const jar = (ingredients: string, value: number): Attributes => ({
  ingredients,
  weight: { value, unit: "g" },
  storage: "پس از باز شدن در یخچال نگهداری شود.",
  allergens: { status: "unknown" },
});
const cookie = (flavor: string, count: number): Attributes => ({
  ingredients: "آرد گندم، تخم‌مرغ، کره، پکان، شکر و " + flavor,
  flavor: [flavor],
  count,
  allergens: { status: "present", names: ["گندم", "تخم‌مرغ", "شیر", "پکان"] },
});
const bag = (material: string, width: number, height: number): Attributes => ({
  material,
  color: ["شیری"],
  dimensions: { width, height },
});
const earring = (height: number, width: number): Attributes => ({
  material: "خمیر پلیمری و برنج",
  color: ["آجری و کرم"],
  dimensions: { height, width },
});
const vase = (height: number, width: number): Attributes => ({
  material: "سفال",
  color: ["خاکی"],
  dimensions: { height, width },
});
const cover = (
  length: number,
  width: number,
  material: string,
): Attributes => ({
  workType: "جلد کاغذی دست‌ساز",
  dimensions: { length, width },
  material,
});
const candle = (value: number, scent: string): Attributes => ({
  ingredients:
    "موم سویا و فتیله پنبه‌ای" +
    (scent === "بدون رایحه" ? "" : " و اسانس " + scent),
  weight: { value, unit: "g" },
  scent: [scent],
  warning: "دور از پرده و روی سطح نسوز روشن کنید.",
});
const plant = (height: number, maintenance: string): Attributes => ({
  species: "پتوس سبز",
  dimensions: { height },
  light: "indirect",
  maintenance,
});
const bunny = (height: number, smallParts = false): Attributes => ({
  material: "نخ پنبه و الیاف پلی‌استر",
  dimensions: { height },
  age: [48, 144],
  smallParts,
  ...(smallParts ? { warning: "لباس عروسک دکمه کوچک دارد." } : {}),
});
const collections: Collection[] = [
  {
    leaf: "food.pickle",
    unit: "pack",
    delivery: ["pickup", "local"],
    items: [
      [
        "ترشی هفت‌بیجار ریز",
        "سبزیجات نگینی با عطر نعناع خشک در شیشهٔ نیم‌کیلویی.",
        175000,
        jar("هویج، کرفس، گل‌کلم، بادمجان، سرکه و نعناع", 500),
      ],
      [
        "ترشی مخلوط با سیب ترش",
        "برش‌های سیب سبز بین لایه‌های گل‌کلم و هویج.",
        210000,
        jar("سیب، هویج، گل‌کلم، سرکه و نمک", 600),
      ],
      [
        "ترشی سبزیجات با تخم گشنیز",
        "تکه‌های درشت و ترد با سرکهٔ انگور و سیر.",
        155000,
        jar("خیار، هویج، سیر، سرکه و تخم گشنیز", 450),
      ],
      [
        "ترشی فلفلی باغچه",
        "شیشهٔ کوچک مخلوط سبزیجات با فلفل سبز تند.",
        115000,
        jar("فلفل، گل‌کلم، هویج و سرکه", 300),
      ],
    ],
  },
  {
    leaf: "cake.cookie",
    unit: "pack",
    delivery: ["pickup", "local"],
    days: 1,
    items: [
      [
        "کوکی پکان و دارچین",
        "شش کوکی با رویهٔ پکان و دارچین آسیاب‌شده.",
        235000,
        cookie("دارچین", 6),
      ],
      [
        "کوکی پکان با هل سبز",
        "هشت شیرینی کوچک با هل تازه‌ساب برای کنار چای.",
        265000,
        cookie("هل", 8),
      ],
      [
        "کوکی کره‌ای وانیل و پکان",
        "بستهٔ دوازده‌تایی با نیمهٔ پکان روی هر کوکی.",
        395000,
        cookie("وانیل", 12),
      ],
      [
        "کوکی پرتقال و پکان",
        "عطر پوست پرتقال تازه در خمیر کره‌ای با لبهٔ برشته.",
        225000,
        cookie("پوست پرتقال", 6),
      ],
    ],
  },
  {
    leaf: "textile.bag",
    unit: "piece",
    delivery: ["pickup", "post"],
    days: 5,
    personal: "حروف اول نام را داخل کیف می‌دوزم.",
    items: [
      [
        "کیف دوشی گل‌های دشت",
        "کیف آستردار با دو بند بلند و گل‌های ریز رنگی.",
        680000,
        bag("کتان", 34, 39),
      ],
      [
        "ساک کتاب گل‌دوزی بهار",
        "کف دولایه و جیب داخلی برای کارت کتابخانه.",
        490000,
        bag("متقال", 27, 33),
      ],
      [
        "کیف خرید نقش باغچه",
        "دسته‌های پهن با دوخت ضربدری و بدنهٔ بدون زیپ.",
        540000,
        bag("برزنت پنبه‌ای", 38, 42),
      ],
      [
        "کیف دستی شکوفه‌های ریز",
        "ساک کوچک با گل‌های دست‌دوز و دکمهٔ آهنربایی.",
        420000,
        bag("کتان", 23, 26),
      ],
    ],
  },
  {
    leaf: "jewelry.earring",
    unit: "pair",
    delivery: ["post"],
    items: [
      [
        "گوشواره قوس کویر",
        "جفت آویز دورنگ با حلقهٔ اتصال برنجی.",
        295000,
        earring(5, 3),
      ],
      [
        "گوشواره طاق کوچک",
        "قوس‌های کوتاه با سطح مات و پشت میخی.",
        240000,
        earring(3, 2),
      ],
      [
        "گوشواره هلال گندمی",
        "قطعهٔ بالایی خال‌دار با آویز هلالی آزاد.",
        325000,
        earring(4.5, 3),
      ],
      [
        "گوشواره دروازهٔ آجری",
        "دو قطعهٔ دست‌ساز با قوس پهن و لبه‌های پرداخت‌شده.",
        365000,
        earring(5.5, 3.5),
      ],
    ],
  },
  {
    leaf: "decor.ceramic",
    unit: "piece",
    delivery: ["pickup", "local"],
    items: [
      [
        "گلدان سفالی گردن‌باریک",
        "بدنهٔ گرد با دهانهٔ باریک برای شاخه‌های خشک.",
        410000,
        vase(18, 14),
      ],
      [
        "کوزهٔ دکوری خاک سرخ",
        "بدون لعاب و مناسب چیدمان روی طاقچه.",
        580000,
        vase(26, 19),
      ],
      [
        "گلدان کوچک چرخ‌ساز",
        "سفال رومیزی با خطوط ظریف دور شکم گلدان.",
        270000,
        vase(13, 10),
      ],
      [
        "گلدان سفالی لب‌برگشته",
        "گلدان تزئینی بزرگ با لبهٔ گرد، بدون گیاه.",
        790000,
        vase(31, 23),
      ],
    ],
  },
  {
    leaf: "art.paper",
    unit: "piece",
    delivery: ["post"],
    days: 3,
    items: [
      [
        "جلد دفتر برگ زیتون",
        "روکش سبز دفتر با پنجرهٔ کوچک نام روی جلد.",
        145000,
        cover(21, 15, "کاغذ دست‌ساز و مقوا"),
      ],
      [
        "جلد کتاب سبز خزه‌ای",
        "روکش تاشو با دو باله برای نگه داشتن جلد کتاب.",
        165000,
        cover(23, 16, "کاغذ پنبه‌ای"),
      ],
      [
        "روکش دفترچهٔ جیبی",
        "جلد کوچک با بافت برجسته و برچسب کاغذی ساده.",
        85000,
        cover(14, 10, "کاغذ بازیافتی"),
      ],
      [
        "جلد دفتر طراحی جنگل",
        "مقوای ضخیم با روکش کاغذ رنگ‌شده و قاب بیضی.",
        210000,
        cover(30, 21, "مقوا و کاغذ بافت‌دار"),
      ],
    ],
  },
  {
    leaf: "care.candle",
    unit: "piece",
    delivery: ["local", "post"],
    items: [
      [
        "شمع استوانه‌ای بهارنارنج",
        "شمع کرم با نقش برگ و رایحهٔ ملایم شکوفه.",
        295000,
        candle(220, "بهارنارنج"),
      ],
      [
        "شمع گیاهی بی‌عطر",
        "استوانهٔ کوچک با نقش گل، بدون اسانس افزوده.",
        185000,
        candle(130, "بدون رایحه"),
      ],
      [
        "شمع گل‌دار با رایحهٔ چای",
        "استوانهٔ بلند با فتیلهٔ پنبه‌ای و عطر چای سفید.",
        350000,
        candle(280, "چای سفید"),
      ],
      [
        "شمع وانیل و چوب",
        "شمع قالبی به رنگ طبیعی موم با طرح شاخه‌های ظریف.",
        310000,
        candle(240, "وانیل و چوب"),
      ],
    ],
  },
  {
    leaf: "plant.live",
    unit: "piece",
    delivery: ["pickup", "local"],
    items: [
      [
        "پتوس سبز چندشاخه",
        "چند قلمهٔ ریشه‌دار کنار هم در گلدان رومیزی.",
        265000,
        plant(23, "بعد از خشک شدن سطح خاک آبیاری کنید."),
      ],
      [
        "پتوس پرپشت کنار پنجره",
        "گلدان پر از برگ با چند ساقهٔ تازه.",
        420000,
        plant(35, "از آفتاب تند ظهر دور نگه دارید."),
      ],
      [
        "پتوس کوچک میز کار",
        "گیاه جوان با گلدان سبک و سوراخ زهکشی.",
        145000,
        plant(15, "آب اضافی زیرگلدانی را خالی کنید."),
      ],
      [
        "پتوس سبز برگ‌درشت",
        "گیاه جاافتاده در خاک سبک همراه گلدان.",
        360000,
        plant(30, "برگ‌ها را با پارچهٔ نم‌دار تمیز کنید."),
      ],
    ],
  },
  {
    leaf: "toy.knit",
    unit: "piece",
    delivery: ["pickup", "post"],
    days: 6,
    personal: "انتخاب رنگ لباس و دوخت نام روی آن",
    items: [
      [
        "خرگوش بافتنی گوش‌دراز",
        "عروسک با گوش‌های بلند و صورت گلدوزی‌شده.",
        525000,
        bunny(26),
      ],
      [
        "خرگوش قلاب‌بافی جیب‌دار",
        "لباس بافتنی با جیب کوچک و دکمهٔ چوبی.",
        645000,
        bunny(30, true),
      ],
      [
        "خرگوش کوچولوی پنبه‌ای",
        "عروسک کوچک با چشم و بینی دوخته‌شده با نخ.",
        345000,
        bunny(17),
      ],
      [
        "خرگوش بافتنی لباس‌دکمه‌ای",
        "عروسک بزرگ با لباس جداشدنی و دو دکمه.",
        785000,
        bunny(35, true),
      ],
    ],
  },
];
export function expansion(): Catalog {
  const makers = businesses.map(([name, city, bio], i) => ({
    id: "M" + (10 + i),
    name,
    city,
    bio,
  }));
  const listings = collections.flatMap(
    ({ leaf, unit, delivery, days, personal, items }, i) =>
      items.map(([title, description, amount, attrs], j): Listing => {
        const n = 37 + 4 * i + j;
        return {
          id: "L" + n,
          makerId: makers[i].id,
          city: makers[i].city,
          leaf,
          unit,
          title,
          description,
          attrs: structuredClone(attrs),
          delivery: [...delivery],
          photos: [i + 9],
          price: { kind: personal ? "from" : "fixed", amount },
          supply: days ? "custom" : "ready",
          prep: days ? { unit: "day", value: days } : null,
          ...(personal ? { personalization: personal } : {}),
          gift: [2, 3, 4, 5, 6, 8].includes(i) && j % 2 === 0,
          status: "active",
          version: 1,
          publishedAt: new Date(
            Date.UTC(2026, 8, 30, 18, j * 9 + i),
          ).toISOString(),
        };
      }),
  );
  return { makers, listings };
}
