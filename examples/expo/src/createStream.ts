import type { Listen } from "@priemskiyyy/grant";

type StreamOptions = {
  url: string;
  headers: () => { [name: string]: string };
  /** The one of `expo/fetch`, because the one of React Native waits for the end of an answer. */
  fetch: (
    url: string,
    init: { headers: { [name: string]: string }; signal: AbortSignal },
  ) => Promise<{ body: ReadableStream<Uint8Array> | null }>;
  /** So many milliseconds after a lost connection it tries again. */
  wait?: number;
};

/** Server-Sent Events on a phone, which has no `EventSource`. Nobody reads what they say, because Grant asks the server anyway. */
export const createStream =
  ({ url, headers, fetch, wait = 3000 }: StreamOptions): Listen =>
  ({ changed }) => {
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const read = async () => {
      const { body } = await fetch(url, {
        headers: headers(),
        signal: stop.signal,
      });

      const reader = body?.getReader();

      // Nobody knows what was said before it was connected.
      changed();

      while (reader !== undefined && !(await reader.read()).done) {
        changed();
      }
    };

    const connect = () => {
      const again = () => {
        if (!stop.signal.aborted) {
          timer = setTimeout(connect, wait);
        }
      };

      read().then(again, again);
    };

    connect();

    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  };
