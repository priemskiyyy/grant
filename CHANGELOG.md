# Changelog

All packages have one version.

## @priemskiyyy/grant 0.2.1 - 2026-12-31

- What comes from another JavaScript realm is read like what comes from yours. A test in Jest runs in a realm of its own, so what `await response.json()` and `structuredClone()` give there comes from another one. A finished app is hardly affected, because it has one realm.
  - `isSame` said that two answers of another realm are never the same, and now looks at what is in them. The bindings for React, Vue, Solid and Svelte compare what you select with it.
  - `until` may be a `Date` of another realm. It was refused as "no moment", so nobody got a right too much.

## @priemskiyyy/grant-hono 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-orpc 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-effect 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-drizzle 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-react 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-vue 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-solid 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-svelte 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-http 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-simulcast 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-devtools 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant-cli 0.2.1 - 2026-12-31

- Nothing new here. All packages have one version.

## @priemskiyyy/grant 0.2.0 - 2026-12-30

- **Breaking:** `until` of the type `Held` is `number | Date | null`, and was `number | null`. Code of yours that reads it out of a `Held` may not compile any more. What Grant hands out has the type `Kept`, where `until` is a number or is not there, so take that type for it. Where you read a `Held` of your own, ask for `until instanceof Date` first and take `until.getTime()`. Nothing changes in your database or in what goes over the wire.
- `until` may be a `Date` as well, wherever you hand roles to Grant: in `held` of `with`, `start` and an adapter, and in `give`. What comes out stays a number, and so do JSON and `HeldOf`. JSON makes a text of a `Date`, and a text is refused, so a server still sends the milliseconds.
- `createExplain` makes the function that says to people why not. It asks for a sentence for each `because` and for each name under `never`, and does not compile without one of them. `DecisionOf<typeof resources>` is the type of what it takes, for a button that says why not.
- `change` of a fixture for `testAdapter` gets `Kept[]`, where `until` is a number and never null. A `(held: Held[]) => …` still fits.

## @priemskiyyy/grant-hono 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-orpc 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-effect 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-drizzle 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-react 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-vue 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-solid 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-svelte 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-http 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-simulcast 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-devtools 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant-cli 0.2.0 - 2026-12-30

- Requires `@priemskiyyy/grant` 0.2. It has no other change.

## @priemskiyyy/grant 0.1.0 - 2026-12-29

The first version.

- `resource`, `me` and `my`: rules as data, with `never`, `inside` with `shared`, `only` and `anyone`.
- `Grant`: `with`, `for`, `start`, `refresh`, `blank`, `dispose`, `list`, `unknown`, and `rights`, `status`, `diagnostics` and `answers` to listen to.
- `rights.ticket.reply(ticket)` with `ever`, `where`, `needs` and `why`, and `pick`, `fields` and `give` for each resource.
- `every`, `some`, `select`, `admit`, `question`, `holds`, `isSame`, `describeDecision`, `describeWhy` and `describeHeld`.
- `/testing`: `matrix`, `attack`, `attackList`, `attackFields`, `attackGive`, `plant`, `stress`, `createPeople`, `createRows`, `createLock`, `compareLocks` and `testAdapter`.
- `/mock`: `createTestGrant` and `createMockAdapter`.
- A skill for coding agents, `rights`.

## @priemskiyyy/grant-hono 0.1.0 - 2026-12-29

The first version: `needs` in front of a route, and `rights` for a list. For Hono 4 and 5.

## @priemskiyyy/grant-orpc 0.1.0 - 2026-12-29

The first version for oRPC 1: `needs`, `rights`, and `refusals` for the errors that a client knows by type.

## @priemskiyyy/grant-effect 0.1.0 - 2026-12-29

The first version for Effect 4: `needs`, `Rights` and `provide`, with `NoRole`, `NotThisRow`, `Never`, `FieldLocked`, `Hidden` and `RightsUnavailable`.

## @priemskiyyy/grant-drizzle 0.1.0 - 2026-12-29

The first version: `drizzle`, for Postgres, SQLite and D1.

## @priemskiyyy/grant-react 0.1.0 - 2026-12-29

The first version: `GrantProvider`, `useRights`, `useGrantStatus`, `useGrant` and `Can`.

## @priemskiyyy/grant-vue 0.1.0 - 2026-12-29

The first version for Vue 3.5: `GrantProvider`, `useRights`, `useGrantStatus` and `useGrant`.

## @priemskiyyy/grant-solid 0.1.0 - 2026-12-29

The first version for Solid 1: `GrantProvider`, `useRights`, `useGrantStatus` and `useGrant`.

## @priemskiyyy/grant-svelte 0.1.0 - 2026-12-29

The first version for Svelte 5: `GrantProvider`, `useRights`, `useGrantStatus` and `useGrant`.

## @priemskiyyy/grant-http 0.1.0 - 2026-12-29

The first version: `http`, with `wake`, `foreground` and `every`.

## @priemskiyyy/grant-simulcast 0.1.0 - 2026-12-29

The first version: `simulcast`, over every provider of Simulcast.

## @priemskiyyy/grant-devtools 0.1.0 - 2026-12-29

The first version: `createRecorder`, `createPreview`, `describeRecording`, and a panel for React and for any other page.

## @priemskiyyy/grant-cli 0.1.0 - 2026-12-29

The first version of the `grant` command.
