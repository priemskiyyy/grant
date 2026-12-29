# Contributing

Use Node 22.18, 24.11 or 26 and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm check` before you submit a change, and read its output. It is everything that the CI runs, and takes about ten minutes. [What was checked](docs/verification.md#what-each-check-proves) says what each command proves.

It needs a PostgreSQL: either `DATABASE_URL`, or its programs on this machine. `GRANT_POSTGRES_BIN` says where they are when nobody finds them. `test:tear` needs [Bun](https://bun.sh).

**This library is about security. Never make a red test green by loosening a rule.** When you are not sure what the answer should be, it is the closed one, and the question goes into the pull request.

- A change of what an answer means begins in `packages/core/src/laws/readByHand.fixture.ts`. It is the definition a second time, without the clever parts, and nobody copies code from `src` into it.
- A new check is seen failing once, with a planted bug in `scripts/mutants.mjs`.
- `node scripts/mutate.mjs "part of a name"` plants only those. `GRANT_RUNS=20000` asks more, and `GRANT_SEED` the same again.

## On a real phone

No machine does this check for us, so somebody does it by hand: take a role away on the server, and see the button go away in a React Native app that is open. Then once more without a network, and once more after the app was in the background. [`examples/expo`](examples/expo/README.md) is the app for it, with the steps. Write the device, the version and what you saw into [What was checked](docs/verification.md#phones).
