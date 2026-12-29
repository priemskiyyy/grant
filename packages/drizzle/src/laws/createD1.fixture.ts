import type { DatabaseSync, SQLInputValue } from "node:sqlite";

/** The part of D1 that Drizzle uses, on the SQLite of Node, so that one driver works on both. */
export const createD1 = (database: DatabaseSync) => ({
  prepare: (text: string) => ({
    bind: (...params: SQLInputValue[]) => {
      const statement = database.prepare(text);

      return {
        run: async () => ({ results: [], meta: statement.run(...params) }),
        all: async () => ({ results: statement.all(...params) }),
        raw: async () => {
          // Two columns may have the same name.
          statement.setReturnArrays(true);

          return statement.all(...params);
        },
      };
    },
  }),
});
