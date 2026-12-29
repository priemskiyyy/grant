import { create } from "src/dom/create";
import { createSwitch } from "src/dom/createSwitch";
import type { Recorder } from "src/types/Recorder";
import type { Recording } from "src/types/Recording";
import { describeSeen } from "src/utils/describeSeen";

const MYSELF = "myself";
const NOBODY = "nobody";

const readPressed = (seen: Recording["seen"]) => {
  if (seen === null) {
    return MYSELF;
  }

  const [first, ...others] = seen;

  if (first === undefined) {
    return NOBODY;
  }

  // Your code may ask for more than a button can.
  if (
    typeof first.role !== "string" ||
    first.on !== "everywhere" ||
    others.length > 0
  ) {
    return null;
  }

  return first.role;
};

/** The buttons to see the screen as somebody else, and the line that says it is not true. */
export const createPretend = ({ grant, preview }: Recorder) => {
  const roles = [...new Set(grant.list().flatMap((one) => one.roles))];

  const buttons = createSwitch("See the screen as", [
    { text: MYSELF, press: () => preview?.stop() },
    { text: NOBODY, press: () => preview?.see() },
    ...roles.map((role) => ({
      text: role,
      press: () => preview?.see({ role, on: "everywhere" }),
    })),
  ]);

  const row = create("div", { className: "pretend" }, [
    "See it as",
    buttons.element,
  ]);

  const warning = create("p", { className: "warning" });

  warning.setAttribute("role", "status");

  return {
    element: create("div", {}, [row, warning]),

    show: ({ who, seen }: Recording) => {
      // A guest has nothing to load, so there is nothing to stand in front of.
      row.hidden = preview === null || who === null;
      warning.hidden = seen === null;
      buttons.show(readPressed(seen));

      warning.textContent =
        seen === null
          ? ""
          : `The screen pretends: ${describeSeen(seen)}. Only this screen changed. The server knows who you are, and still says no to what you may not do.`;
    },
  };
};
