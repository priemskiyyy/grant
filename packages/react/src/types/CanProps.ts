import type { Rights } from "@priemskiyyy/grant";
import type { ReactNode } from "react";
import type { RegisteredRules } from "src/types/RegisteredRules";

export type CanProps<Selected> = {
  right: (rights: Rights<RegisteredRules>) => Selected;
  children: (decision: Selected) => ReactNode;
};
