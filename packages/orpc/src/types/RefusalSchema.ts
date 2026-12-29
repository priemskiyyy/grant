/** A schema as [Standard Schema](https://standardschema.dev) wants it, so that a contract needs no other package for it. */
export type RefusalSchema<One> = {
  "~standard": {
    version: 1;
    vendor: "grant";
    validate: (
      value: unknown,
    ) => { value: One } | { issues: { message: string }[] };
    types?: { input: One; output: One };
  };
};
