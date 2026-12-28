import test from "node:test";
import assert from "node:assert/strict";
import { persianDigits, parseNumber, moneyDigits, moneyDisplay } from "../../src/domain/format.ts";
test("number field digit display preserves numeric meaning and separators", () => {
  assert.equal(persianDigits("250000"), "۲۵۰۰۰۰");
  assert.equal(persianDigits("١٢3,45۶.7"), "۱۲۳,۴۵۶.۷");
  assert.equal(parseNumber(persianDigits("250000")), 250000);
  assert.equal(parseNumber(persianDigits("2.5"), "measure"), 2.5);
  assert.equal(persianDigits("1406/01/15"), "۱۴۰۶/۰۱/۱۵");
});

test("all money inputs group digits while keeping exact numerical meaning", () => {
  for (const value of ["620000", "٦٢٠٠٠٠", "۶۲۰٬۰۰۰", "620,000"]) {
    assert.equal(moneyDisplay(value),"۶۲۰٬۰۰۰");
    assert.equal(moneyDigits(value),"۶۲۰۰۰۰");
    assert.equal(parseNumber(moneyDisplay(value)),620000);
  }
  assert.equal(moneyDisplay(""),"");
  assert.equal(moneyDisplay("۱۲x"),"۱۲x");
  assert.equal(parseNumber(moneyDisplay("۱۲x")),null);
});
