import { GrantError } from "@priemskiyyy/grant";
import type { Desk } from "src/types/internal/Desk";
import type { Trail } from "src/types/internal/Trail";

const isTrail = (value: unknown): value is Trail =>
  typeof value === "object" && value !== null && "checks" in value;

const describeWay = (name: string) => {
  if (name === "rights" || name === "changes") {
    return "Give yours another name, and use one `orpc()` for the whole app.";
  }

  return 'Give this one another name: needs(action, find, { as: "found" }).';
};

/** Remembers what stands in front of a procedure, and which names in its context are taken by that. */
export const createTrails = (): Pick<Desk, "follow" | "hand"> => {
  // In the context itself, because oRPC makes a new one for every step. Nobody else has this key.
  const OURS = Symbol("grant");

  return {
    follow: ({ context, errors: run }, names) => {
      const { [OURS]: known } = context;

      const trail = isTrail(known) ? known : { run, names: [], checks: [] };

      for (const name of names) {
        if (!trail.names.includes(name) && context[name] !== undefined) {
          throw new GrantError(
            "name taken",
            `your context has "${name}" already, and a procedure could not tell them apart. ${describeWay(name)}`,
          );
        }
      }

      return {
        run,
        names: [...trail.names, ...names],
        checks: trail.run === run ? trail.checks : [],
      };
    },
    hand: (trail) => ({ [OURS]: trail }),
  };
};
