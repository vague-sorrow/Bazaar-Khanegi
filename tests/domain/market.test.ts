import test from "node:test";
import assert from "node:assert/strict";
import { seed, accounts } from "../../src/domain/seed.ts";
import { categories, validListing } from "../../src/domain/categories.ts";
import { estimate, parseNumber } from "../../src/domain/format.ts";
const { listings, makers } = seed();
test("initial public catalog and demonstration identities", () => {
  assert.deepEqual(
    accounts.slice(0,3).map((a) => [a.id, a.makerId]),
    [
      ["A01", "M01"],
      ["A02", "M02"],
      ["A03", undefined],
    ],
  );
  assert.equal(makers.length, 18);
  assert.equal(categories.length, 9);
  assert.equal(categories.flatMap((c) => Object.keys(c.children)).length, 47);
  assert.equal(listings.length, 72);
  makers.forEach((m) =>
    assert.ok(
      listings.some((l) => l.makerId === m.id && l.status === "active"),
    ),
  );
  listings.forEach((l, i) => {
    assert.equal(l.id, "L" + String(i + 1).padStart(2, "0"));
    assert.equal(l.leaf.split(".")[0], categories[Math.floor(i / 4) % 9].id);
    assert.ok(validListing(l), l.id);
  });
  const l = listings[4];
  assert.deepEqual(
    [l.makerId, l.leaf, l.city, l.delivery, l.gift, l.unit, l.supply, l.price],
    [
      "M02",
      "cake.dry",
      "تهران",
      ["local"],
      false,
      "pack",
      "ready",
      { kind: "fixed", amount: 280000 },
    ],
  );
  assert.equal(estimate(l.price, "۲", l.unit), 560000);
  const d = listings[20];
  assert.deepEqual(
    [d.makerId, d.leaf, d.price, d.delivery, d.unit],
    [
      "M01",
      "art.stationery",
      { kind: "from", amount: 120000 },
      ["post"],
      "piece",
    ],
  );
});
import { search, related, criteria } from "../../src/domain/catalog.ts";
test("number precision and category constraints", () => {
  for (const v of [
    "۱٬۰۰۰,۰۰۰",
    "1e3",
    "+1",
    "1.0",
    "۱۲,۳",
    "0",
    "1000000000",
    "NaN",
  ])
    assert.equal(parseNumber(v), null);
  assert.equal(parseNumber("٩٩٩٬۹۹۹٬999"), 999999999);
  assert.equal(estimate({ kind: "fixed", amount: 1002 }, "۱٫۲۵", "kg"), 1253);
  assert.throws(() => estimate({ kind: "fixed", amount: 1 }, "1.1", "pair"));
  assert.throws(() => estimate({ kind: "fixed", amount: 1 }, "1.0000", "g"));
  for (const i of [10, 14, 28, 33]) {
    const l = structuredClone(listings[i]);
    delete l.attrs.size;
    delete l.attrs.light;
    delete l.attrs.warning;
    assert.ok(!validListing(l));
  }
  for (let i = 0; i < 36; i += 4) {
    const l = listings[i];
    assert.ok(validListing({ ...l, leaf: categories[i / 4].id + ".other" }));
    assert.ok(
      !validListing({
        ...l,
        unit:
          l.unit === "pair"
            ? "kg"
            : "pair" === categories[i / 4].units.find((u) => u === "pair")
              ? "kg"
              : "pair",
      }),
    );
    assert.ok(!validListing({ ...l, leaf: "cake.bogus" }));
  }
});
test("DEMO-03 and discovery filters", () => {
  const find = (s: string) =>
    search({ makers, listings }, new URLSearchParams(s))
      .map((l) => l.id)
      .sort();
  const q = "category=art&leaf=art.stationery&gift=1";
  assert.deepEqual(find(q), ["L21", "L22", "L24"]);
  assert.deepEqual(find(q + "&supply=custom"), ["L21", "L24"]);
  assert.deepEqual(
    find(q + "&supply=custom&personal=1&min=120000&max=۱۲۰۰۰۰"),
    ["L21"],
  );
  assert.deepEqual(find("q=كيك 2   نفره مهتاب"), ["L08"]);
  assert.deepEqual(find("category=cake&allergens=none"), ["L07"]);
  assert.deepEqual(find("category=cake&allergens=گردو"), ["L05"]);
  assert.deepEqual(find("category=toy&age=36"), ["L33"]);
  assert.deepEqual(find("category=textile&size=EU 38&material=كتان"), ["L11"]);
  assert.equal(
    criteria(
      { listings, makers },
      new URLSearchParams("city=تهران&min=10&max=1"),
    ).params.toString(),
    new URLSearchParams("city=تهران").toString(),
  );
  for (const sort of ["asc", "desc"])
    assert.equal(
      search({ makers, listings }, new URLSearchParams({ sort })).at(-1)?.price
        .kind,
      "negotiable",
    );
  assert.equal(
    related(
      [...listings, ...["x", "y", "z"].map((id) => ({ ...listings[20], id }))],
      listings[20],
    ).length,
    4,
  );
});
test("all numeric boundaries and hidden attributes", () => {
  for (const [k, min, max, below, above, extra] of [
    ["price", 1, 999999999, 0, 1000000000, "1.0"],
    ["measure", 0.001, 9999, 0, 9999.001, "0.0010"],
    ["age", 0, 216, -1, 217, "1.1"],
    ["count", 1, 9999, 0, 10000, "1.0"],
    ["shelf", 1, 3650, 0, 3651, "1.1"],
    ["day", 1, 365, 0, 366, "1.1"],
    ["hour", 1, 8760, 0, 8761, "1.1"],
    ["axis", 0.1, 9999, 0, 9999.1, "1.10"],
  ] as const) {
    for (const n of [min, max]) assert.equal(parseNumber(String(n), k), n);
    for (const n of [below, above, extra])
      assert.equal(parseNumber(String(n), k), null);
  }
  const cake = listings[4],
    plant = listings[28];
  assert.ok(!validListing({ ...plant, leaf: "plant.dried" }));
  assert.ok(
    !validListing({ ...cake, attrs: { ...cake.attrs, design: "طرح" } }),
  );
  assert.ok(
    !validListing({
      ...cake,
      attrs: { ...cake.attrs, flavor: ["کاکائو", "كاكائو"] },
    }),
  );
  assert.ok(
    !validListing({
      ...cake,
      attrs: {
        ...cake.attrs,
        allergens: { status: "unknown", names: ["شیر"] } as never,
      },
    }),
  );
  assert.ok(
    !validListing({
      ...cake,
      price: { kind: "negotiable", amount: 1 } as never,
    }),
  );
  assert.ok(
    !validListing({
      ...cake,
      attrs: { ...cake.attrs, readyDate: "2025-02-29" },
    }),
  );
  assert.ok(
    !validListing({
      ...cake,
      attrs: {
        ...cake.attrs,
        weight: { value: 5, unit: "kg", hidden: true } as never,
      },
    }),
  );
});

import {
  allLocations,
  provinces,
  cityValues,
  canonicalCity,
} from "../../src/domain/locations.ts";
test("official snapshot covers 31 provinces and 1481 distinct cities including no-ad cities", () => {
  assert.equal(provinces.length, 31);
  assert.equal(allLocations.length, 1481);
  assert.equal(new Set(allLocations.map((c) => c.id)).size, 1481);
  assert.equal(new Set(cityValues.map((c) => canonicalCity(c))).size, 1481);
  const p = criteria(
    { listings, makers },
    new URLSearchParams({ city: "بیرجند" }),
  );
  assert.equal(p.params.get("city"), "بیرجند");
  assert.deepEqual(p.errors, {});
  assert.deepEqual(search({ listings, makers }, p.params), []);
});
test("shared city names are not silently matched across provinces", () => {
  const same = allLocations.filter((c) => c.name === "سردشت");
  assert.equal(same.length, 4);
  const fixture = [
    { ...listings[0], id: "specific", city: same[0].value },
    { ...listings[0], id: "ambiguous", city: "سردشت" },
    { ...listings[0], id: "other", city: same[1].value },
  ];
  assert.deepEqual(
    search(
      { listings: fixture, makers },
      new URLSearchParams({ city: same[0].value }),
    ).map((l) => l.id),
    ["specific"],
  );
  assert.deepEqual(
    search(
      { listings: fixture, makers },
      new URLSearchParams({ city: "سردشت" }),
    ).map((l) => l.id),
    ["ambiguous"],
  );
});

test("multiple supply cities are canonical, unique, and OR-filtered", () => {
  const data = { listings, makers };
  const raw = new URLSearchParams(
    "city=تهران&city=اصفهان&city=تهران&gift=1&sort=asc",
  );
  const result = criteria(data, raw);
  assert.deepEqual(result.params.getAll("city"), ["اصفهان", "تهران"]);
  assert.deepEqual(result.errors, {});
  assert.equal(result.params.get("gift"), "1");
  assert.equal(result.params.get("sort"), "asc");
  const expected = listings
    .filter(
      (l) =>
        l.status === "active" &&
        l.gift &&
        ["تهران", "اصفهان"].includes(canonicalCity(l.city)),
    )
    .map((l) => l.id)
    .sort();
  assert.deepEqual(
    search(data, result.params)
      .map((l) => l.id)
      .sort(),
    expected,
  );
  assert.equal(
    criteria(
      data,
      new URLSearchParams("city=اصفهان&city=تهران&gift=1&sort=asc"),
    ).params.toString(),
    result.params.toString(),
  );
  const unknown = criteria(
    data,
    new URLSearchParams("city=تهران&city=شهر ناموجود"),
  );
  assert.deepEqual(unknown.params.getAll("city"), ["تهران"]);
  assert.ok(unknown.errors.city);
  assert.deepEqual(search(data, new URLSearchParams("city=بیرجند")), []);
});

test("ranking uses actual view and accepted-order counts, never paused products, and stable ties", () => {
  const d = { listings, makers };
  const newest = search(d, new URLSearchParams("sort=new")).map((l) => l.id);
  const none = search(d, new URLSearchParams("sort=popular")).map((l) => l.id);
  assert.deepEqual(none, newest);
  const ranking = {
    views: { L21: 9, L05: 3, L36: 999 },
    confirmedOrders: { L05: 4, L21: 1, L36: 99 },
  };
  assert.deepEqual(
    search(d, new URLSearchParams("sort=popular"), ranking)
      .slice(0, 2)
      .map((l) => l.id),
    ["L21", "L05"],
  );
  assert.deepEqual(
    search(d, new URLSearchParams("sort=ordered"), ranking)
      .slice(0, 2)
      .map((l) => l.id),
    ["L05", "L21"],
  );
  assert.equal(
    search(d, new URLSearchParams("sort=popular&category=art"), ranking)[0].id,
    "L21",
  );
  assert.equal(
    search(d, new URLSearchParams("sort=ready"), ranking)[0].prep,
    null,
  );
});
