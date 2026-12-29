import type { Ask } from "src/types/Ask";
import type { Decision } from "src/types/Decision";

/** A question of rules that nobody knows here, for code that works with the rules of every app. */
export type AnyAsk = Ask<{ [field: string]: unknown }, object, Decision>;
