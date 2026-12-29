import { create } from "src/dom/create";
import { createList } from "src/dom/createList";
import type { Recording } from "src/types/Recording";
import { describeAsked } from "src/utils/describeAsked";
import { formatTime } from "src/utils/formatTime";

/** The last answers with their reasons, and a field to find one. */
export const createAnswers = () => {
  const list = createList(
    "Answers",
    "No answer looks like this. A screen that asks something puts it here.",
  );

  const find = create("input", { label: "Find an answer" });

  let rows: { tone: string; parts: string[] }[] = [];

  const draw = () => {
    const words = find.value.toLowerCase().split(" ");

    list.show(
      rows.filter(({ parts }) => {
        const text = parts.join(" ").toLowerCase();

        return words.every((word) => text.includes(word));
      }),
    );
  };

  find.type = "search";
  find.placeholder = "Find, such as: delete never";
  find.addEventListener("input", draw);

  return {
    element: create("div", { className: "answers" }, [find, list.element]),

    show: ({ who, answers }: Recording) => {
      rows = answers.map((asked) => ({
        tone: asked.answer.decision.status,
        parts: [formatTime(asked.at), ...describeAsked(asked, who)],
      }));

      draw();
    },
  };
};
