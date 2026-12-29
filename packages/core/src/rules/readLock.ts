import { refuse } from "src/rules/refuse";
import { refuseStrangers } from "src/rules/refuseStrangers";
import type { RolePlan } from "src/types/RolePlan";
import { isRecord } from "src/utils/isRecord";
import { isString } from "src/utils/isString";

const readRoles = (roles: unknown, known: string[], at: string) => {
  if (roles === undefined) {
    return null;
  }

  if (!Array.isArray(roles) || !roles.every(isString)) {
    return refuse(`${at} has to be a list of roles.`);
  }

  const stranger = roles.find((role) => !known.includes(role));

  if (stranger !== undefined) {
    return refuse(
      `${at} names the role "${stranger}", which is not in \`roles\`.`,
    );
  }

  return [...roles];
};

/** Reads who sees and who changes one field. */
export const readLock = (
  lock: unknown,
  roles: Map<string, RolePlan>,
  at: string,
) => {
  if (!isRecord(lock)) {
    return refuse(`${at} has to be an object with \`read\` or \`write\`.`);
  }

  refuseStrangers(lock, ["read", "write"], at);

  const known = [...roles.keys()];
  const read = readRoles(lock.read, known, `\`read\` of ${at}`);
  const write = readRoles(lock.write, known, `\`write\` of ${at}`);

  const blind = write?.find(
    (role) =>
      read !== null &&
      !read.includes(role) &&
      // "everything" is also every field.
      roles.get(role)?.isEverything !== true,
  );

  if (blind !== undefined) {
    return refuse(
      `${at} lets "${blind}" write and not read. Whoever does not see a field types over what is in it. To replace something secret, make an action of it.`,
    );
  }

  return { read, write };
};
