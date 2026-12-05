import assert from "node:assert/strict";
import test from "node:test";
import {
  mentionsEngravedName,
  productSuitsNameGift,
} from "./name-gifts";

test("matches a name engraving and not letters inside another word", () => {
  assert.equal(mentionsEngravedName("Топер с име и възраст"), true);
  assert.equal(mentionsEngravedName("Гравирани имена и година"), true);
  assert.equal(mentionsEngravedName("Именна табела за къщичка"), true);
  assert.equal(
    mentionsEngravedName("Чисти прави линии, симетричен ритъм"),
    false,
  );
});

test("a product suits a name gift only from its own copy", () => {
  assert.equal(
    productSuitsNameGift({
      name: "Панел „Гръцки ключ“",
      description: "Чисти прави линии, симетричен ритъм.",
    }),
    false,
  );
  assert.equal(
    productSuitsNameGift({
      name: "Ключодържател с гравирано име",
      description: "Малък подарък.",
    }),
    true,
  );
});
