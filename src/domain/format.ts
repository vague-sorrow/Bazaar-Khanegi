import type { Price, Unit } from "./types.ts";
export const fa = (n: number) => n.toLocaleString("fa-IR");
export const persianDigits = (s: string) =>
  s.replace(/[0-9٠-٩]/g, c => String.fromCharCode(0x06f0 + (c.charCodeAt(0) % 16)));
// Money is displayed with Persian thousands separators; raw draft/filter values remain digits.
export function moneyDigits(raw: string, strict = false) {
  const s = persianDigits(raw);
  if (strict) return s.replace(/[^۰-۹]/g, "");
  return /^[۰-۹,٬]*$/.test(s) ? s.replace(/[,٬]/g, "") : s;
}
export function moneyDisplay(raw: string) {
  const s = moneyDigits(raw);
  return /^[۰-۹]*$/.test(s) ? s.replace(/([۰-۹])(?=(?:[۰-۹]{3})+$)/g, "$1٬") : s;
}
export const normalize = (s: string) =>
  s
    .replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) % 16))
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\s‌]+/g, " ")
    .trim();
const ranges = {
  price: [1, 999999999, 0],
  count: [1, 9999, 0],
  measure: [0.001, 9999, 3],
  age: [0, 216, 0],
  day: [1, 365, 0],
  hour: [1, 8760, 0],
  axis: [0.1, 9999, 1],
  shelf: [1, 3650, 0],
};
export function parseNumber(raw: string, kind: keyof typeof ranges = "price") {
  const s = normalize(raw);
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:٬\d{3})+)(?:[٫.]\d+)?$/.test(s)) return null;
  const [min, max, digits] = ranges[kind],
    n = Number(s.replace(/[,٬]/g, "").replace("٫", "."));
  return (s.split(/[٫.]/)[1]?.length ?? 0) <= digits && n >= min && n <= max ? n : null;
}
export function validPrice(p: Price) {
  return p.kind === "negotiable"
    ? Object.keys(p).length === 1 && !("amount" in p)
    : Object.keys(p).length === 2 &&
        ["fixed", "from"].includes(p.kind) &&
        Number.isInteger(p.amount) &&
        parseNumber(String(p.amount)) !== null;
}
export function estimate(p: Price, raw: string, unit: Unit) {
  const qty = parseNumber(raw, ["g", "kg", "ml", "l"].includes(unit) ? "measure" : "count");
  if (qty === null || !validPrice(p)) throw Error("مقدار یا قیمت نامعتبر است");
  if (p.kind === "negotiable") return null;
  return Number((BigInt(Math.round(qty * 1000)) * BigInt(p.amount) + 500n) / 1000n);
}
