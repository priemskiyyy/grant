/** Something that changes. Read `current` where it is needed, and Svelte follows it. Taken apart, it is only what it was. */
export type Current<Value> = { get current(): Value };
