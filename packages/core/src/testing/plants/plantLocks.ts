import { setEntry } from "src/testing/plants/setEntry";
import type { Plan } from "src/types/Plan";
import type { Planted } from "src/types/Planted";
import { unique } from "src/utils/unique";

type Lock = { read: string[] | null; write: string[] | null };

const SIDES: (keyof Lock)[] = ["read", "write"];

/** Whoever does not see a field does not write it either, so one of them may take the other along. */
const settle = ({ read, write }: Lock, changed: keyof Lock): Lock => {
  if (read === null || write === null) {
    return { read, write };
  }

  if (changed === "read") {
    return { read, write: write.filter((role) => read.includes(role)) };
  }

  return { read: unique([...read, ...write]), write };
};

/** Every locked field once open to everybody, and once to one role too many or too few. */
export const plantLocks = (plan: Plan): Planted<Plan>[] =>
  [...plan.locks].flatMap(([field, lock]) =>
    SIDES.flatMap((side) => {
      const roles = lock[side];

      if (roles === null) {
        return [];
      }

      const others = [...plan.roles.keys()].filter(
        (role) => !roles.includes(role),
      );

      const changes: Planted<string[] | null>[] = [
        { name: "everybody", value: null },
        ...roles.map((role) => ({
          name: `not ${role}`,
          value: roles.filter((one) => one !== role),
        })),
        ...others.map((role) => ({
          name: `also ${role}`,
          value: [...roles, role],
        })),
      ];

      return changes.map(({ name, value }) => ({
        name: `${plan.type}.${field} only ${side}: ${name}`,
        value: {
          ...plan,
          locks: setEntry(
            plan.locks,
            field,
            settle({ ...lock, [side]: value }, side),
          ),
        },
      }));
    }),
  );
