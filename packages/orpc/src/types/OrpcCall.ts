/** What `find` and `changes` are given. */
export type OrpcCall<Context, Input> = {
  context: Context;
  /** What your schema made of what they sent. Put `needs` behind `.input`, or nobody has checked it. */
  input: Input;
};
