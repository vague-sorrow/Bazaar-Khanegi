import { useRef, useState, useLayoutEffect } from "react";
import { ArrowRight, ChevronLeft, MapPin, Search, X } from "lucide-react";
import "./city-multi.css";
import { normalize, fa } from "@/domain/format";
import {
  allLocations,
  cityLocation,
  selectedCities,
  provinces,
  type Location,
} from "@/domain/locations";
import { Dialog } from "@/components/dialog";

const order = (a: string, b: string) => a.localeCompare(b, "fa");

export function CityPicker({
  cities,
  value,
  close,
  apply,
  single = false,
}: {
  cities: string[];
  value: readonly string[];
  close: () => void;
  apply: (cities: string[]) => void;
  single?: boolean;
}) {
  const [selected, select] = useState(() => {
    const values = selectedCities(value, cities);
    return single ? values.slice(0, 1) : values;
  });
  const change = (val: string) =>
    select((old) =>
      !val
        ? []
        : single
          ? selectedCities([val], cities)
          : old.includes(val)
            ? old.filter((c) => c !== val)
            : selectedCities([...old, val], cities),
    );
  const [query, search] = useState("");
  const [province, setProvince] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  function remove(val: string) {
    select((old) => (val ? old.filter((c) => c !== val) : []));
    searchInput.current?.focus({ preventScroll: true });
  }
  const back = useRef<HTMLButtonElement>(null);
  const previousProvince = useRef("");
  const needle = normalize(query);
  const legacy = cities.filter((c) => !cityLocation(c)).sort(order);
  const results = allLocations
    .filter((c) =>
      needle
        ? normalize(c.name).includes(needle) ||
          normalize(c.province).includes(needle) ||
          normalize(c.county).includes(needle)
        : c.province === province,
    )
    .sort((a, b) => {
      if (needle) {
        const score = (c: Location) =>
          normalize(c.name) === needle
            ? 0
            : normalize(c.name).startsWith(needle)
              ? 1
              : normalize(c.name).includes(needle)
                ? 2
                : 3;
        const priority = score(a) - score(b);
        if (priority) return priority;
      }
      return (
        order(a.name, b.name) ||
        order(a.province, b.province) ||
        order(a.county, b.county)
      );
    });
  const matchingLegacy = legacy.filter(
    (c) => !needle || normalize(c).includes(needle),
  );
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [province, needle]);
  useLayoutEffect(() => {
    list.current
      ?.querySelector(".city-option:focus-within")
      ?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  useLayoutEffect(() => {
    if (province) {
      previousProvince.current = province;
      back.current?.focus({ preventScroll: true });
    } else if (previousProvince.current) {
      const button = Array.from(
        list.current?.querySelectorAll<HTMLButtonElement>(".province-row") ??
          [],
      ).find(
        (b) =>
          b.getAttribute("aria-label") === "استان " + previousProvince.current,
      );
      button?.focus();
    }
  }, [province]);
  const row = (val: string, name: string, detail?: string, label?: string) => (
    <label className={"city-option"+(!single?" market-toggle":"")} key={val}>
      <input
        type={single ? "radio" : "checkbox"}
        name="supply-city"
        value={val}
        aria-label={label || name}
        checked={val ? selected.includes(val) : selected.length === 0}
        onChange={() => change(val)}
      />
      {!single&&<span className="market-toggle-track" aria-hidden="true"/>}
      <span className={single?undefined:"market-toggle-label"}>
        {name}
        {detail && <small>{detail}</small>}
      </span>
    </label>
  );
  const renderCity = (c: Location) =>
    row(
      c.value,
      c.name,
      needle || c.shared
        ? c.province + (c.shared ? " · " + c.county + " · " + c.district : "")
        : undefined,
      c.shared ? c.value : c.name,
    );
  const showAll =
    !single && (!needle || normalize("همه ایران").includes(needle));
  return (
    <Dialog
      title="انتخاب شهر"
      close={close}
      className="city-dialog city-multi-dialog"
    >
      <p className="city-hint">
        {single
          ? "شهر محل عرضهٔ محصول را انتخاب کنید."
          : "یک یا چند شهر انتخاب کن. بدون انتخاب، همهٔ ایران نمایش داده می‌شود."}
      </p>
      <div className="city-search">
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label="جست‌وجوی شهر"
          placeholder="جست‌وجوی شهر یا استان"
          value={query}
          onChange={(e) => search(e.target.value)}
          ref={searchInput}
          data-initial-focus
        />
        {query && (
          <button
            type="button"
            className="city-clear"
            aria-label="پاک کردن جست‌وجوی شهر"
            onClick={() => search("")}
          >
            <X />
          </button>
        )}
      </div>
      <div className="city-selection city-multi-selection">
        <div className="city-multi-summary">
          <strong aria-live="polite">
            <MapPin aria-hidden="true" />{" "}
            {selected.length
              ? fa(selected.length) + " شهر"
              : single
                ? "شهری انتخاب نشده"
                : "همه ایران"}
          </strong>
          {!!selected.length && (
            <button
              type="button"
              className="city-reset"
              onClick={() => remove("")}
            >
              پاک‌کردن همه
            </button>
          )}
        </div>
        {!!selected.length && (
          <div
            className="city-selected-chips"
            role="group"
            aria-label="شهرهای انتخاب‌شده"
          >
            {selected.map((val) => (
              <button
                type="button"
                key={val}
                onClick={() => remove(val)}
                aria-label={"حذف " + val}
              >
                <span>{val}</span>
                <X size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="city-list-frame">
        <div
          ref={list}
          className="city-options"
          role="group"
          aria-label={
            needle
              ? "نتایج جست‌وجوی شهر"
              : province
                ? "شهرهای استان " + province
                : "استان‌های ایران"
          }
        >
          {!needle && province && (
            <button
              ref={back}
              type="button"
              className="city-province-back"
              onClick={() => setProvince("")}
            >
              <ArrowRight /> همه استان‌ها <small>{province}</small>
            </button>
          )}
          {(!province || needle) && showAll && row("", "همه ایران")}
          {!needle &&
            !province &&
            provinces.map((p) => (
              <button
                type="button"
                className="province-row"
                key={p}
                aria-label={"استان " + p}
                onClick={() => setProvince(p)}
              >
                <span>{p}</span>
                <small>
                  {fa(allLocations.filter((c) => c.province === p).length)} شهر
                </small>
                <ChevronLeft aria-hidden="true" />
              </button>
            ))}
          {(province || needle) && results.map(renderCity)}
          {(!province || needle) && matchingLegacy.length > 0 && (
            <>
              <p className="city-list-note">نام‌های ثبت‌شده بدون استان مشخص</p>
              {matchingLegacy.map((c) => row(c, c, "استان نامشخص"))}
            </>
          )}
          {needle && !results.length && !matchingLegacy.length && !showAll && (
            <p role="status" className="city-empty">
              شهری پیدا نشد
            </p>
          )}
        </div>
      </div>
      <div className="city-footer">
        <button type="button" onClick={close}>
          انصراف
        </button>
        <button
          type="button"
          className="primary"
          disabled={single && !selected.length}
          onClick={() => apply(selected)}
        >
          تأیید شهر
        </button>
      </div>
    </Dialog>
  );
}
