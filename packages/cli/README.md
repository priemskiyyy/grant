# @priemskiyyy/grant-cli

The `grant` command for [Grant](https://github.com/priemskiyyy/grant): why somebody may not, what every role may do, and an attack on your own server.

```sh
pnpm add -D @priemskiyyy/grant-cli
pnpm exec grant --help
```

> **Never run `npx grant` or `pnpm dlx grant`.** On npm, `grant` alone is a package of somebody else, and these two would download and run it. `pnpm exec grant` and `npx --no-install grant` run only what you installed.

```text
$ grant why ada ticket.reply k3
no, never closed, for ada
agent on team t1: yes
  - assignee is me
  + team is my teams
never closed: forbids
  + state is "closed"
```

## The config

Beside your `package.json`, in `grant.config.ts`:

```ts
import { defineConfig } from "@priemskiyyy/grant-cli";
import { grant } from "src/server/grant";

export default defineConfig({ grant });
```

It is typed by your rules, and only `grant` has to be there. The paths of a bundler work: `src/server/grant` starts at the folder of the config. `--config` takes another file.

If your app needs more than Node to run, such as `tsx`, say so: `NODE_OPTIONS="--import tsx" pnpm exec grant`.

## The commands

|                                         |                                                                                                            | needs                                    |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `grant list [type]`                     | What every role may do, and when                                                                           |                                          |
| `grant why <person> <type.action> [id]` | Every step of an answer. `--guest` for nobody, `--row '{"team":"t1"}'` for an object that is not there yet | an `adapter`, and `find`                 |
| `grant lock`                            | Writes down what every role may do, in `grant.lock.json`                                                   |                                          |
| `grant lock --check`                    | Compares, and fails when somebody may do something else than yesterday                                     |                                          |
| `grant attack [type]`                   | Sends everybody to your server, and compares what it did with the rules                                    | `attack`, `attackList` or `attackFields` |
| `grant stress [type]`                   | Takes roles away while requests run. `--runs 1000 --seed 7`                                                | `stress`                                 |
| `grant plant [type]`                    | Puts mistakes into the rules, and tells which of them your attack does not notice                          | `attack`                                 |
| `grant unknown`                         | Roles in your database that the code does not know any more                                                | `held`                                   |

It exits with 0 when no problem was found, with 1 when there was one, and with 2 when it could not do it. `--json` answers for a program.

## A lock for the review

```sh
grant lock          # once, and after every change that you want
grant lock --check  # in the CI
```

Somebody tidies up the rules, and a role can suddenly do more. Nothing is red, because every test still passes. With the lock, the CI is, and says what it is:

```text
$ grant lock --check
Compared 9 facts with grant.lock.json. When a change is right, `grant lock` writes it down, and a person reads it in the review.

1 problem:

  more: ticket.delete by agent: not there -> always
```

`more` stands first, then `other`, where only a person knows which is wider, and `less` at the end. It fails for all three, because an old lock would not notice the next one.

## An attack on your server

```ts
import { defineConfig } from "@priemskiyyy/grant-cli";
import { grant } from "src/server/grant";
import { askAs } from "src/tests/ask";
import { putTickets } from "src/tests/put";
import { rows } from "src/tests/rows";

export default defineConfig({
  grant,
  attack: {
    ticket: {
      rows,
      who: { id: "cleo" },
      actions: ["read", "reply"],
      // Writes the roles of this person into the database, and sends a real request.
      ask: async ({ person, action, row }) => {
        await putTickets([row]);

        const { status } =
          action === "read"
            ? await askAs(person, "GET", `/tickets/${row.id}`)
            : await askAs(person, "POST", `/tickets/${row.id}/reply`);

        return status === 200;
      },
    },
  },
});
```

The options are those of [`attack`, `attackList`, `attackFields` and `stress`](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md), without `grant` and `type`.

```text
$ grant attack
Sent 1,240 requests.

1 problem:

  agent of another team could delete k1
```

**It really does what it asks for.** `delete` deletes. Point it at a database for tests, and never at the one of your customers.

`grant plant` asks the other question: would the attack notice a mistake at all? It forgets a condition, gives an action too many, and attacks again. A mistake that is missed mostly needs one more object in `rows`. When you have looked at one and it changes nothing, write its name into `except`.

## After an update

A role that you rename in the code is still in your database under its old name, and gives nothing from then on. `held` gives every role that somebody holds, and `grant unknown` finds those:

```ts
import { defineConfig } from "@priemskiyyy/grant-cli";
import { grant } from "src/server/grant";
import { loadHeld } from "src/server/loadRights";

export default defineConfig({ grant, held: loadHeld });
```

It needs Node 22.18, 24.11 or later, because it reads your TypeScript without a build.

## License

MIT
