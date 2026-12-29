import type { Held } from "src/types/Held";

type Role = {
  name: string;
  role: Held["role"];
  /** How many actions it has. */
  size: number;
};

type Place = { name: string; type: string; id: string };

type Options = {
  roles: Role[];
  /** Where the small role is held. */
  here: Place[];
  /** An id that no object has. The bigger role is held there. */
  another: string;
};

/** People with two roles: the smallest one here, and each other one where it is worth nothing. For a server that finds the role in one line of its table and the place in the next one. */
export const listMixed = ({ roles, here, another }: Options) => {
  const [smallest, ...others] = [...roles].sort(
    (one, other) => one.size - other.size,
  );

  if (smallest === undefined) {
    return [];
  }

  return here.flatMap(({ name, type, id }) =>
    others.map((other): { name: string; held: Held[] } => ({
      name: `${smallest.name} ${name} and ${other.name} of another ${type}`,
      // The one that is worth nothing comes first, for a server that looks at the first one.
      held: [
        { role: other.role, on: { type, id: another } },
        { role: smallest.role, on: { type, id } },
      ],
    })),
  );
};
