import { ORPCError } from "@orpc/server";
import type { Refusal } from "@priemskiyyy/grant";
import type { LooseContext } from "src/types/internal/LooseContext";

const CODE = {
  unavailable: "SERVICE_UNAVAILABLE",
  notFound: "NOT_FOUND",
  forbidden: "FORBIDDEN",
} satisfies { [Status in Refusal["status"]]: string };

/** Says no. A cache in between may keep a 404, and show it to whoever may see it, so where the `ResponseHeadersPlugin` of oRPC is in use, the answer says that it is for nobody else. */
export const refuse = (
  { resHeaders }: LooseContext,
  refusal: Refusal,
): never => {
  if (resHeaders instanceof Headers) {
    resHeaders.set("cache-control", "no-store");
  }

  throw new ORPCError(CODE[refusal.status], { data: refusal });
};
