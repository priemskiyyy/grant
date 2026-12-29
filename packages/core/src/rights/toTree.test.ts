import { toTree } from "src/rights/toTree";
import { readConditions } from "src/rules/readConditions";
import { holds } from "src/trees/holds";
import type { Who } from "src/types/Who";
import { expect, test } from "vitest";

const ALL = { and: [] };
const NOTHING = { or: [] };
const me = { my: "id" };

const ADA: Who = {
  id: "ada",
  team: null,
  limit: "much",
  regions: ["eu"],
  shops: [null],
  areas: ["eu", null],
};

test.each<[string, unknown, Who | null, object, object]>([
  ["a fact that is not there", { my: "boss" }, ADA, NOTHING, ALL],
  ["a fact that is null", { my: "team" }, ADA, NOTHING, ALL],
  ["a list with nothing in it but null", { my: "shops" }, ADA, NOTHING, ALL],
  ["a list with a null in it", { not: { my: "areas" } }, ADA, NOTHING, ALL],
  ["the name of every object", { my: "constructor" }, ADA, NOTHING, ALL],
  ["a limit that is text", { lte: { my: "limit" } }, ADA, NOTHING, ALL],
  ["the id of a guest", me, null, NOTHING, NOTHING],
  ["not the id of a guest", { not: me }, null, NOTHING, ALL],
  ["another fact of a guest", { my: "team" }, null, NOTHING, ALL],
  ["not another fact of a guest", { not: { my: "team" } }, null, NOTHING, ALL],
  ["an empty list", { in: [] }, ADA, NOTHING, NOTHING],
  ["nothing but an empty list", { not: [] }, ADA, ALL, ALL],
])("%s: a role gets nothing, and a never forbids", (_, x, who, role, never) => {
  const conditions = readConditions({ x }, "a rule");

  expect(toTree(conditions, { who, isNever: false })).toEqual(role);
  expect(toTree(conditions, { who, isNever: true })).toEqual(never);
});

test("not one of several is none of them, and not only another one than the first", () => {
  const conditions = readConditions({ x: { not: ["a", "b"] } }, "a rule");
  const tree = toTree(conditions, { who: ADA, isNever: false });

  expect(["a", "b", "c"].map((x) => holds(tree, { x }))).toEqual([
    false,
    false,
    true,
  ]);
});
