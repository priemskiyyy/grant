import { readConditions } from "src/rules/readConditions";
import { readLock } from "src/rules/readLock";
import { readNames } from "src/rules/readNames";
import { readRole } from "src/rules/readRole";
import { readWays } from "src/rules/readWays";
import { refuse } from "src/rules/refuse";
import { refuseStrangers } from "src/rules/refuseStrangers";
import type { Plan } from "src/types/Plan";
import { isRecord } from "src/utils/isRecord";

const KNOWN = ["can", "roles", "never", "inside", "only"];

const readPart = (part: unknown, at: string): [string, unknown][] => {
  if (part === undefined) {
    return [];
  }

  if (!isRecord(part)) {
    return refuse(`${at} has to be an object.`);
  }

  return Object.entries(part);
};

const readNever = (type: string, action: string, rules: unknown) => {
  const at = `\`never\` of "${type}.${action}"`;

  return new Map(
    readPart(rules, at).map(([rule, where]) => [
      rule,
      readConditions(where, `"${rule}" in ${at}`),
    ]),
  );
};

/** Reads the rules of one resource and checks them once more, for JavaScript and for rules that came through a cast. */
export const readResource = (type: string, resource: unknown): Plan => {
  if (!isRecord(resource)) {
    return refuse(`"${type}" is no resource. Make one with \`resource\`.`);
  }

  refuseStrangers(resource, KNOWN, `"${type}"`);

  const can = readNames(type, resource.can);

  if (resource.roles === undefined) {
    refuse(`"${type}" has no \`roles\`, so nobody could do anything with it.`);
  }

  const roles = new Map(
    readPart(resource.roles, `\`roles\` of "${type}"`).map(([role, what]) => [
      role,
      readRole({ type, can, role, what }),
    ]),
  );

  const nevers = new Map(
    readPart(resource.never, `\`never\` of "${type}"`).map(
      ([action, rules]) => {
        if (!can.includes(action)) {
          refuse(`\`never\` has "${type}.${action}", which is not in \`can\`.`);
        }

        return [action, readNever(type, action, rules)];
      },
    ),
  );

  const ways = new Map(
    readPart(resource.inside, `\`inside\` of "${type}"`).map(
      ([parent, way]) => [
        parent,
        readWays(way, `"${parent}" in \`inside\` of "${type}"`),
      ],
    ),
  );

  const locks = new Map(
    readPart(resource.only, `\`only\` of "${type}"`).map(([field, lock]) => [
      field,
      readLock(lock, roles, `"${field}" in \`only\` of "${type}"`),
    ]),
  );

  return { type, can, roles, nevers, ways, locks };
};
