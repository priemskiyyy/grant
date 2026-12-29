import { refuse } from "src/rules/refuse";
import { isString } from "src/utils/isString";

/** What `rights.ticket` already has. */
const TAKEN = ["pick", "fields", "give"];

/** A "." stands between a resource and its action, and with a `then` JavaScript would wait for it like for a promise. */
const isName = (name: string) =>
  name !== "" && !name.includes(".") && name !== "then";

const RULE =
  'A name is not empty, has no "." in it, and is not "then", which JavaScript takes for a promise.';

/** Reads `can`. */
export const readNames = (type: string, can: unknown): string[] => {
  if (!isName(type)) {
    refuse(`a resource cannot be called "${type}". ${RULE}`);
  }

  if (!Array.isArray(can) || !can.every(isString)) {
    return refuse(`\`can\` of "${type}" has to be a list of actions.`);
  }

  for (const action of can) {
    if (TAKEN.includes(action)) {
      refuse(
        `"${type}.${action}" is a function of Grant. Call the action something else.`,
      );
    }

    if (!isName(action)) {
      refuse(`"${type}" cannot have the action "${action}". ${RULE}`);
    }
  }

  return [...can];
};
