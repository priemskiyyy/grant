import { GrantError } from "src/index";

// @ts-expect-error there is no such code
export const wrong = new GrantError("no luck", "try again");
