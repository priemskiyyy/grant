/** The id of an object, for the lines that a person reads. */
export const getId = (row: object): string => `${Reflect.get(row, "id")}`;
