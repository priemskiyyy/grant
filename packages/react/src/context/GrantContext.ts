import { createContext } from "react";
import type { Provided } from "src/types/internal/Provided";

export const GrantContext = createContext<Provided | null>(null);
