import { getContext } from "svelte";
import type { Provided } from "../types/internal/Provided.js";
import { GRANT } from "./GRANT.js";

/** What the app provides here, if it does. */
export const findProvided = () => getContext<Provided | undefined>(GRANT);
