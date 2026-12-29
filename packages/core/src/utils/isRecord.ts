/** An object that is no list. What is in it is not known yet. */
export const isRecord = (
  value: unknown,
): value is { [name: string]: unknown } =>
  typeof value === "object" && value !== null && !Array.isArray(value);
