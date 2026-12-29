import type { Kept } from "src/types/Kept";

/** What a Grant knows right now, for an inspector or a log. It has ids and no content, and of an error only what it says. */
export type Diagnostics = {
  who: string | null;
  revision: number | null;
  held: Kept[];
  status:
    | { status: "idle" | "loading" | "ready" }
    | { status: "failed"; message: string; failures: number };
};
