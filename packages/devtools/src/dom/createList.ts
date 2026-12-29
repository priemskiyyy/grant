import { create } from "src/dom/create";

/** A list that says so when there is nothing in it. */
export const createList = (label: string, empty: string) => {
  const list = create("ul", { label });
  const nothing = create("p", { className: "empty" }, [empty]);

  return {
    element: create("div", { className: "list" }, [list, nothing]),

    show: (rows: { tone: string; parts: string[] }[]) => {
      nothing.hidden = rows.length > 0;

      list.replaceChildren(
        ...rows.map(({ tone, parts }) => {
          const row = create(
            "li",
            {},
            parts.map((part) => create("span", {}, [part])),
          );

          row.dataset["tone"] = tone;

          return row;
        }),
      );
    },
  };
};
