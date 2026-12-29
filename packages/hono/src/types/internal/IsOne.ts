type IsUnion<Name, All = Name> = Name extends unknown
  ? [All] extends [Name]
    ? false
    : true
  : never;

/** Whether this is one name that the compiler knows, and not one of several, or any text. Of a text such as `x${string}` no object has to have every key, so an empty one would do. */
export type IsOne<Name extends PropertyKey> =
  Record<never, never> extends Record<Name, unknown>
    ? false
    : IsUnion<Name> extends false
      ? true
      : false;
