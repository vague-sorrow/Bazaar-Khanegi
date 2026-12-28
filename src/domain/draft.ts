import {
  categories,
  allowed,
  labels,
  required,
  attribute,
  text,
} from "./categories.ts";
import { normalize, parseNumber } from "./format.ts";
import type { Attributes, Unit, Price } from "./types.ts";
import type { AccountId, Draft, Listing } from "./types.ts";
export function blank(owner: AccountId): Draft {
  return {
    owner,
    id: "",
    draftVersion: 0,
    step: 1,
    fields: {
      unit: "piece",
      kind: "fixed",
      supply: "ready",
      prepUnit: "now",
      weightUnit: "g",
      volumeUnit: "ml",
    },
    photos: [],
  };
}
export function editing(owner: AccountId, l: Listing): Draft {
  const draft = blank(owner),
    f = draft.fields;
  Object.assign(f, {
    title: l.title,
    description: l.description,
    city: l.city,
    leaf: l.leaf,
    unit: l.unit,
    kind: l.price.kind,
    amount: String(l.price.amount ?? ""),
    supply: l.supply,
    prepUnit: l.prep?.unit ?? "now",
    prep: String(l.prep?.value ?? ""),
    personal: l.personalization ? "yes" : "no",
    personalization: l.personalization ?? "",
    gift: l.gift ? "yes" : "",
  });
  for (const d of l.delivery) f[d] = "yes";
  for (const [k, v] of Object.entries(l.attrs)) {
    if (k === "readyDate") f[k] = calendar.format(new Date(String(v)));
    else if (k === "dimensions")
      for (const [a, n] of Object.entries(v)) f[a] = String(n);
    else if (Array.isArray(v)) f[k] = v.join("، ");
    else if (typeof v === "object" && "status" in v) {
      f[k] = v.status;
      if (v.status === "present") f.names = v.names.join("، ");
    } else if (typeof v === "object" && "value" in v) {
      f[k] = String(v.value);
      f[k + "Unit"] = v.unit;
    } else f[k] = String(v);
  }
  return {
    ...draft,
    id: crypto.randomUUID(),
    draftVersion: 1,
    listingId: l.id,
    baseListingVersion: l.version,
    photos: l.photos,
    savedAt: new Date().toISOString(),
  };
}
export const axes = { length: "طول", width: "عرض", height: "ارتفاع" };
export const category = (leaf: string) =>
  categories.find((c) => Object.hasOwn(c.children, leaf));
export function keys(f: Draft["fields"]) {
  const c = category(f.leaf);
  return c
    ? [...c.required, ...c.one, ...c.optional].filter((k) =>
        allowed(k, f.leaf, f.personal === "yes"),
      )
    : [];
}
export function changeLeaf(d: Draft, leaf: string) {
  const fields: Draft["fields"] = { ...d.fields, leaf };
  const valid = keys(fields);
  for (const k of Object.keys(labels)) {
    if (valid.includes(k)) continue;
    delete fields[k];
    if (k === "dimensions") for (const axis in axes) delete fields[axis];
    if (k === "allergens") delete fields.names;
    if (k === "weight" || k === "volume")
      fields[k + "Unit"] = k === "weight" ? "g" : "ml";
  }
  if (!category(leaf)?.units.includes(fields.unit as Unit))
    fields.unit = "piece";
  return { ...d, fields };
}
export const calendar = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  timeZone: "UTC",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function isoDate(raw: string) {
  const input = normalize(raw);
  if (!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(input)) return null;
  const [year, month, day] = input.split("/").map(Number);
  const offset =
    Math.min(month - 1, 6) * 31 + Math.max(0, month - 7) * 30 + day - 1;
  // Match the Persian calendar exactly, including the leap day.
  for (let start = 19; start <= 22; start++) {
    const date = new Date(Date.UTC(year + 621, 2, start + offset));
    const [y, m, d] = normalize(calendar.format(date)).split("/").map(Number);
    if (y === year && m === month && d === day)
      return date.toISOString().slice(0, 10);
  }
  return null;
}
const list = (s: string) => s.split(/[,،\n]/).map((x) => x.trim());
function value(k: string, f: Draft["fields"]) {
  const raw = f[k]?.trim();
  if (k === "dimensions") {
    const entries = Object.keys(axes)
      .filter((a) => text(f[a]))
      .map((a) => [a, parseNumber(f[a], "axis")]);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  if (!raw) return;
  switch (k) {
    case "weight":
    case "volume":
      return { value: parseNumber(raw, "measure"), unit: f[k + "Unit"] };
    case "age":
      return list(raw).map((n) => parseNumber(n, "age"));
    case "servings":
    case "count":
      return parseNumber(raw, "count");
    case "shelf":
      return parseNumber(raw, "shelf");
    case "color":
    case "flavor":
    case "scent":
    case "size":
      return list(raw);
    case "allergens":
      return raw === "present"
        ? { status: raw, names: list(f.names ?? "") }
        : { status: raw };
    case "smallParts":
      return raw === "true" ? true : raw === "false" ? false : null;
    case "readyDate":
      return isoDate(raw);
    default:
      return raw;
  }
}
const known = new Set([
  ...Object.keys(labels),
  ...Object.keys(axes),
  "leaf",
  "title",
  "description",
  "city",
  "unit",
  "kind",
  "amount",
  "supply",
  "prep",
  "prepUnit",
  "personal",
  "personalization",
  "gift",
  "post",
  "pickup",
  "local",
  "weightUnit",
  "volumeUnit",
  "names",
  "name",
  "makerCity",
  "bio",
]);
export function review(d: Draft, first = false) {
  const f = d.fields,
    c = category(f.leaf),
    errors: Record<string, string> = {},
    attrs: Attributes = {};
  if (
    Object.keys(f).some((k) => !known.has(k)) ||
    (text(f.names) && f.allergens !== "present")
  )
    errors.leaf = "ویژگی ناشناخته یا ناسازگار است";
  if (!c) errors.leaf = "زیردسته را انتخاب کنید";
  if (!d.photos.length || d.photos.length > 6)
    errors.photos = "۱ تا ۶ عکس لازم است";
  for (const [k, label] of Object.entries({
    title: "عنوان",
    description: "توضیحات",
    city: "شهر عرضه",
    ...(first ? { name: "نام کسب‌وکار", makerCity: "شهر پروفایل" } : {}),
  }))
    if (!text(f[k])) errors[k] = label + " را بنویسید";
  const unit = f.unit as Unit;
  if (!c?.units.includes(unit)) errors.unit = "واحد فروش مجاز نیست";
  const amount = parseNumber(f.amount ?? "");
  const price: Price =
    f.kind === "negotiable"
      ? { kind: "negotiable" }
      : { kind: f.kind as "fixed" | "from", amount: amount ?? 0 };
  if (
    !["from", "fixed", "negotiable"].includes(f.kind) ||
    (!amount && f.kind !== "negotiable")
  )
    errors.amount = "مبلغ صحیح از ۱ تا ۹۹۹٬۹۹۹٬۹۹۹ تومان لازم است";
  const supply = f.supply as Listing["supply"];
  if (!["ready", "custom"].includes(supply))
    errors.supply = "نوع تأمین را مشخص کنید";
  const u = f.prepUnit === "hour" ? "hour" : "day";
  const prep: Listing["prep"] =
    f.prepUnit === "now"
      ? null
      : { unit: u, value: parseNumber(f.prep ?? "", u) ?? 0 };
  if (prep ? !prep.value || u !== f.prepUnit : supply !== "ready")
    errors.prep = "زمان آماده‌سازی معتبر لازم است";
  const delivery = (["pickup", "local", "post"] as const).filter(
    (k) => f[k] === "yes",
  );
  if (!delivery.length) errors.local = "یک روش تحویل انتخاب کنید";
  if (supply === "custom" && !["yes", "no"].includes(f.personal))
    errors.personal = "امکان شخصی‌سازی را مشخص کنید";
  if (f.personal === "yes" && !text(f.personalization))
    errors.personalization = "گزینه‌ها یا محدودیت‌ها را بنویسید";
  const visible = keys(f);
  for (const k of Object.keys(labels) as (keyof Attributes)[]) {
    const v = value(k, f);
    if (v === undefined) continue;
    if (!visible.includes(k) || !attribute(k, v))
      errors[k] = labels[k] + " نامعتبر است";
    else Object.assign(attrs, { [k]: v });
  }
  if (c) {
    for (const k of required(c, f.leaf, attrs.smallParts))
      if (!(k in attrs))
        errors[k] ??= labels[k as keyof Attributes] + " لازم است";
    if (c.one.length && !c.one.some((k) => k in attrs))
      errors[c.one[0]] ??=
        "یکی از این موارد لازم است " +
        c.one.map((k) => labels[k as keyof Attributes]).join("، ");
  }
  const values = {
    title: f.title?.trim(),
    description: f.description?.trim(),
    city: f.city?.trim(),
    leaf: f.leaf,
    unit,
    price,
    supply,
    prep,
    delivery,
    attrs,
    photos: d.photos,
    gift: f.gift === "yes",
    ...(f.personal === "yes"
      ? { personalization: f.personalization?.trim() }
      : {}),
  };
  return { values, errors };
}
