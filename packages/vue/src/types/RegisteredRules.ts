import type { Grant } from "@priemskiyyy/grant";
import type { NothingRegistered } from "src/types/NothingRegistered";
import type { Register } from "src/types/Register";

/** The rules of the Grant that is registered. */
export type RegisteredRules = Register extends {
  grant: Grant<infer Rules>;
}
  ? Rules
  : NothingRegistered;
