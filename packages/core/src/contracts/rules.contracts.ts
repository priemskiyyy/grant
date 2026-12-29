import { me } from "src/rules/me";
import { my } from "src/rules/my";
import { resource } from "src/rules/resource";

type Row = {
  id: string;
  state: "open" | "closed";
  total: number | null;
  tags: string[];
  day: string;
  since: Date;
  deleted: Date | null;
};

const of = resource<Row>();

// @ts-expect-error an unknown action in a role
of({ can: ["read"], roles: { a: ["write"] } });

// @ts-expect-error an unknown action in a role with conditions
of({ can: ["read"], roles: { a: { read: "always", write: "always" } } });

// @ts-expect-error an unknown field
of({ can: ["read"], roles: { a: { read: { colour: "red" } } } });

// @ts-expect-error a value that the field never has
of({ can: ["read"], roles: { a: { read: { state: "gone" } } } });

// @ts-expect-error only numbers are compared, because a database sorts text in its own way
of({ can: ["read"], roles: { a: { read: { day: { lte: "2027-01-01" } } } } });

// @ts-expect-error a list has something, it is not something
of({ can: ["read"], roles: { a: { read: { tags: "red" } } } });

// @ts-expect-error a moment that no phone and no JSON can compare
of({ can: ["read"], roles: { a: { read: { since: new Date(0) } } } });

// @ts-expect-error of a moment only whether there is one
of({ can: ["read"], roles: { a: { read: { deleted: new Date(0) } } } });

// @ts-expect-error an id is text and no number
of({ can: ["read"], roles: { a: { read: { total: me } } } });

// @ts-expect-error an unknown role in `only`
of({ can: ["read"], roles: { a: ["read"] }, only: { total: { read: ["b"] } } });

of({
  can: ["read"],
  roles: { a: ["read"] },
  // @ts-expect-error an unknown field in `only`
  only: { colour: { read: ["a"] } },
});

// @ts-expect-error an unknown field in `inside`
of({ can: ["read"], roles: { a: ["read"] }, inside: { team: "team" } });

// @ts-expect-error the list of all ancestors is no single id
of({ can: ["read"], roles: { a: ["read"] }, inside: { team: "tags" } });

of({
  can: ["read"],
  roles: { a: ["read"] },
  // @ts-expect-error a single id is no list, so nobody would ever be inside
  inside: { team: { has: "day" } },
});

// Who else has it, beside the place where it is.
of({
  can: ["read"],
  roles: { a: ["read"] },
  inside: { team: [{ shared: "id" }, { shared: { has: "tags" } }] },
});

of({
  can: ["read"],
  roles: { a: ["read"] },
  // @ts-expect-error an unknown field, also for who else has it
  inside: { team: { shared: "team" } },
});

of({
  can: ["read"],
  roles: { a: ["read"] },
  // @ts-expect-error a list without a word would be read as one id
  inside: { team: { shared: "tags" } },
});

// @ts-expect-error text is no list, although it has a length and an index
of({ can: ["read"], roles: { a: { read: { day: { in: "2027" } } } } });

// Lists that nobody can change, as `as const` and some schemas make them.
const OPEN = Object.freeze<Row["state"][]>(["open"]);
const teams = Object.freeze(["t1", "t2"]);

type Frozen = {
  id: string;
  state: "open" | "closed";
  parents: typeof teams;
};

export const frozen = resource<Frozen, { id: string; teams: typeof teams }>()({
  can: ["read"],
  roles: {
    a: {
      read: [
        { state: { in: OPEN } },
        { state: { not: OPEN } },
        { parents: { has: my("teams") } },
      ],
    },
  },
  inside: { team: { has: "parents" } },
});

// A list out of a left join has a null in it, and that is nobody's parent.
export const joined = resource<{ id: string; teams: (string | null)[] }>()({
  can: ["read"],
  roles: { a: ["read"] },
  inside: { team: { has: "teams" } },
});

// @ts-expect-error a rule is data and no function
of({ can: ["read"], roles: { a: { read: () => true } } });

of({
  can: ["read", "write"],
  roles: { a: ["read"] },
  never: {
    read: { old: { state: "closed" } },
    // @ts-expect-error an unknown action in `never`, beside a known one
    wirte: { old: { state: "closed" } },
  },
});

of({
  can: ["read"],
  roles: { a: ["read"] },
  // @ts-expect-error an unknown field in `never`, beside a known one
  never: { read: { old: { state: "closed", colour: "red" } } },
});

export const fine = of({
  can: ["read"],
  roles: {
    a: {
      read: [
        { tags: { has: me } },
        { state: { in: ["open"] }, total: { gte: my("limit"), lte: 100 } },
        { total: null, day: { not: ["2027-01-01"] } },
        { deleted: null },
        { deleted: { not: null } },
      ],
    },
  },
});

type Person = { id: string; regions: string[]; limit?: number };
type Order = { id: string; region: string; total: number; buyer: string };

const typed = resource<Order, Person>();

export const known = typed({
  can: ["read"],
  roles: {
    a: { read: { region: my("regions"), total: { lte: my("limit") } } },
    b: { read: { buyer: me } },
  },
});

// @ts-expect-error a fact that this person never has
typed({ can: ["read"], roles: { a: { read: { region: my("region") } } } });

// @ts-expect-error a number is never a region
typed({ can: ["read"], roles: { a: { read: { region: my("limit") } } } });

type UserId = string & { of: "user" };
type TeamId = string & { of: "team" };
type Branded = { id: TeamId; owner: UserId; members: UserId[] };

export const branded = resource<Branded>()({
  can: ["read"],
  roles: { a: { read: { owner: me, members: { has: me } } } },
});

const strict = resource<Branded, { id: UserId; teams: TeamId[] }>();

export const strictly = strict({
  can: ["read"],
  roles: { a: { read: { owner: me, id: my("teams") } } },
});

// @ts-expect-error the id of a team is never the id of a user
strict({ can: ["read"], roles: { a: { read: { owner: my("teams") } } } });

// @ts-expect-error a fact that nobody can compare
resource<Order, { id: string; since: Date }>();
