/** One check in front of a route that said yes. */
export type Check = {
  /** Who asked. */
  person: string | null;
  /** The name under which the route finds the object. */
  name: string;
  action: `${string}.${string}`;
  row: object;
  changes?: object;
};
