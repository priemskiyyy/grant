import fc from "fast-check";

const { GRANT_RUNS = "1000", GRANT_SEED } = process.env;

// Whoever plants bugs asks the same question twice, and both times it has to be the same one.
if (GRANT_SEED !== undefined) {
  fc.configureGlobal({ seed: Number(GRANT_SEED) });
}

/** So many random people and rules for each law. `GRANT_RUNS=20000 pnpm test:unit` asks for more. */
export const RUNS = Number(GRANT_RUNS);
