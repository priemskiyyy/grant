import type { List } from "src/types/List";

/** What a list holds, and anything else as it is. */
export type Item<Value> = Value extends List<infer One> ? One : Value;
