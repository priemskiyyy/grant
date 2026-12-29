/** What a text says, when it is what it has to be. Otherwise `null`, also when it is no JSON at all. */
export const parseJson = <Value>(
  text: string,
  is: (value: unknown) => value is Value,
): Value | null => {
  try {
    const value: unknown = JSON.parse(text);

    if (is(value)) {
      return value;
    }

    return null;
  } catch {
    return null;
  }
};
