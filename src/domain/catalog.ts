import { categories, allowed, labels } from "./categories.ts";
import { normalize, parseNumber } from "./format.ts";
import { canonicalCity, cityValues, writeCities } from "./locations.ts";
import type { Listing, Catalog, Attributes } from "./types.ts";
export const deliveries = {
  local: "ارسال محلی",
  pickup: "حضوری",
  post: "ارسال پستی",
};
export const prices = { fixed: "ثابت", from: "از", negotiable: "توافقی" };
export const supply = { ready: "آماده", custom: "سفارشی" };
export const light = { indirect: "غیرمستقیم", direct: "مستقیم", low: "کم" };
export const sorts = {
  new: "تازه‌ترین",
  popular: "پربازدیدترین",
  ordered: "بیشترین سفارش تأییدشده",
  ready: "سریع‌ترین آماده‌سازی",
  asc: "ارزان‌ترین",
  desc: "گران‌ترین",
};
type Ranking = {
  views?: Record<string, number>;
  confirmedOrders?: Record<string, number>;
};
const rankingCount = (
  counts: Record<string, number> | undefined,
  id: string,
) => {
  const v = counts?.[id];
  return typeof v === "number" && Number.isSafeInteger(v) && v > 0 ? v : 0;
};
export const titles: Record<string, string> = {
  ...labels,
  category: "دسته",
  leaf: "زیردسته",
  q: "جست‌وجو",
  city: "شهر عرضه",
  price: "نوع قیمت",
  supply: "نوع محصول",
  delivery: "روش تحویل",
  personal: "قابل شخصی‌سازی",
  gift: "مناسب هدیه",
  send: "آماده ارسال",
  min: "از مبلغ",
  max: "تا مبلغ",
  sort: "ترتیب",
};
const newest = (a: Listing, b: Listing) =>
  b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id);
export function related(items: Listing[], l: Listing) {
  return items
    .filter((x) => x.id !== l.id && x.leaf === l.leaf && x.status === "active")
    .sort(newest)
    .slice(0, 4);
}
function values(l: Listing, k: string): string[] {
  if (k === "allergens") {
    const a = l.attrs.allergens;
    return a?.status === "present"
      ? a.names
      : a?.status === "none"
        ? ["none"]
        : [];
  }
  const value = l.attrs[k as keyof Attributes];
  return typeof value === "string"
    ? [value]
    : Array.isArray(value)
      ? value.map(String)
      : [];
}
export const cities = (data: Catalog) =>
  Array.from(
    new Set([
      ...cityValues,
      ...data.listings
        .filter((l) => l.status === "active")
        .map((l) => canonicalCity(l.city)),
    ]),
  );
export function choices(data: Catalog, p: URLSearchParams) {
  const c = categories.find((c) => c.id === p.get("category")),
    leaf = p.get("leaf") || "";
  const groups: Record<string, Record<string, string>> = {
    city: Object.fromEntries(cities(data).map((x) => [x, x])),
    price: prices,
    supply,
    delivery: deliveries,
  };
  for (const k of c?.filters || []) {
    if (k === "age" || !allowed(k, leaf)) continue;
    const options: Record<string, string> = {};
    for (const l of data.listings) {
      if (
        l.status !== "active" ||
        !l.leaf.startsWith(c!.id + ".") ||
        (leaf && l.leaf !== leaf)
      )
        continue;
      for (const v of values(l, k))
        options[normalize(v)] =
          k === "light"
            ? light[v as keyof typeof light]
            : k === "allergens" && v === "none"
              ? "نبود به اعلام سازنده"
              : v;
    }
    groups[k] = options;
  }
  return groups;
}
export function criteria(data: Catalog, input: URLSearchParams) {
  const params = new URLSearchParams(),
    errors: Record<string, string> = {};
  const c = categories.find((c) => c.id === input.get("category"));
  if (c) params.set("category", c.id);
  const leaf = input.get("leaf");
  if (leaf && c && Object.hasOwn(c.children, leaf)) params.set("leaf", leaf);
  const groups = choices(data, params);
  for (const [k, v] of input) {
    if (!v.trim()) continue;
    if (k === "leaf" || k === "category") {
      if (params.get(k) === v) continue;
    } else if (k === "q") {
      params.set(k, v.trim());
      continue;
    } else if (
      (k === "sort" && Object.hasOwn(sorts, v)) ||
      (["personal", "gift", "send"].includes(k) && v === "1")
    ) {
      params.set(k, v);
      continue;
    } else if (k === "min" || k === "max" || (k === "age" && c?.id === "toy")) {
      const n = parseNumber(v, k === "age" ? "age" : "price");
      if (n !== null) {
        params.set(k, String(n));
        continue;
      }
    } else if (Object.hasOwn(groups, k)) {
      const x = k === "city" ? canonicalCity(v) : normalize(v);
      if (Object.hasOwn(groups[k], x)) {
        if (!params.has(k, x)) params.append(k, x);
        continue;
      }
    }
    errors[Object.hasOwn(titles, k) ? k : "url"] = "مقدار فیلتر معتبر نیست";
  }
  if (params.has("min") || params.has("max")) {
    if (
      (params.has("max") &&
        Number(params.get("min")) > Number(params.get("max"))) ||
      params.getAll("price").join() === "negotiable"
    ) {
      errors.min = "بازه را اصلاح کنید یا انتخاب قیمت توافقی را بردارید";
      params.delete("min");
      params.delete("max");
    }
  }
  // A city list has OR semantics like the other multi-value groups.
  writeCities(params, params.getAll("city"));
  return { params, errors };
}
export function search(
  data: Catalog,
  input: URLSearchParams,
  ranking: Ranking = {},
) {
  const { params: p } = criteria(data, input);
  const words = normalize(p.get("q") || "").split(" ");
  const sort = p.get("sort");
  return data.listings
    .filter((l) => {
      const c = categories.find((c) => Object.hasOwn(c.children, l.leaf))!;
      if (
        l.status !== "active" ||
        (p.has("category") && !p.has("category", c.id)) ||
        (p.has("leaf") && !p.has("leaf", l.leaf)) ||
        (p.has("gift") && !l.gift) ||
        (p.has("personal") && !l.personalization) ||
        (p.has("send") && (l.prep || !l.delivery.some((d) => d !== "pickup")))
      )
        return false;
      const searchable = normalize(
        [
          l.title,
          l.description,
          c.title,
          c.children[l.leaf],
          data.makers.find((m) => m.id === l.makerId)?.name,
        ].join(" "),
      );
      if (!words.every((w) => searchable.includes(w))) return false;
      const n = l.price.amount;
      if (
        (p.has("min") && (n === undefined || n < Number(p.get("min")))) ||
        (p.has("max") && (n === undefined || n > Number(p.get("max"))))
      )
        return false;
      if (p.has("age")) {
        const age = Number(p.get("age")),
          range = l.attrs.age;
        if (!range || age < range[0] || age > range[1]) return false;
      }
      const fields: Record<string, string[]> = {
        city: [canonicalCity(l.city)],
        delivery: l.delivery,
        price: [l.price.kind],
        supply: [l.supply],
      };
      for (const k of c.filters)
        if (k !== "age") fields[k] = values(l, k).map(normalize);
      return Object.entries(fields).every(
        ([k, vs]) => !p.has(k) || vs.some((v) => p.has(k, v)),
      );
    })
    .sort((a, b) => {
      if (sort === "popular" || sort === "ordered") {
        const counts =
          sort === "popular" ? ranking.views : ranking.confirmedOrders;
        const difference =
          rankingCount(counts, b.id) - rankingCount(counts, a.id);
        if (difference) return difference;
      } else if (sort === "ready") {
        const hours = (l: Listing) =>
          l.prep ? l.prep.value * (l.prep.unit === "day" ? 24 : 1) : 0;
        const difference = hours(a) - hours(b);
        if (difference) return difference;
      } else if (sort === "asc" || sort === "desc") {
        const x = a.price.amount,
          y = b.price.amount;
        if (x !== y)
          return x === undefined
            ? 1
            : y === undefined
              ? -1
              : sort === "asc"
                ? x - y
                : y - x;
      }
      return newest(a, b);
    });
}
