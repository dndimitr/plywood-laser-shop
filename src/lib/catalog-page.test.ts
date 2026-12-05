import assert from "node:assert/strict";
import test from "node:test";
import { catalogPageCount, catalogPageHref } from "./catalog-page";

test("catalog page 1 is the bare catalog path", () => {
  assert.equal(catalogPageHref(1), "/katalog");
  assert.equal(catalogPageHref(2), "/katalog?page=2");
  assert.equal(catalogPageHref(2, "топер"), "/katalog?q=%D1%82%D0%BE%D0%BF%D0%B5%D1%80&page=2");
});

test("page count covers every product", () => {
  assert.equal(catalogPageCount(0), 1);
  assert.equal(catalogPageCount(48), 1);
  assert.equal(catalogPageCount(49), 2);
  assert.equal(catalogPageCount(272), 6);
});
