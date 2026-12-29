import { createListeners } from "src/utils/createListeners";

/** Rings once for everything that happens in one go, and after it: whoever hears it may draw a screen, and the ring may come from the middle of drawing one. */
export const createBell = () => {
  const { add, tell } = createListeners();
  let isRinging = false;

  return {
    ring: () => {
      if (isRinging) {
        return;
      }

      isRinging = true;

      queueMicrotask(() => {
        isRinging = false;
        tell();
      });
    },

    subscribe: add,
  };
};
