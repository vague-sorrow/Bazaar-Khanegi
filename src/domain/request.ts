import { estimate } from "./format.ts";
import type { Listing, RequestValues } from "./types.ts";
export const optionKeys = ["color", "flavor", "scent", "size"] as const;
function localDay(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function reviewRequest(l: Listing, v: RequestValues, now = new Date()) {
  const errors: Record<string, string> = {};
  let total = null;
  try {
    total = estimate(l.price, v.quantity, l.unit);
  } catch {
    errors.quantity = "مقدار را متناسب با واحد وارد کنید";
  }
  if (!l.delivery.includes(v.delivery))
    errors.delivery = "روش تحویل را انتخاب کنید";
  const keys = optionKeys.filter((k) => l.attrs[k]);
  for (const k of keys)
    if (!l.attrs[k]!.includes(v.options[k])) errors[k] = "یک گزینه انتخاب کنید";
  if (Object.keys(v.options).some((k) => !keys.some((key) => key === k)))
    errors.options = "گزینه نامعتبر است";
  if (
    typeof v.note !== "string" ||
    typeof v.personal !== "string" ||
    (!l.personalization && v.personal)
  )
    errors.personal = "شخصی‌سازی مجاز نیست";
  const date = v.date;
  if (
    typeof date !== "string" ||
    (date &&
      (!/^\d{4}-\d\d-\d\d$/.test(date) ||
        date < localDay(now) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date))
  )
    errors.date = "تاریخ معتبر امروز یا آینده را وارد کنید";
  const ready = new Date(now);
  if (l.prep?.unit === "day") ready.setDate(ready.getDate() + l.prep.value);
  else if (l.prep) ready.setHours(ready.getHours() + l.prep.value);
  return {
    errors,
    total,
    warning: !!date && !errors.date && date < localDay(ready),
  };
}
export const isOpen = (status: string) =>
  status === "pending" || status === "coordination";
export const statuses = {
  pending: "در انتظار بررسی",
  coordination: "در حال هماهنگی",
  accepted: "پذیرفته‌شده",
  rejected: "ردشده",
  cancelled: "لغوشده",
};
