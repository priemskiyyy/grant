import type { Refusal } from "@priemskiyyy/grant";
import type { TypedResponse } from "hono";
import type { RefusalStatus } from "src/types/internal/RefusalStatus";

/** One kind of answer for each refusal, so that the client of Hono knows which body comes with which status. */
export type Refused<One extends Refusal> = One extends unknown
  ? Response & TypedResponse<One, RefusalStatus[One["status"]], "json">
  : never;
