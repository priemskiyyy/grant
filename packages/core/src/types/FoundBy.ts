import type { Part } from "src/types/Part";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";

/** The object that an action such as `"folder.delete"` is about. For `create` there is none yet, so a part of one is enough. */
export type FoundBy<
  Rules extends Resources,
  Name extends string,
> = Name extends `${infer Type}.create`
  ? Part<RowOf<Rules[Type]>>
  : Name extends `${infer Type}.${string}`
    ? RowOf<Rules[Type]>
    : never;
