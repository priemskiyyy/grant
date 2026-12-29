import type { ActionOf } from "src/types/ActionOf";
import type { Resources } from "src/types/Resources";
import type { Spelled } from "src/types/Spelled";

/** The actions of your app, such as `"folder.read"`. */
export type ActionNames<Rules extends Resources> = Spelled<
  {
    [Type in keyof Rules & string]: `${Type}.${ActionOf<Rules[Type]>}`;
  }[keyof Rules & string]
>;
