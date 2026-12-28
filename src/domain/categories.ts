import type { Listing, CategorySchema, Attributes } from "./types.ts";
import { normalize, parseNumber, validPrice } from "./format.ts";
export const categories: CategorySchema[] = [
  {
    id: "food",
    title: "غذا و خوراکی خانگی",
    children: {
      "food.meal": "غذای آماده",
      "food.pickle": "ترشی و شور",
      "food.jam": "مربا و عسل",
      "food.spice": "چاشنی و ادویه",
      "food.snack": "تنقلات و خشکبار",
      "food.other": "سایر",
    },
    required: ["ingredients"],
    one: ["weight", "servings"],
    optional: ["allergens", "storage", "shelf"],
    units: ["piece", "pack", "serving", "g", "kg"],
    filters: ["allergens"],
  },
  {
    id: "cake",
    title: "کیک، شیرینی و نان",
    children: {
      "cake.dessert": "کیک و دسر",
      "cake.dry": "شیرینی خشک",
      "cake.chocolate": "شکلات",
      "cake.bread": "نان",
      "cake.cookie": "کوکی",
      "cake.other": "سایر",
    },
    required: ["ingredients"],
    one: ["weight", "servings", "count"],
    optional: ["flavor", "allergens", "design", "readyDate"],
    units: ["piece", "pack", "serving", "g", "kg"],
    filters: ["flavor", "allergens"],
  },
  {
    id: "textile",
    title: "پوشاک، بافتنی و محصولات پارچه‌ای",
    children: {
      "textile.clothing": "لباس",
      "textile.knit": "بافتنی",
      "textile.bag": "کیف پارچه‌ای",
      "textile.linen": "منسوجات منزل",
      "textile.other": "سایر",
    },
    required: ["material"],
    one: [],
    optional: ["color", "size", "dimensions"],
    units: ["piece", "pair", "pack"],
    filters: ["size", "material"],
  },
  {
    id: "jewelry",
    title: "زیورآلات و اکسسوری",
    children: {
      "jewelry.necklace": "گردنبند و دستبند",
      "jewelry.earring": "گوشواره",
      "jewelry.ring": "انگشتر",
      "jewelry.hair": "سنجاق و اکسسوری مو",
      "jewelry.other": "سایر",
    },
    required: ["material"],
    one: [],
    optional: ["color", "dimensions", "size"],
    units: ["piece", "pair", "pack"],
    filters: ["material", "color"],
  },
  {
    id: "decor",
    title: "صنایع‌دستی و دکور منزل",
    children: {
      "decor.ceramic": "سفال و سرامیک",
      "decor.wood": "چوب",
      "decor.macrame": "مکرومه",
      "decor.basket": "حصیربافی",
      "decor.sculpture": "دکور و مجسمه",
      "decor.other": "سایر",
    },
    required: ["material", "dimensions"],
    one: [],
    optional: ["color", "design"],
    units: ["piece", "pack"],
    filters: ["material", "color"],
  },
  {
    id: "art",
    title: "هنر و لوازم‌تحریر دست‌ساز",
    children: {
      "art.print": "نقاشی و چاپ هنری",
      "art.stationery": "دفتر و کارت",
      "art.calligraphy": "خوش‌نویسی",
      "art.paper": "کاغذ و بسته‌بندی دست‌ساز",
      "art.other": "سایر",
    },
    required: ["workType", "dimensions"],
    one: [],
    optional: ["material"],
    units: ["piece", "pack"],
    filters: ["workType"],
  },
  {
    id: "care",
    title: "شمع، صابون و محصولات مراقبتی دست‌ساز",
    children: {
      "care.candle": "شمع",
      "care.soap": "صابون",
      "care.body": "محصولات مراقبتی",
      "care.other": "سایر",
    },
    required: ["ingredients"],
    one: ["weight", "volume"],
    optional: ["scent", "usage", "warning"],
    units: ["piece", "pack", "g", "kg", "ml", "l"],
    filters: ["scent"],
  },
  {
    id: "plant",
    title: "گل، گیاه و تراریوم",
    children: {
      "plant.live": "گیاه پرورشی خانگی",
      "plant.terrarium": "تراریوم",
      "plant.dried": "گل خشک",
      "plant.potted": "گلدان همراه گیاه",
      "plant.other": "سایر",
    },
    required: ["species", "dimensions"],
    one: [],
    optional: ["maintenance", "light"],
    units: ["piece", "pack"],
    filters: ["light"],
  },
  {
    id: "toy",
    title: "اسباب‌بازی و عروسک دست‌ساز",
    children: {
      "toy.doll": "عروسک پارچه‌ای",
      "toy.knit": "بافتنی",
      "toy.wooden": "اسباب‌بازی چوبی",
      "toy.learning": "محصولات بازی و آموزشی دست‌ساز",
      "toy.other": "سایر",
    },
    required: ["material", "dimensions", "age", "smallParts"],
    one: [],
    optional: ["warning"],
    units: ["piece", "pack"],
    filters: ["material", "age"],
  },
];
export const units = {
  piece: "عدد",
  pack: "بسته",
  pair: "جفت",
  serving: "وعده",
  kg: "کیلوگرم",
  g: "گرم",
  ml: "میلی‌لیتر",
  l: "لیتر",
};
export const labels: Record<keyof Attributes, string> = {
  material: "جنس",
  dimensions: "ابعاد",
  age: "سن (ماه)",
  color: "رنگ",
  light: "نور",
  size: "سایز",
  ingredients: "مواد تشکیل‌دهنده",
  storage: "شرایط نگهداری",
  usage: "کاربرد",
  maintenance: "نگهداری",
  warning: "هشدار",
  design: "طرح",
  species: "نوع گیاه",
  workType: "نوع اثر",
  readyDate: "تاریخ آماده شدن",
  weight: "وزن",
  volume: "حجم",
  servings: "تعداد نفر",
  count: "تعداد در بسته",
  shelf: "ماندگاری (روز)",
  flavor: "طعم",
  scent: "رایحه",
  smallParts: "قطعات کوچک",
  allergens: "آلرژن",
};
export function allowed(key: string, leaf: string, personal = true) {
  if (key === "size")
    return !leaf || ["textile.clothing", "textile.knit", "jewelry.ring"].includes(leaf);
  if (key === "light") return leaf !== "plant.dried";
  return key !== "design" || personal;
}
export const text = (x: unknown): x is string => typeof x === "string" && !!x.trim();
const options = (x: unknown) =>
  Array.isArray(x) && x.length > 0 && x.every(text) && new Set(x.map(normalize)).size === x.length;
const numeric = (x: unknown, k: Parameters<typeof parseNumber>[1]) =>
  typeof x === "number" && parseNumber(String(x), k) !== null;
export function attribute(k: string, v: unknown) {
  switch (k) {
    case "age":
      return (
        Array.isArray(v) && v.length === 2 && v.every((x) => numeric(x, "age")) && v[0] <= v[1]
      );
    case "smallParts":
      return typeof v === "boolean";
    case "light":
      return v === "low" || v === "direct" || v === "indirect";
    case "color":
    case "size":
    case "flavor":
    case "scent":
      return options(v);
    case "servings":
    case "count":
      return numeric(v, "count");
    case "shelf":
      return numeric(v, "shelf");
    case "dimensions":
      return (
        !!v &&
        typeof v === "object" &&
        Object.keys(v).length > 0 &&
        Object.entries(v).every(
          ([axis, x]) => ["length", "width", "height"].includes(axis) && numeric(x, "axis"),
        )
      );
    case "weight":
    case "volume":
      return (
        !!v &&
        typeof v === "object" &&
        Object.keys(v).length === 2 &&
        "unit" in v &&
        "value" in v &&
        (k === "weight" ? ["g", "kg"] : ["l", "ml"]).some((u) => u === v.unit) &&
        numeric(v.value, "measure")
      );
    case "allergens":
      return (
        !!v &&
        typeof v === "object" &&
        "status" in v &&
        (v.status === "present"
          ? Object.keys(v).length === 2 && "names" in v && options(v.names)
          : (v.status === "none" || v.status === "unknown") && Object.keys(v).length === 1)
      );
    case "readyDate":
      return (
        text(v) &&
        /^\d{4}-\d\d-\d\d$/.test(v) &&
        Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString().startsWith(v)
      );
    default:
      return text(v);
  }
}
export function validListing(l: Listing) {
  const c = categories.find((c) => Object.hasOwn(c.children, l.leaf)),
    a = l.attrs;
  if (!c || !c.units.includes(l.unit) || !a || typeof a !== "object" || Array.isArray(a))
    return false;
  const mandatory = required(c, l.leaf, a.smallParts);
  const fields = [...c.required, ...c.optional, ...c.one];
  return (
    mandatory.every((k) => Object.hasOwn(a, k)) &&
    (!c.one.length || c.one.some((k) => Object.hasOwn(a, k))) &&
    Object.entries(a).every(
      ([k, v]) => fields.includes(k) && allowed(k, l.leaf, !!l.personalization) && attribute(k, v),
    ) &&
    [l.id, l.title, l.city, l.description, l.makerId].every(text) &&
    Number.isSafeInteger(l.version) &&
    l.version > 0 &&
    ["active", "unavailable"].includes(l.status) &&
    text(l.publishedAt) &&
    Number.isFinite(Date.parse(l.publishedAt)) &&
    typeof l.gift === "boolean" &&
    (l.personalization === undefined || text(l.personalization)) &&
    ["custom", "ready"].includes(l.supply) &&
    (l.prep === null
      ? l.supply === "ready"
      : !!l.prep &&
        Object.keys(l.prep).length === 2 &&
        ["day", "hour"].includes(l.prep.unit) &&
        numeric(l.prep.value, l.prep.unit)) &&
    options(l.delivery) &&
    l.delivery.every((x) => ["post", "pickup", "local"].includes(x)) &&
    Array.isArray(l.photos) &&
    l.photos.length >= 1 &&
    l.photos.length <= 6 &&
    l.photos.every((x) =>
      typeof x === "string" ? /^[a-f0-9]{64}$/.test(x) : Number.isInteger(x) && x >= 0 && x < 18,
    ) &&
    !!l.price &&
    validPrice(l.price)
  );
}

export function required(c: CategorySchema, leaf: string, smallParts?: boolean) {
  const mandatory = [...c.required];
  if (["textile.clothing", "jewelry.ring"].includes(leaf)) mandatory.push("size");
  if (["plant.live", "plant.terrarium", "plant.potted"].includes(leaf)) mandatory.push("light");
  if (smallParts) mandatory.push("warning");
  return mandatory;
}
