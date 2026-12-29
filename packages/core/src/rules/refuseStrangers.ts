import { refuse } from "src/rules/refuse";

/** A typing mistake such as `nevr` would be a rule that nobody follows. */
export const refuseStrangers = (
  given: object,
  known: string[],
  at: string,
): void => {
  const stranger = Object.keys(given).find((name) => !known.includes(name));

  if (stranger !== undefined) {
    refuse(
      `${at} has "${stranger}", and only ${known.map((name) => `\`${name}\``).join(", ")} mean something here.`,
    );
  }
};
