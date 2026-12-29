import { create } from "src/dom/create";

export const createButton = (text: string, press: () => void) => {
  const button = create("button", {}, [text]);

  button.type = "button";
  button.addEventListener("click", press);

  return button;
};
