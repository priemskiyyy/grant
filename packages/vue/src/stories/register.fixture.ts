import type { Grant } from "@priemskiyyy/grant";
import type { resources } from "src/stories/office.fixture";

// The composables know the rules of the office in every test, as they know those of an app.
declare module "src/types/Register" {
  interface Register {
    grant: Grant<typeof resources>;
  }
}

export {};
