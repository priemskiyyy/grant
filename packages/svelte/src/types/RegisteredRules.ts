import type { Grant } from "@priemskiyyy/grant";
import type { NothingRegistered } from "./NothingRegistered.js";
import type { Register } from "./Register.js";

/** The rules of the Grant that is registered. */
export type RegisteredRules = Register extends {
  grant: Grant<infer Rules>;
}
  ? Rules
  : NothingRegistered;
