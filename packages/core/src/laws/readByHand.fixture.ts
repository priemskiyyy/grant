import type { Things, Thing } from "src/laws/thing.fixture";
import type { Held } from "src/types/Held";
import type { Who } from "src/types/Who";

/*
 * The definition once more, word for word and without anything clever: no trees, no plans, nothing kept. It is slow, and nobody has to think to believe it.
 */

type Options = {
  rules: Things;
  who: Who | null;
  held: Held[];
  now: number;
  type: "thing" | "box";
  action: string;
  row: Thing;
};

const get = (from: unknown, name: string): unknown => {
  if (typeof from !== "object" || from === null || !Object.hasOwn(from, name)) {
    return undefined;
  }

  return Reflect.get(from, name);
};

const listEntries = (from: unknown): [string, unknown][] => {
  if (typeof from !== "object" || from === null) {
    return [];
  }

  return Object.entries(from);
};

const toList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) {
    return value;
  }

  return [value];
};

/** Does one word of a condition hold? `doubt` is what a missing fact makes of it. */
const holdsWord = (
  value: unknown,
  word: string,
  given: unknown,
  who: Who | null,
  doubt: boolean,
): boolean => {
  const fact = get(given, "my");
  let wanted = toList(given);

  if (typeof fact === "string") {
    // A guest has no id, and that is known.
    if (who === null && fact === "id") {
      return doubt && word === "not";
    }

    const known = who === null ? undefined : who[fact];

    if (known === undefined || known === null || known === Infinity) {
      return doubt;
    }

    wanted = toList(known);
  }

  if (word === "has") {
    return toList(value).some((item) => wanted.includes(item));
  }

  if (word === "not") {
    return !wanted.includes(value);
  }

  if (word === "is" || word === "in") {
    return wanted.includes(value);
  }

  if (wanted.some((limit) => typeof limit !== "number")) {
    return doubt;
  }

  return wanted.some((limit) => {
    if (typeof value !== "number" || typeof limit !== "number") {
      return false;
    }

    return (
      (word === "lte" && value <= limit) || (word === "gte" && value >= limit)
    );
  });
};

const holdsWhere = (
  where: unknown,
  row: Thing,
  who: Who | null,
  doubt: boolean,
) =>
  listEntries(where).every(([field, condition]) => {
    const value = get(row, field);
    const isPlain = typeof condition !== "object" || condition === null;

    if (isPlain || get(condition, "my") !== undefined) {
      return holdsWord(value, "is", condition, who, doubt);
    }

    return listEntries(condition).every(([word, given]) =>
      holdsWord(value, word, given, who, doubt),
    );
  });

export const readByHand = (options: Options): string => {
  const { rules, who, held, now, type, action, row } = options;
  const { roles, inside, never, only } = rules[type];

  /** What a role says about the action: the conditions of which one has to hold, or nothing. */
  const getRule = (role: Held["role"]): unknown[] | "always" | false => {
    if (typeof role !== "string") {
      return role.can.includes(`${type}.${action}`) && "always";
    }

    const what = get(roles, role);

    if (what === "everything") {
      return "always";
    }

    if (Array.isArray(what)) {
      return what.includes(action) && "always";
    }

    const rule = get(what, action);

    if (rule === "always") {
      return rule;
    }

    return rule !== undefined && toList(rule);
  };

  const isHere = (on: Held["on"]) => {
    if (on === "everywhere") {
      return true;
    }

    return (
      // What is new is not there yet, so nobody has a role on it.
      (on.type === type && on.id === row.id && action !== "create") ||
      toList(get(inside, on.type)).some((given) => {
        // Who else has it may do the same with it.
        const way = get(given, "shared") ?? given;

        if (typeof way === "string") {
          return get(row, way) === on.id;
        }

        return toList(get(row, `${get(way, "has")}`)).includes(on.id);
      })
    );
  };

  const all: Held[] = [...held, { role: "anyone", on: "everywhere" }];

  const live = all.filter(({ until, on }) => {
    const isOver =
      until !== undefined && until !== null && Number(until) <= now;

    return !isOver && isHere(on);
  });

  const mine = live.flatMap(({ role }) => {
    const rule = getRule(role);

    if (rule === false) {
      return [];
    }

    return [rule];
  });

  if (mine.length === 0) {
    return "role";
  }

  const isYes = mine.some(
    (rule) =>
      rule === "always" ||
      rule.some((where) => holdsWhere(where, row, who, false)),
  );

  if (!isYes) {
    return "row";
  }

  const [forbidden] = listEntries(get(never, action)).filter(([, where]) =>
    holdsWhere(where, row, who, true),
  );

  if (forbidden !== undefined) {
    return `never ${forbidden[0]}`;
  }

  const writers = get(get(only, "note"), "write");

  const canWrite =
    writers === undefined ||
    live.some(
      ({ role }) =>
        typeof role === "string" &&
        (toList(writers).includes(role) || get(roles, role) === "everything"),
    );

  // Whoever does not see a field does not change it either.
  const readers = get(get(only, "note"), "read");

  const canRead =
    readers === undefined ||
    live.some(
      ({ role }) =>
        typeof role === "string" &&
        (toList(readers).includes(role) || get(roles, role) === "everything"),
    );

  if (canRead && canWrite) {
    return "yes";
  }

  return "yes, without the note";
};
