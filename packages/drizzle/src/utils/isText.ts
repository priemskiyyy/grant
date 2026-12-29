export const isText = (value: unknown): value is string =>
  typeof value === "string";
