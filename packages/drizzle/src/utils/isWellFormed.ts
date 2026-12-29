/** Half of a surrogate pair becomes another letter on its way to a database, so no text of a column is ever equal to it. */
export const isWellFormed = (value: string): boolean =>
  !/\p{Surrogate}/u.test(value);
