import { create } from "src/dom/create";
import { createButton } from "src/dom/createButton";

/** Some buttons, of which one is pressed. */
export const createSwitch = (
  label: string,
  buttons: { text: string; press: () => void }[],
) => {
  const made = buttons.map(({ text, press }) => createButton(text, press));
  const element = create("div", { className: "switch", label }, made);

  element.setAttribute("role", "group");

  return {
    element,

    /** None of them, when nobody finds it. */
    show: (pressed: string | null) => {
      for (const button of made) {
        button.setAttribute(
          "aria-pressed",
          `${button.textContent === pressed}`,
        );
      }
    },
  };
};
