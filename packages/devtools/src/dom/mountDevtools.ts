import { create } from "src/dom/create";
import { createAnswers } from "src/dom/createAnswers";
import { createButton } from "src/dom/createButton";
import { createChanges } from "src/dom/createChanges";
import { createPretend } from "src/dom/createPretend";
import { createRoles } from "src/dom/createRoles";
import { createSwitch } from "src/dom/createSwitch";
import { memory } from "src/dom/memory";
import { STYLES } from "src/dom/STYLES";
import type { Recorder } from "src/types/Recorder";
import type { Recording } from "src/types/Recording";
import { describeSeen } from "src/utils/describeSeen";
import { describeStatus } from "src/utils/describeStatus";

const readTone = ({ seen, status }: Recording) => {
  if (status.status === "failed") {
    return "no";
  }

  if (seen !== null) {
    return "unknown";
  }

  return "plain";
};

/**
 * Puts a small button into the corner of a page. It opens a panel with what this person has and where, the last answers with their reasons, and what changed. Returns what takes it away again.
 *
 * Looking changes nothing. Only two things do: "Load again", and the buttons of a preview, which change the screen and say so. Leave it out of a release.
 *
 * @example
 * ```ts
 * const stop = mountDevtools({ recorder });
 * ```
 */
export const mountDevtools = ({
  recorder,
  into = document.body,
}: {
  recorder: Recorder;
  into?: HTMLElement;
}): (() => void) => {
  const host = create("div");
  const state = create("span", { className: "state" });
  const pretend = createPretend(recorder);

  const views = [
    { name: "Answers", ...createAnswers() },
    { name: "Roles", ...createRoles() },
    { name: "Changes", ...createChanges() },
  ];

  const show = () => {
    const recording = recorder.get();
    const { seen } = recording;
    const tone = readTone(recording);

    open.textContent =
      seen === null ? "Grant" : `Grant, as ${describeSeen(seen)}`;
    open.dataset["tone"] = tone;

    // Nobody looks, so nothing is drawn.
    if (panel.hidden) {
      return;
    }

    state.textContent = describeStatus(recording);
    state.dataset["tone"] = tone;
    pretend.show(recording);

    for (const view of views) {
      if (!view.element.hidden) {
        view.show(recording);
      }
    }
  };

  const setOpen = (isOpen: boolean) => {
    panel.hidden = !isOpen;
    open.hidden = isOpen;
    memory.write(isOpen);
    show();
  };

  const setView = (name: string) => {
    for (const view of views) {
      view.element.hidden = view.name !== name;
    }

    tabs.show(name);
    show();
  };

  const close = () => {
    setOpen(false);
    open.focus();
  };

  const tabs = createSwitch(
    "What to look at",
    views.map(({ name }) => ({ text: name, press: () => setView(name) })),
  );

  const open = createButton("Grant", () => {
    setOpen(true);
    panel.focus();
  });

  const panel = create(
    "section",
    { className: "panel", label: "Grant devtools" },
    [
      create("header", { className: "head" }, [
        create("h2", {}, ["Grant"]),
        state,
        createButton("Load again", () => {
          // What went wrong stands in the status.
          recorder.grant.refresh().catch(show);
        }),
        createButton("Clear", recorder.clear),
        createButton("Close", close),
      ]),
      pretend.element,
      create("div", { className: "tabs" }, [tabs.element]),
      create(
        "div",
        { className: "view" },
        views.map(({ element }) => element),
      ),
    ],
  );

  open.className = "open";
  panel.tabIndex = -1;

  panel.addEventListener("keydown", ({ key }) => {
    if (key === "Escape") {
      close();
    }
  });

  host
    .attachShadow({ mode: "open" })
    .append(create("style", {}, [STYLES]), open, panel);
  into.append(host);

  setOpen(memory.read());
  setView("Answers");

  const stop = recorder.subscribe(show);

  return () => {
    stop();
    host.remove();
  };
};
