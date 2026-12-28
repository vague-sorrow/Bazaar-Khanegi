import { locationRows } from "./iran-locations-data.ts";
import { normalize } from "./format.ts";

const counts = new Map<string, number>();
for (const [, name] of locationRows) {
  const key = normalize(name);
  counts.set(key, (counts.get(key) ?? 0) + 1);
}
export const allLocations = locationRows.map(
  ([id, name, province, county, district]) => {
    const shared = (counts.get(normalize(name)) ?? 0) > 1;
    // Distinct official city IDs prevent selecting a homonym in another province.
    const value = shared
      ? name + "، " + province + "، " + county + "، " + district
      : name;
    return { id, name, province, county, district, value, shared };
  },
);
const byValue = new Map(
  allLocations.map((location) => [normalize(location.value), location]),
);
export const provinces = [...new Set(allLocations.map((c) => c.province))].sort(
  (a, b) => a.localeCompare(b, "fa"),
);
export const cityValues = allLocations.map((c) => c.value);
export const cityLocation = (value: string) => byValue.get(normalize(value));
export const canonicalCity = (value: string) =>
  cityLocation(value)?.value ?? normalize(value);
export const cityLabel = (value: string) => {
  const loc = cityLocation(value);
  return loc?.shared ? loc.name + "، " + loc.province : value;
};
/** A repeated city param is a set, sorted consistently regardless of tap order. */
export function selectedCities(
  values: Iterable<string>,
  allowed: readonly string[],
) {
  const known = new Set(allowed);
  return [
    ...new Set([...values].map(canonicalCity).filter((v) => v && known.has(v))),
  ].sort();
}
export function writeCities(
  params: URLSearchParams,
  values: readonly string[],
) {
  params.delete("city");
  for (const city of [...new Set(values.filter(Boolean))].sort())
    params.append("city", city);
}
export function citySelectionLabel(values: readonly string[]) {
  if (!values.length) return "همه ایران";
  return values.length === 1
    ? cityLabel(values[0])
    : values.length.toLocaleString("fa-IR") + " شهر";
}
export type Location = (typeof allLocations)[number];
