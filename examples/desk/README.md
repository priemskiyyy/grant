# A small help desk

Tickets, folders and teams, with a database, a server and a page, and every package of [Grant](../../README.md) in it.

```sh
pnpm install
pnpm build
pnpm dev:example
```

Open the address, and sign in as Ada. **Then open it again in a private window** as Cleo. Ada takes a role away from Cleo, and the buttons of Cleo go dark in the other window. The button at the bottom is the devtools: it shows why, and the page as somebody else sees it.

| Who  | Is                     |
| ---- | ---------------------- |
| Ada  | admin, everywhere      |
| Bob  | lead, only in Support  |
| Cleo | agent, only in Support |
| Eve  | customer               |

The database is [PGlite](https://pglite.dev), a real Postgres that lives in the process. Everything is as before after a restart.

## Where to look

| File                                                     | What is in it                                                                          |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [`src/resources.ts`](src/resources.ts)                   | Who may do what. The rest only asks                                                    |
| [`src/server/app.ts`](src/server/app.ts)                 | Every route, with `needs`                                                              |
| [`src/server/tables.ts`](src/server/tables.ts)           | The table of roles, and the `revision`                                                 |
| [`src/server/changeRoles.ts`](src/server/changeRoles.ts) | The one door for changes: a transaction, a higher number, and a word to the open pages |
| [`src/web/explain.ts`](src/web/explain.ts)               | Why not, for people. A new `never` does not compile without words                      |
| [`src/tests/desk.test.ts`](src/tests/desk.test.ts)       | The attack, and the proof that it would notice a mistake                               |
| [`grant.config.ts`](grant.config.ts)                     | For `pnpm rights`, `pnpm exec grant why cleo ticket.reply k4` and the lock             |

Signing in is a cookie that anybody can write, because this is about rights and not about passwords. Do not copy that part.
