/** Some fields of an object. One that is `undefined` is left out, as a schema with optional fields gives it. */
export type Part<Row> = { [Field in keyof Row]?: Row[Field] | undefined };
