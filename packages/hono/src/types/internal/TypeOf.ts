/** What an action such as `"folder.delete"` is about. */
export type TypeOf<Name extends string> = Name extends `${infer Type}.${string}`
  ? Type
  : never;
