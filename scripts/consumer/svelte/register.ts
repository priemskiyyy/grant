import type { grant } from "../grant.ts";

declare module "@priemskiyyy/grant-svelte" {
  interface Register {
    grant: typeof grant;
  }
}
