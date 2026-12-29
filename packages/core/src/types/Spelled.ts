type Boxed<Name> = Name extends string ? { name: Name } : never;

/** The same names, and TypeScript writes them out in a message. Else it says `RoleNames<{ ...everything }>`, and nobody finds the right one in that. */
export type Spelled<Name extends string> = Boxed<Name>["name"];
