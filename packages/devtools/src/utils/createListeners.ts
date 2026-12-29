/** Everybody who wants to hear something. Whoever leaves while the others are told hears nothing more. */
export const createListeners = () => {
  const listeners = new Set<() => void>();

  return {
    add: (listener: () => void) => {
      const hear = () => listener();

      listeners.add(hear);

      return () => {
        listeners.delete(hear);
      };
    },

    tell: () => {
      for (const listener of [...listeners]) {
        if (listeners.has(listener)) {
          listener();
        }
      }
    },
  };
};
