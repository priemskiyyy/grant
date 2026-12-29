/** What your config wants to be asked: for every type, or for the one that somebody named. */
export const listAsked = <Options>(
  asked: { [type: string]: Options | undefined } = {},
  type: string | undefined,
) =>
  Object.entries(asked).flatMap(([one, options]) => {
    if (options === undefined || (type !== undefined && type !== one)) {
      return [];
    }

    return [{ type: one, options }];
  });
