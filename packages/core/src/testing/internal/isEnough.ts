import { ORIGINS } from "src/testing/internal/ORIGINS";
import type { AnyGrant } from "src/types/AnyGrant";

/** With a mistake that `plant` put into the rules, one line is all that it wants to know. Your server has better things to do than to answer a thousand more requests. */
export const isEnough = (
  { resources }: Pick<AnyGrant, "resources">,
  problems: string[],
) => problems.length > 0 && ORIGINS.has(resources);
