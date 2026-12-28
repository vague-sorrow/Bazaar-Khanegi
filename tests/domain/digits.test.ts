import test from "node:test";
import assert from "node:assert/strict";
import { persianDigits, parseNumber } from "../../src/domain/format.ts";
test("number field digit display preserves numeric meaning and separators", () => {
  assert.equal(persianDigits("250000"), "۲۵۰۰۰۰");
  assert.equal(persianDigits("١٢3,45۶.7"), "۱۲۳,۴۵۶.۷");
  assert.equal(parseNumber(persianDigits("250000")), 250000);
  assert.equal(parseNumber(persianDigits("2.5"), "measure"), 2.5);
  assert.equal(persianDigits("1406/01/15"), "۱۴۰۶/۰۱/۱۵");
});
