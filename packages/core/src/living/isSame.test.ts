import { runInNewContext } from "node:vm";
import { isSame } from "src/living/isSame";
import { expect, test } from "vitest";

const now = new Date(0);

test.each<{ name: string; one: unknown; other: unknown; is: boolean }>([
  { name: "a number", one: 1, other: 1, is: true },
  { name: "NaN", one: NaN, other: NaN, is: true },
  { name: "text and a number", one: "1", other: 1, is: false },
  {
    name: "what is inside, in any order",
    one: { status: "no", needs: ["a"] },
    other: { needs: ["a"], status: "no" },
    is: true,
  },
  {
    name: "something else inside",
    one: { status: "no", needs: ["a"] },
    other: { status: "no", needs: ["b"] },
    is: false,
  },
  {
    name: "a field that is not there",
    one: { a: undefined },
    other: { b: undefined },
    is: false,
  },
  { name: "one field more", one: {}, other: { a: 1 }, is: false },
  { name: "a shorter list", one: [1], other: [1, 2], is: false },
  { name: "a list and an object", one: [], other: {}, is: false },
  { name: "nothing and an object", one: null, other: {}, is: false },
  {
    name: "without a prototype",
    one: Object.create(null),
    other: {},
    is: true,
  },
  {
    name: "two of another realm",
    one: runInNewContext('({ status: "no", needs: ["a"] })'),
    other: runInNewContext('({ status: "no", needs: ["a"] })'),
    is: true,
  },
  {
    name: "one of another realm and one of ours",
    one: runInNewContext('({ status: "no", needs: ["a"] })'),
    other: { status: "no", needs: ["a"] },
    is: true,
  },
  {
    name: "two dates of another realm",
    one: runInNewContext("new Date(1)"),
    other: runInNewContext("new Date(2)"),
    is: false,
  },
  { name: "two sets", one: new Set([1]), other: new Set([2]), is: false },
  { name: "two dates", one: new Date(1), other: new Date(2), is: false },
  { name: "the same date", one: now, other: now, is: true },
])("$name: $is", ({ one, other, is }) => {
  expect(isSame(one, other)).toBe(is);
  expect(isSame(other, one)).toBe(is);
});
