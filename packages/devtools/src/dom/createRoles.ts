import { createList } from "src/dom/createList";
import type { Recording } from "src/types/Recording";
import { describeHeldNow } from "src/utils/describeHeldNow";

/** What this person has, and where. */
export const createRoles = () => {
  const list = createList("Roles", "This person has no role.");

  return {
    element: list.element,

    show: ({ roles }: Recording) => {
      list.show(
        roles.map((role) => ({
          tone: role.isOver || role.unknown.length > 0 ? "no" : "plain",
          parts: [describeHeldNow(role)],
        })),
      );
    },
  };
};
