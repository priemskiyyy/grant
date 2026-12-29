const NAME = "grant-devtools";

/** Whether the panel was open, also after a reload. A browser may forbid to remember anything, and then it starts closed. */
export const memory = {
  read: () => {
    try {
      return window.localStorage.getItem(NAME) === "open";
    } catch {
      return false;
    }
  },

  write: (isOpen: boolean) => {
    try {
      window.localStorage.setItem(NAME, isOpen ? "open" : "closed");

      return true;
    } catch {
      return false;
    }
  },
};
