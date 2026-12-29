import type { Decision } from "@priemskiyyy/grant";
import { match } from "ts-pattern";

/** Why a button cannot be pressed, for people. A new reason does not compile until somebody has written it down. */
export const explain = (decision: Decision<"closed" | "open" | "locked">) =>
  match(decision)
    .with({ status: "yes" }, () => "")
    .with({ status: "unknown", because: "rights" }, () => "One moment")
    .with(
      { status: "unknown", because: "fields" },
      () => "Something is missing",
    )
    .with(
      { status: "no", because: "role" },
      ({ needs }) => `Only for ${needs.join(" or ")}`,
    )
    .with({ status: "no", because: "row" }, () => "This one is not yours")
    .with({ status: "no", because: "field" }, () => "Not this field")
    .with(
      { status: "no", because: "never", rule: "closed" },
      () => "It is closed",
    )
    .with(
      { status: "no", because: "never", rule: "open" },
      () => "Close it first",
    )
    .with(
      { status: "no", because: "never", rule: "locked" },
      () => "It is locked",
    )
    .exhaustive();
