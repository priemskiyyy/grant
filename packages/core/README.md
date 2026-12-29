# @priemskiyyy/grant

**Who may do what, and why not.** The rules are written once, as data, and the server, the query of a list and the button ask the same ones. This is the core. It knows no server, no database and no React.

> This is the first version. [What was checked, and what was not](https://github.com/priemskiyyy/grant/blob/main/docs/verification.md).

```sh
pnpm add @priemskiyyy/grant
```

```ts
import { Grant, me, resource } from "@priemskiyyy/grant";

type Folder = { id: string; team: string; owner: string; isLocked: boolean };

const grant = new Grant({
  resources: {
    folder: resource<Folder>()({
      can: ["create", "read", "rename", "delete"],
      roles: {
        viewer: ["read"],
        editor: {
          create: "always",
          read: "always",
          rename: "always",
          delete: { owner: me },
        },
      },
      never: { delete: { locked: { isLocked: true } } },
      inside: { team: "team" },
    }),
  },
});

const rights = grant.with({
  who: { id: "ada" },
  held: [{ role: "editor", on: { type: "team", id: "t1" } }],
});

const folder: Folder = { id: "f1", team: "t1", owner: "ada", isLocked: true };

rights.folder.rename(folder); // { status: "yes" }
rights.folder.delete(folder); // { status: "no", because: "never", rule: "locked" }
rights.folder.read({ ...folder, team: "t2" }); // { status: "no", because: "role", needs: ["viewer", "editor"] }
```

| Entry                        | What is in it                                                                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@priemskiyyy/grant`         | `resource`, `me` and `my` for the rules, `Grant` for the answers, `every` and `some` to join them, `select` to follow one, `createExplain` to say why not, `admit` for a server |
| `@priemskiyyy/grant/testing` | `matrix`, `attack`, `attackList`, `attackFields`, `attackGive`, `plant`, `stress`, `createLock` and `testAdapter`                                                               |
| `@priemskiyyy/grant/mock`    | `createTestGrant` and `createMockAdapter`, for a screen in every state                                                                                                          |

There are packages for servers, [Hono](https://github.com/priemskiyyy/grant/tree/main/packages/hono), [oRPC](https://github.com/priemskiyyy/grant/tree/main/packages/orpc) and [Effect](https://github.com/priemskiyyy/grant/tree/main/packages/effect), and for the database, [Drizzle](https://github.com/priemskiyyy/grant/tree/main/packages/drizzle). There are some for screens, [React and React Native](https://github.com/priemskiyyy/grant/tree/main/packages/react), [Vue](https://github.com/priemskiyyy/grant/tree/main/packages/vue), [Solid](https://github.com/priemskiyyy/grant/tree/main/packages/solid) and [Svelte](https://github.com/priemskiyyy/grant/tree/main/packages/svelte), and there is [a command](https://github.com/priemskiyyy/grant/tree/main/packages/cli). The [documentation](https://github.com/priemskiyyy/grant/blob/main/docs/index.md) starts with the rules.

It depends on nothing, needs no `window` and no `process`, and runs in Node 22.18 and later, in a Worker, in every browser and in React Native.

## License

MIT
