/** The fields that an object came without. A null is there. */
export const listMissing = (fields: string[], row: object): string[] =>
  fields.filter((field) => Reflect.get(row, field) === undefined);
