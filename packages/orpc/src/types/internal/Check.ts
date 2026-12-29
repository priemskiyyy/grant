/** One check in front of a procedure that said yes. */
export type Check = {
  /** Who asked. */
  person: string | null;
  /** The name under which the procedure finds the object. */
  name: string;
  action: `${string}.${string}`;
  row: object;
  changes?: object;
};
