let count = 0;

/** A key for each Grant. With one for all of them, the rights of one would answer for the rules of another. */
export const createKey = (): string => {
  count += 1;

  return `@priemskiyyy/grant-effect/Rights/${count}`;
};
