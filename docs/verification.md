---
title: What was checked
description: "What each check of Grant proves, what it does not, and what nobody has tried yet."
---

# What was checked

The query of a list agrees with the check in a real Postgres, in SQLite and in D1, with rules, people and rows that nobody chose. Two people in two browsers saw a role disappear. The same was seen on an iPhone and on an Android phone.

## The laws

Rules that somebody wrote for a test only prove something about those rules. So these are random too: the rules, the people, their roles and facts, and the objects.

| Law                                                              | How it is asked                                                                                                              |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| The list has exactly the rows that the check allows              | 1,000 random rules for 200 random rows, in each database, and every comparison that there is with every kind of column       |
| The answers are right                                            | A second program that follows the definition word by word, without any of the clever parts, has to give the same answer      |
| Nothing given, nothing allowed. One more role takes nothing away | 1,000 random people for each                                                                                                 |
| Nobody gives more than they have                                 | Whoever was given it is asked everything, and may do nothing that the giver may not                                          |
| An older answer is not heard, and a failure is no answer         | Random histories: answers that come late, twice or never, people who sign out in between. Another program says what is right |
| Hono, oRPC and Effect say the same                               | The same people send the same requests to Hono and to each of the others                                                     |
| Listeners may do what they like                                  | They sign out, start somebody else or stop listening in the middle of being told                                             |

`GRANT_RUNS=20000 pnpm test:unit` asks more, and `GRANT_SEED` asks the same again.

## What each check proves

| Check                   | Command               | Proves                                                                                                                             | Does not prove                             |
| ----------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| The laws and the units  | `pnpm test:coverage`  | All of the above. Every line and every branch is reached. Drizzle 0.45 and the next one, Hono 4 and 5                              | A database that is not here, such as MySQL |
| A browser               | `pnpm test:browser`   | The bindings of React, Vue, Solid and Svelte and the devtools in Chromium, also when React stops in the middle of a list           | Safari and Firefox                         |
| An app                  | `pnpm test:example`   | `examples/desk` in two browsers. One takes a role away, and the button of the other goes dark. Also after a time without a network | Your server and your provider              |
| The app of a phone      | `pnpm test:phone`     | `examples/expo` is bundled with Metro for iOS and Android, with one React in it, and Hermes compiles it                            | That it looks right, or runs, on a phone   |
| Mistakes on purpose     | `pnpm test:mutation`  | More than 340 planted mistakes each make a test fail                                                                               | A mistake that nobody planted              |
| Types                   | `pnpm test:contracts` | Each wrong use is refused with the message on record, on TypeScript 6 and 7                                                        | An older one                               |
| No `any`                | `pnpm test:any`       | None of the public names, types and answers is `any`                                                                               |                                            |
| The packages, installed | `pnpm test:package`   | They install, compile on both, run, and are as small as they say                                                                   | A bundler other than the one here          |
| This documentation      | `pnpm test:snippets`  | Every sample compiles, each test in it passes, and each answer behind a line is what the line gives                                | That the sentences around them are true    |

## Sizes

Minified and with gzip: 8.7 KB for the core, and 9.8 KB together with the hooks and HTTP. `pnpm test:package` measures it, and fails when it grows.

## Phones

`examples/expo` ran as a release on 29 December 2026, with [the six steps of its guide](https://github.com/priemskiyyy/grant/tree/main/examples/expo#what-to-look-at).

| Device                  | What it showed                                                                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Galaxy A14, Android 15  | All six steps. The buttons went grey at once, also after the app was in the background, and 2 seconds after the network was back                                             |
| iPhone 12 Pro, iOS 18.3 | Steps 1 to 5. A change in the first 3 seconds after coming back was missed, because the server said nothing when the app connected. The desk does now, and it was seen again |

The code of 0.2.0 ran on both on the same day, again as a release:

| What happened                                               | Galaxy A14                                                                                                                                | iPhone 12 Pro                                                                                                                |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| A role was taken away and given back while the app was open | Grey, and back, within 1.5 seconds. The button said who may press it, in the words of `createExplain`                                     | The same                                                                                                                     |
| It was taken away while the app was in the background       | Grey when the app came back, and back once the role was given again                                                                       | The same                                                                                                                     |
| It was taken away while the phone had no network            | The app kept what it knew, and was grey 5 seconds after the network was back. "Load again" showed no ticket then, and three with the role | Not tried                                                                                                                    |
| A role ended by a `Date`, 12 to 45 seconds later            | Grey in the same second, in two runs                                                                                                      | It could be pressed up to 0.2 seconds before the end, and was grey at the next reading, at most 0.5 seconds later. Four runs |

The server said nothing about that end. JSON has no `Date`, so the app of this trial made one of the number that the desk had sent. The app in the repository does not do that.

## What nobody has tried

- **The network of an iPhone, off and on.** It was only tried on Android.
- **Safari and Firefox.**
- **An app with Vue, Solid or Svelte.** Their tests run in a real Chromium, with the page of a server that wakes up, and the packages run as somebody installs them. Nobody has written an app with them yet, also not with Nuxt, SolidStart or SvelteKit.
- **MySQL and MongoDB.** `where()` is data, so somebody can write it. `drizzle()` refuses what it does not know.
- **A big app.** The numbers here are a help desk with four people.
- **A team that is not the author's.**

## What we know, and leave

- **One step up.** `inside` follows the ids that are in the row, and loads nothing. A tree of folders needs all of the ancestors in the row.
- **It believes the row.** When a document says another team than its folder, Grant follows each of them.
- **A collation of your own in Postgres** that takes two texts for the same is not seen. The query follows the database then, and the check compares letters.
- **Between the check and the write** something can change. [Put the rule into the write](./server.md#in-the-same-moment) where that matters.
- **A role that the code does not know gives nothing, and says nothing.** `grant.unknown` finds it, when somebody asks.
