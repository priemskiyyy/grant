import type { Condition } from "src/types/Condition";
import type { Who } from "src/types/Who";

/** All of them have to hold. */
export type Where<Row, Me = Who> = {
  [Field in keyof Row]?: Condition<Row[Field], Me>;
};
