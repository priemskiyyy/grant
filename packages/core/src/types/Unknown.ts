/**
 * Not known, so do nothing and do not say no.
 *
 * - `rights`: they are not loaded yet, or could not be loaded.
 * - `fields`: the object came without a field that a rule looks at, or with something else in it, such as the text `"10"` for a number.
 */
export type Unknown<Field extends string = string> =
  | { status: "unknown"; because: "rights" }
  | { status: "unknown"; because: "fields"; fields: Field[] };
