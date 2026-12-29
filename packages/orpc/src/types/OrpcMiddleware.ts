/** A middleware for `.use` of oRPC. It says itself what it needs in the context, what it adds, and which input it reads. */
export type OrpcMiddleware<Context, Added, Input> = <Output>(
  options: {
    context: Context;
    signal?: AbortSignal;
    next: (options: {
      context: Added;
    }) =>
      | { output: Output; context: Added }
      | PromiseLike<{ output: Output; context: Added }>;
  },
  input: Input,
) => Promise<{ output: Output; context: Added }>;
