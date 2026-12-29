import { createList } from "src/dom/createList";
import type { Change } from "src/types/Change";
import type { Recording } from "src/types/Recording";
import { describeChange } from "src/utils/describeChange";
import { formatTime } from "src/utils/formatTime";

const TONES: Record<Change["type"], string> = {
  person: "plain",
  given: "yes",
  taken: "no",
  failed: "no",
  recovered: "yes",
};

/** What happened to the rights. */
export const createChanges = () => {
  const list = createList("Changes", "Nothing changed since the start.");

  return {
    element: list.element,

    show: ({ changes }: Recording) => {
      list.show(
        changes.map((change) => ({
          tone: TONES[change.type],
          parts: [formatTime(change.at), describeChange(change)],
        })),
      );
    },
  };
};
