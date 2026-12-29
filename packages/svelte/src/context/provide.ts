import { setContext } from "svelte";
import type { Provided } from "../types/internal/Provided.js";
import { GRANT } from "./GRANT.js";

/** Hands this to the components below. */
export const provide = (provided: Provided) => setContext(GRANT, provided);
