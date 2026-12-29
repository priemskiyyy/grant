import type { TestPerson } from "src/types/TestPerson";

/** One thing that happens in a stress test. */
export type StressStep =
  | { does: "become"; who: string; person: TestPerson }
  | { does: "ask"; who: string; action: string; row: object }
  | { does: "wait" };
