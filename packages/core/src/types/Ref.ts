/**
 * A fact of the person who asks, and no value yet. Made by `me` and `my("regions")`.
 *
 * `value` is never there. It tells the types what the fact is, so that `me`, which is text, cannot be compared with a number.
 */
export type Ref<Name extends string = string, Value = never> = {
  my: Name;
  value?: Value;
};
