# Security

Report a vulnerability privately through [GitHub's private vulnerability reporting](https://github.com/priemskiyyy/grant/security/advisories/new), not in a public issue. Include the version, the rules and the smallest object that shows the problem, with personal data removed.

These count as a vulnerability in Grant:

- A `yes` that the rules do not give, in a check, in a query, in Hono or in Effect.
- A query that finds a row which the check refuses.
- A `never` that somebody passes, also with an object that has something strange in it.
- `give` says yes to more than somebody has.
- A refusal that tells somebody that there is something they may not read.

A route that does not ask is no bug of Grant, and [`attack`](docs/testing.md#attack-your-server) finds it. A button that is visible for too long is none either, as long as the server says no.

Grant sends nothing anywhere and stores nothing. The core sees your objects and keeps none of them. `why`, `diagnostics`, `answers` and the devtools have ids, roles and the text of your rules, and no content. Do not show them to strangers.
