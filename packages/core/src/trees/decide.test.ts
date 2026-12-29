import { decide } from "src/trees/decide";
import { holds } from "src/trees/holds";
import { listUnclear } from "src/trees/listUnclear";
import type { Leaf } from "src/types/Leaf";
import { expect, test } from "vitest";

const is = (value: string | number | boolean | null): Leaf => ({
  field: "x",
  op: "is",
  value,
});

const has = (value: string | null): Leaf => ({ field: "x", op: "has", value });
const lte: Leaf = { field: "x", op: "lte", value: 10 };
const gte: Leaf = { field: "x", op: "gte", value: 10 };

// `Array.from` would fill it.
const hole: string[] = [];

hole.length = 1;

test.each<[string, Leaf, unknown, string]>([
  ["the same text", is("a"), "a", "yes"],
  ["other text", is("a"), "b", "no"],
  ["nothing and nothing", is(null), null, "yes"],
  ["nothing and something", is("a"), null, "no"],
  ["a moment is not nothing", is(null), new Date(0), "no"],
  ["a moment and text", is("a"), new Date(0), "unclear"],
  ["a field that is not there", is(null), undefined, "unclear"],
  ["a number as text", is(10), "10", "unclear"],
  ["another number as text", is(10), "11", "no"],
  ["true as a number", is(true), 1, "unclear"],
  ["true and no number for it", is(true), 0, "no"],
  ["false as a number", is(false), 0, "unclear"],
  ["true as text", is(true), "true", "unclear"],
  ["true as a letter", is(true), "t", "unclear"],
  ["true in capitals", is(true), "TRUE", "unclear"],
  ["true as another word", is(true), "Yes", "unclear"],
  ["true as a switch", is(true), "on", "unclear"],
  ["false as a letter", is(false), "f", "unclear"],
  ["false, asked for true", is(true), "off", "no"],
  ["a word that is neither", is(true), "maybe", "no"],
  ["no text at all, which is 0 for JavaScript", is(false), "", "unclear"],
  ["false as a number in text", is(false), "0.0", "unclear"],
  ["true as a number in text", is(true), "01", "unclear"],
  ["true, asked for false as a number in text", is(false), "1.0", "no"],
  [
    "a letter, asked for in a column of true and false",
    is("t"),
    true,
    "unclear",
  ],
  [
    "a word, asked for in a column of true and false",
    is("OFF"),
    false,
    "unclear",
  ],
  ["the other word", is("yes"), false, "no"],
  ["a number, asked for in a column of text", is(10), "10.0", "unclear"],
  ["text, asked for in a column of numbers", is("10"), 10, "unclear"],
  ["a number that is too large for JavaScript", is(10), 10n, "unclear"],
  ["a list with it", has("a"), ["b", "a"], "yes"],
  ["a list without it", has("a"), ["b"], "no"],
  ["an empty list", has("a"), [], "no"],
  ["no list", has("a"), null, "no"],
  ["a list with a hole", has("a"), hole, "unclear"],
  ["a list as text", has("a"), '["a"]', "unclear"],
  ["a list with a moment", has("a"), [new Date(0)], "unclear"],
  ["a list with it and a moment", has("a"), [new Date(0), "a"], "yes"],
  ["a smaller number", lte, 9, "yes"],
  ["the same number", lte, 10, "yes"],
  ["a larger number", lte, 11, "no"],
  ["a smaller number, the other way", gte, 9, "no"],
  ["the same number, the other way", gte, 10, "yes"],
  ["no number is not small", lte, null, "no"],
  ["no number is not large", gte, null, "no"],
  ["a number as text is not guessed", lte, "9", "unclear"],
  ["not a number", lte, NaN, "unclear"],
])("%s", (_, leaf, x, verdict) => {
  expect(decide(leaf, { x })).toBe(verdict);
  expect(holds(leaf, { x })).toBe(verdict === "yes");
  expect(holds({ no: leaf }, { x })).toBe(verdict === "no");
  expect(listUnclear(leaf, { x })).toEqual(verdict === "unclear" ? ["x"] : []);
});

test("a field that is not there matters only when it decides", () => {
  const y: Leaf = { field: "y", op: "is", value: 1 };

  expect(decide({ and: [is(1), y] }, { y: 2 })).toBe("no");
  expect(decide({ and: [is(1), y] }, { y: 1 })).toBe("unclear");
  expect(decide({ or: [is(1), y] }, { y: 1 })).toBe("yes");
  expect(decide({ or: [is(1), y] }, { y: 2 })).toBe("unclear");
  expect(listUnclear({ and: [{ or: [is(1)] }, { no: y }] }, {})).toEqual([
    "x",
    "y",
  ]);
});

test("everything and nothing", () => {
  expect(holds({ and: [] }, {})).toBe(true);
  expect(holds({ or: [] }, {})).toBe(false);
});
