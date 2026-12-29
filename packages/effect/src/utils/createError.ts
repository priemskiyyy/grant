import type { Refusal } from "@priemskiyyy/grant";
import { FieldLocked } from "src/errors/FieldLocked";
import { Hidden } from "src/errors/Hidden";
import { Never } from "src/errors/Never";
import { NoRole } from "src/errors/NoRole";
import { NotThisRow } from "src/errors/NotThisRow";

/** The error with a tag that belongs to a refusal. */
export const createError = (
  action: string,
  refusal: Exclude<Refusal, { status: "unavailable" }>,
) => {
  if (refusal.status === "notFound") {
    return new Hidden();
  }

  if (refusal.because === "role") {
    return new NoRole({ action });
  }

  if (refusal.because === "row") {
    return new NotThisRow({ action });
  }

  if (refusal.because === "never") {
    return new Never({ action, rule: refusal.rule });
  }

  return new FieldLocked({ action, fields: refusal.fields });
};
