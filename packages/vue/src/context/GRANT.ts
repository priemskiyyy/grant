import type { Provided } from "src/types/internal/Provided";
import type { InjectionKey } from "vue";

export const GRANT: InjectionKey<Provided> = Symbol("grant");
