import fc from "fast-check";
import type { Held } from "src/types/Held";
import type { Resource } from "src/types/Resource";
import type { Who } from "src/types/Who";

/** Something with a field of every kind that a rule can look at. */
export type Thing = {
  id: string;
  team: string | null;
  parents: string[];
  owner: string;
  state: "open" | "closed";
  size: number | null;
  isLocked: boolean | null;
  note: string;
};

export type Things = { thing: Resource<Thing>; box: Resource<Thing> };

export const NOW = 1_800_000_000_000;

export const ACTIONS = ["create", "read", "change", "delete"];

// Few values, so that they meet often.
const text = fc.constantFrom("ada", "bob", "t1", "t2");
const size = fc.constantFrom(0, 10, 100);

export const things: fc.Arbitrary<Thing> = fc.record({
  id: fc.constantFrom("1", "2", "3"),
  team: fc.option(text),
  parents: fc.uniqueArray(text, { maxLength: 2 }),
  owner: text,
  state: fc.constantFrom("open", "closed"),
  size: fc.option(size),
  isLocked: fc.option(fc.boolean()),
  note: fc.constant("secret"),
});

// `nothing` is a fact that nobody ever has.
const textFact = fc.constantFrom(
  { my: "id" },
  { my: "teams" },
  { my: "boss" },
  { my: "nothing" },
);

const numberFact = fc.constantFrom({ my: "limit" }, { my: "nothing" });

const textCondition = (value: fc.Arbitrary<string | null>) =>
  fc.oneof(
    value,
    textFact,
    fc.record({ not: fc.oneof(value, textFact) }),
    fc.record({ not: fc.array(value, { maxLength: 2 }) }),
    fc.record({ in: fc.oneof(fc.array(value, { maxLength: 2 }), textFact) }),
  );

const sizeCondition = fc.oneof(
  fc.option(size),
  fc.record({ gte: fc.oneof(size, numberFact) }),
  fc.record({ lte: fc.oneof(size, numberFact) }),
  fc.record({ gte: fc.oneof(size, numberFact), lte: size, not: size }),
);

const conditions = {
  team: textCondition(fc.option(text)),
  owner: textCondition(text),
  parents: fc.record({ has: fc.oneof(text, textFact) }),
  state: textCondition(fc.constantFrom("open", "closed")),
  size: sizeCondition,
  isLocked: fc.option(fc.boolean()),
};

// Many conditions at once hardly ever hold, so most rules have one.
const never = fc.oneof(
  fc.record(conditions, { requiredKeys: [] }),
  ...Object.entries(conditions).map(([field, condition]) =>
    fc.record({ [field]: condition }),
  ),
);

const where = never.filter((one) => Object.keys(one).length > 0);

const rule = fc.oneof(
  fc.constant("always"),
  where,
  fc.array(where, { maxLength: 2 }),
);

const byAction = <Value>(value: fc.Arbitrary<Value>) =>
  fc.dictionary(fc.constantFrom(...ACTIONS), value);

const role = fc.oneof(
  fc.constant("everything"),
  fc.subarray(ACTIONS),
  byAction(rule),
);

const lock = fc
  .record(
    {
      read: fc.subarray(["admin", "member", "guest"]),
      write: fc.subarray(["admin", "member", "guest"]),
    },
    { requiredKeys: [] },
  )
  .map(({ read, write }) => ({
    ...(read !== undefined && { read }),
    // Nobody writes what they do not see.
    ...(write !== undefined && {
      write: write.filter((name) => read === undefined || read.includes(name)),
    }),
  }));

const way = fc.constantFrom(
  "team",
  { has: "parents" },
  { shared: "team" },
  { shared: { has: "parents" } },
);

const definition = fc.record(
  {
    can: fc.constant(ACTIONS),
    roles: fc.record(
      { admin: role, member: role, guest: role, anyone: role },
      { requiredKeys: ["admin", "member", "guest"] },
    ),
    never: byAction(fc.dictionary(fc.constantFrom("frozen", "old"), never)),
    inside: fc.record(
      { team: fc.oneof(way, fc.array(way, { maxLength: 2 })), box: way },
      { requiredKeys: [] },
    ),
    only: fc.record({ note: lock, size: lock }, { requiredKeys: [] }),
  },
  { requiredKeys: ["can", "roles"] },
);

/** Rules that nobody would write, so that no law holds only for the ones that somebody did. */
export const rules: fc.Arbitrary<Things> = fc.record({
  thing: definition,
  box: definition,
});

const place = fc.oneof(
  fc.constant<"everywhere">("everywhere"),
  fc.record({
    type: fc.constantFrom("team", "box", "thing", "planet"),
    id: fc.constantFrom("1", "2", "t1", "t2"),
  }),
);

const custom = fc.record({
  name: fc.constant("Mine"),
  can: fc.subarray([
    "thing.read",
    "thing.change",
    "box.read",
    "box.delete",
    "thing.fly",
    "everything",
  ]),
});

export const helds: fc.Arbitrary<Held> = fc.record(
  {
    role: fc.oneof(
      { weight: 4, arbitrary: fc.constantFrom("admin", "member", "guest") },
      fc.constantFrom("ghost", "constructor", "__proto__", "anyone"),
      custom,
    ),
    on: place,
    until: fc.constantFrom(
      1,
      NOW,
      NOW + 1,
      null,
      new Date(NOW),
      new Date(NOW + 1),
    ),
  },
  { requiredKeys: ["role", "on"] },
);

const whos: fc.Arbitrary<Who | null> = fc.option(
  fc
    .record(
      {
        id: fc.constantFrom("ada", "bob"),
        teams: fc.oneof(text, fc.uniqueArray(text, { maxLength: 2 })),
        boss: fc.option(text),
        limit: fc.oneof(size, fc.constantFrom("much", Infinity)),
      },
      { requiredKeys: ["id"] },
    )
    .map((who) => ({ ...who })),
);

export const people = fc.record({
  who: whos,
  held: fc.array(helds, { maxLength: 3 }),
});
