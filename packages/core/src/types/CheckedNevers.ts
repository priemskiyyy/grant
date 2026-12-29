import type { Where } from "src/types/Where";

// An object, because text that has to be two texts at once is `never`, and nobody could read the reason.
type NoAction<Name> = { mistake: `"${Name & string}" is not in \`can\`.` };
type NoField<Name> = { mistake: `There is no field "${Name & string}".` };

type CheckedWhere<Given, Row, Me> = {
  [Field in keyof Given]: Field extends keyof Row
    ? Where<Row, Me>[Field]
    : NoField<Field>;
};

/** TypeScript keeps the names of the rules only when it does not check them, so a typing mistake in them is looked for here. */
export type CheckedNevers<Given, Row, Action extends string, Me> = {
  [Name in keyof Given]: Name extends Action
    ? { [Rule in keyof Given[Name]]: CheckedWhere<Given[Name][Rule], Row, Me> }
    : NoAction<Name>;
};
