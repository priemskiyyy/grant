import { HttpError } from "src/errors/HttpError";

type Limit = {
  /** Nobody waits for it any more. */
  signal: AbortSignal;
  timeout: number;
};

/** Ends when the work ends, when nobody waits any more, or when the time is over. The work may not listen to its signal: a `fetch` of an old phone does not, and neither does a token that never comes. */
export const withLimit = <Value>(
  work: (signal: AbortSignal) => Promise<Value>,
  { signal, timeout }: Limit,
) =>
  new Promise<Value>((resolve, reject) => {
    const stop = new AbortController();

    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", leave);
    };

    const giveUp = (error: Error) => {
      finish();
      reject(error);
      stop.abort();
    };

    const leave = () => giveUp(new Error("Nobody waits for it any more."));

    const timer = setTimeout(
      () =>
        giveUp(
          new HttpError(`The server said nothing for ${timeout} ms.`, null),
        ),
      timeout,
    );

    signal.addEventListener("abort", leave);

    if (signal.aborted) {
      leave();

      return;
    }

    work(stop.signal).then(resolve, reject).finally(finish);
  });
