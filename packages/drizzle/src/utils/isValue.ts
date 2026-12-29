import type { Plain } from "@priemskiyyy/grant";
import type { Value } from "src/types/Value";

export const isValue = (value: Plain): value is Value => value !== null;
