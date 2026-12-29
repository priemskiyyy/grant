type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();

/** Tells the open pages of somebody that something changed. With more than one server, this is a job for Redis or for Postgres. */
export const news = {
  tell: (channel: string) => {
    listeners.get(channel)?.forEach((listener) => {
      listener();
    });
  },
  listen: (channel: string, listener: Listener) => {
    const own = listeners.get(channel) ?? new Set<Listener>();

    listeners.set(channel, own.add(listener));

    return () => {
      own.delete(listener);
    };
  },
};
