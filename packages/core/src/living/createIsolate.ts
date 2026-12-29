const rethrow = (error: unknown) => {
  queueMicrotask(() => {
    throw error;
  });
};

const guard = (run: () => unknown, report: (error: unknown) => void) => {
  try {
    Promise.resolve(run()).catch(report);
  } catch (error) {
    report(error);
  }
};

/**
 * Makes the one way to run what somebody else wrote. A mistake in it stops nothing here, and `onError` hears of it.
 *
 * Without one, and for a mistake in `onError` itself, it reaches the host as an error that nobody caught: a browser logs it, and a Node process ends.
 */
export const createIsolate =
  (onError: (error: unknown) => unknown = rethrow) =>
  (run: () => unknown): void =>
    guard(run, (error) => guard(() => onError(error), rethrow));
