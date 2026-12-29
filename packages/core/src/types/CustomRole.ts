/** A role that somebody put together in your app. It opens no field of `only`. */
export type CustomRole<Action extends string = string> = {
  name: string;
  can: Action[];
};
