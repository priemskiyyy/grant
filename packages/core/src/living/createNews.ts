import type { createIsolate } from "src/living/createIsolate";

/** Tells everybody who listens, at once. Without anybody it costs nothing. */
export const createNews = <Message>(
  isolate: ReturnType<typeof createIsolate>,
) => {
  const listeners = new Set<(message: Message) => unknown>();

  return {
    tell: (message: Message) => {
      for (const listener of [...listeners]) {
        // Whoever a listener before this one took away does not want to hear it.
        if (listeners.has(listener)) {
          isolate(() => listener(message));
        }
      }
    },

    subscribe: (listener: (message: Message) => unknown) => {
      const hear = (message: Message) => listener(message);

      listeners.add(hear);

      return () => {
        listeners.delete(hear);
      };
    },
  };
};
