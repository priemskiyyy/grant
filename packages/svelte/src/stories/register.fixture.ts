import type { Grant } from "@priemskiyyy/grant";
import type { resources } from "./office.fixture.js";

// The utilities know the rules of the office in every test, as they know those of an app.
declare module "../types/Register.js" {
  interface Register {
    grant: Grant<typeof resources>;
  }
}

export {};
