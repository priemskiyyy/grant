---
title: Troubleshooting
description: "What a message means and what to do, and the questions that come up when somebody may not do something."
---

# Troubleshooting

## Somebody may not, and should

Ask for every step. On the server with `why`, on your machine with the [command](./packages/cli.md), in the app with the [devtools](./packages/devtools.md):

```sh
pnpm exec grant why ada folder.delete f1
```

| It says                 | Then                                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `another place`         | The role is on another team or folder. Or the object has no field for this place: look at `inside` |
| `not this row`          | A condition does not hold. The line below with a `-` is the one                                    |
| `ended`                 | `until` is over                                                                                    |
| `not known`             | The database has a role that the code does not have any more. `grant unknown` finds all of them    |
| `not this action`       | The role has other ones                                                                            |
| `never locked: forbids` | Also an admin may not                                                                              |
| `unclear`               | A field or a fact is missing. Next to it stands `?`                                                |

## Everything is unknown

- **For a moment,** after every start. That is right, and a screen waits.
- **For ever.** Nobody called `grant.start({ who })`, or the adapter fails. `grant.status.get()` says which, with the error.
- **`because: "fields"`.** Your `select` left out a column that a rule looks at. `rights.folder.delete.needs` has all of them.

## Somebody may not give a role, and should

`more than yours` names what the new role would do and theirs does not. Often that is something **inside** of the place, such as `ticket.delete` for a role on a folder. [When a role on the team gives one on the folder](./roles.md#nobody-gives-more-than-they-have) has all cases.

## The button stays after the role is gone

1. Is the `revision` higher than before? When somebody changes roles by hand, it is not, and Grant keeps what it has.
2. Is the message sent after the transaction, and not inside of it?
3. Does anything tell the screen? Without `listen`, only `grant.refresh()` loads again.

[How a change gets to the screen](./changes.md) has all three.

## The list shows less than the check allows

Look for a column that the database compares in another way, such as text with a collation that ignores the case. Grant compares every letter. [What `drizzle` takes](./packages/drizzle.md).

## A role on one folder, and no new folder

A role on one object says nothing about new ones. To make a folder in a team, somebody needs a role on the team, or everywhere.

## GrantError

It is always a mistake in the code, and never a "no" to a person. `code` says which kind:

| `code`          | What happened                                                                                              | What to do                                                                                                                                                                                           |
| --------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bad resources` | A rule means nothing. The message names it                                                                 | It mostly does not compile either. It comes through when the rules came through a cast                                                                                                               |
| `bad rights`    | What the adapter answered does not say who holds what                                                      | `who` with an `id`, `held` as a list, a `revision` that is a number, and the same person as in the answer before. In an app it does not throw: it is the `error` of `grant.status`                   |
| `not loaded`    | `where()` was asked before the rights were there                                                           | Load first. An empty list would have looked like an answer                                                                                                                                           |
| `bad object`    | A server has to say yes or no, and a field is missing                                                      | Load the whole object. When it comes from outside, check it with a schema before you ask. With `changes`, Grant asks about a copy, and a copy has no getters of a class, so hand over a plain object |
| `name taken`    | `needs` found a team, and there is something else as `team` already: yours, or the one of an earlier check | `needs("team.read", findTeam, { as: "found" })`. When it is about `rights`, there are two `hono()` or two `orpc()` in your app, and one is enough                                                    |

**A Node process that ends because of a listener.** Something that you gave to `subscribe` threw, or it was `async` and failed later. Grant goes on, and nobody caught the error. Give `new Grant` an [`onError`](./changes.md#when-your-own-code-throws).

## Types

**`Property 'folder' does not exist on type 'Rights<NothingRegistered>'`.** The hooks do not know your rules yet. Put `declare module "@priemskiyyy/grant-react"` with `Register` into the file with your Grant, with the name of the package that you use, and make sure that this file is part of the program.

**`"rename"` is not assignable.** A role names an action that is not in `can`, or a screen asks for one that is gone.

**An answer with `rule: never`.** This action has no `never`, so there is no name for it. That is not an error.

**The types of `held` are too wide.** What comes from a database is any text. Give it the type `Held[]`: Grant reads it carefully, and what it does not know gives nothing.
