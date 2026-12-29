import type { HeldNow } from "src/types/HeldNow";
import { describeHeld } from "@priemskiyyy/grant";

/** One role with what is wrong with it, such as `ghost everywhere, the code does not know ghost`. */
export const describeHeldNow = ({ held, isOver, unknown }: HeldNow) => {
  const says = [describeHeld(held)];

  if (isOver) {
    says.push("which is over");
  }

  if (unknown.length > 0) {
    says.push(`the code does not know ${unknown.join(", ")}`);
  }

  return says.join(", ");
};
