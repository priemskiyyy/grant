/** Who sees and who changes one field. A side that is left out is open to everybody. */
export type Lock<RoleName extends string> = {
  read?: RoleName[];
  write?: RoleName[];
};
