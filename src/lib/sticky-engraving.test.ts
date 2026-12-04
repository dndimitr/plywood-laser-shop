import assert from "node:assert/strict";
import test from "node:test";
import {
  productExpectsEngravingText,
  stickyAddBlockedByEngraving,
} from "./sticky-engraving";

test("default engraving placeholder expects text", () => {
  assert.equal(
    productExpectsEngravingText("Име, инициали, кратко послание…"),
    true,
  );
});

test("optional placeholder does not expect text unless required", () => {
  const hint = "Име или посвещение (по желание)";
  assert.equal(productExpectsEngravingText(hint), false);
  assert.equal(productExpectsEngravingText(hint, true), true);
});

test("sticky add blocks only an empty expected field", () => {
  assert.equal(
    stickyAddBlockedByEngraving({ text: "", expectsText: true }),
    true,
  );
  assert.equal(
    stickyAddBlockedByEngraving({ text: "   ", expectsText: true }),
    true,
  );
  assert.equal(
    stickyAddBlockedByEngraving({ text: "Мария", expectsText: true }),
    false,
  );
  assert.equal(
    stickyAddBlockedByEngraving({ text: "", expectsText: false }),
    false,
  );
});
